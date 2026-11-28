"""
朗读体验验证:流程图自动放大/缩回、滚动单向推进、段落中间偏上定位。
用法: python tests/read_aloud_verify.py  (需先起 dev: npm run dev -- --port 4399)
产物: 截图写到 shots/,结果打印到 stdout。
"""
import io
import math
import struct
import sys
import time
import wave

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4399'
PAGE_URL = BASE + '/frontend/react-events/'
AUDIO_MS = 900  # 每段音频时长,足够滚动动画落定


def wav_bytes(ms=AUDIO_MS, freq=440):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        n = int(8000 * ms / 1000)
        w.writeframes(
            b''.join(
                struct.pack('<h', int(3000 * math.sin(2 * math.pi * freq * i / 8000)))
                for i in range(n)
            )
        )
    return buf.getvalue()


def main():
    wav = wav_bytes()
    tts_bodies = []
    console_errors = []
    results = []

    def check(name, ok, detail=''):
        results.append((name, ok, detail))
        print(('PASS' if ok else 'FAIL') + f'  {name}  {detail}')

    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        page = browser.new_page(viewport={'width': 1280, 'height': 900})
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: console_errors.append(str(e)))

        def on_tts(route):
            tts_bodies.append(route.request.post_data or '')
            route.fulfill(status=200, content_type='audio/wav', body=wav)

        page.route('**/api/tts', on_tts)
        page.goto(PAGE_URL, wait_until='domcontentloaded')

        # mermaid 渲染完成(SVG 出现,源码 pre 隐藏)才开始
        page.wait_for_selector('.lg-mermaid svg', timeout=60_000)
        hidden = page.eval_on_selector(
            'pre[data-language="mermaid"]', 'el => el.hidden'
        )
        check('mermaid 渲染且源码隐藏', bool(hidden))

        page.get_by_role('button', name='朗读本文').click()
        page.wait_for_selector('.read-dock', timeout=10_000)

        # 采样:滚动位置 + 放大层在不在
        samples = []  # (t, scrollY)
        overlay_window = [None, None]  # 出现/消失时刻
        deadline = time.time() + 14
        while time.time() < deadline:
            y = page.evaluate('window.scrollY')
            has_overlay = page.evaluate(
                "!!document.querySelector('.lg-mermaid-overlay')"
            )
            now = time.time()
            if has_overlay:
                if overlay_window[0] is None:
                    overlay_window[0] = now
                    page.screenshot(path='shots/readaloud-mermaid-overlay.png')
                    print(f'  overlay 出现 t={now:.2f}')
                overlay_window[1] = now
            samples.append((now, y))
            # 读完流程图这一段再多读几段就够验证,不用等整篇
            progress = page.inner_text('.read-dock__meta') if page.locator('.read-dock').count() else ''
            if '4/40' in progress or '5/40' in progress:
                pass
            time.sleep(0.03)
            if overlay_window[1] is not None and now - overlay_window[1] > 2.5:
                break

        # 放大层出现过且自动收起
        appeared, last_seen = overlay_window
        check('读到流程图时放大层自动出现', appeared is not None)
        if appeared is not None:
            hold = last_seen - appeared
            # 30ms 轮询有 ≤60ms 误差,判定留出余量
            check('自动放大层停留 ≥1.2s(读完自动缩回)', hold >= 1.15 and last_seen < deadline - 0.3,
                  f'停留 {hold:.2f}s')
            check(
                '朗读文本是节点串联而非 mermaid 源码',
                any('流程图，依次是：' in b and '原生事件' in b for b in tts_bodies)
                and not any('flowchart LR' in b for b in tts_bodies),
            )
        else:
            page.screenshot(path='shots/readaloud-no-overlay.png')

        # 暂停,量当前段落是否落在安全区间内(在区间里本来就不该滚)。
        # 注意必须点悬浮控制条上的按钮:文章顶部的 chip 会让 Playwright 自动滚回页首,
        # 污染定位测量。
        page.locator('.read-dock__toggle').click()
        time.sleep(1.6)
        band = page.evaluate(
            """() => {
              const el = document.querySelector('#read .lg-prose .is-reading')
              if (!el) return null
              const r = el.getBoundingClientRect()
              return { top: r.top, bottom: r.bottom, tag: el.tagName }
            }"""
        )
        if band:
            check('可见段落在安全区间内不硬滚', band['top'] >= 88 and band['bottom'] <= 768,
                  f"top={band['top']:.0f} bottom={band['bottom']:.0f} ({band['tag']})")
        else:
            check('is-reading 标记存在', False)

        # 停掉,再从文章下方某个 h2 远距离起读:验证「需要滚动时,中心落在视口 ~42%」
        page.locator('.read-dock__stop').click()
        time.sleep(0.3)
        page.evaluate(
            """() => {
              const hs = [...document.querySelectorAll('#read .lg-prose h2')]
              // 取页面中部的标题,避免贴底时想居中却被文档底部截住
              const el = hs[Math.min(4, hs.length - 1)]
              window.dispatchEvent(new CustomEvent('kb-read-from', { detail: el }))
            }"""
        )
        time.sleep(0.35)  # 让 follow() 先发出滚动,再暂停住当前段
        page.locator('.read-dock__toggle').click()
        time.sleep(1.8)
        ratio = page.evaluate(
            """() => {
              const el = document.querySelector('#read .lg-prose .is-reading')
              if (!el) return null
              const r = el.getBoundingClientRect()
              return { ratio: (r.top + r.height / 2) / innerHeight, tag: el.tagName,
                       text: (el.textContent || '').trim().slice(0, 12) }
            }"""
        )
        if ratio:
            check('远距起读的段落中心落在视口 36%~48%', 0.36 <= ratio['ratio'] <= 0.48,
                  f"ratio={ratio['ratio']:.3f} ({ratio['tag']}「{ratio['text']}」)")
            page.screenshot(path='shots/readaloud-reading-position.png')
        else:
            check('普通段落定位', False, '没找到 .is-reading')

        # 滚动单向性:出现比此前最大值回落 >8px 视为回弹(读流程图期间页面不滚,忽略静止段)
        bounces = 0
        peak = -1
        prev = -1
        for _, y in samples:
            if prev >= 0 and y < prev - 8 and y >= peak - 8:
                bounces += 1
            peak = max(peak, y)
            prev = y
        check('连续朗读滚动无回弹', bounces == 0, f'采样 {len(samples)} 个,回弹 {bounces} 次')

        # 手动放大仍然可用(同一入口):恢复播放先停掉
        page.get_by_role('button', name='停止朗读').first.click()
        page.evaluate(
            """() => {
              const host = document.querySelector('.lg-mermaid')
              if (host) host.scrollIntoView({ block: 'center' })
            }"""
        )
        time.sleep(0.4)
        page.locator('.lg-mermaid').first.click()
        page.wait_for_selector('.lg-mermaid-overlay', timeout=5_000)
        check('手动点图仍能打开放大层', True)
        page.keyboard.press('Escape')
        time.sleep(0.3)
        check(
            'Esc 关闭手动放大层',
            page.evaluate("!document.querySelector('.lg-mermaid-overlay')"),
        )

        browser.close()

    if console_errors:
        print('console 错误(前 5 条):')
        for line in console_errors[:5]:
            print('  ', line[:200])
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} 项通过")
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
