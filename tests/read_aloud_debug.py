"""调试:朗读跟随滚动到底滚没滚、滚到哪。"""
import io
import math
import struct
import sys
import time
import wave

from playwright.sync_api import sync_playwright

PAGE_URL = 'http://127.0.0.1:4399/frontend/react-events/'


def wav_bytes(ms=900, freq=440):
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


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    page = browser.new_page(viewport={'width': 1280, 'height': 900})
    page.route(
        '**/api/tts',
        lambda route: route.fulfill(status=200, content_type='audio/wav', body=wav_bytes()),
    )
    page.goto(PAGE_URL, wait_until='domcontentloaded')
    page.wait_for_selector('.lg-mermaid svg', timeout=60_000)
    page.get_by_role('button', name='朗读本文').click()

    t0 = time.time()
    seen = set()
    while time.time() - t0 < 12:
        info = page.evaluate(
            """() => {
              const el = document.querySelector('#read .lg-prose .is-reading')
              const dock = document.querySelector('.read-dock__meta')
              return {
                y: Math.round(window.scrollY),
                tag: el ? el.tagName : null,
                top: el ? Math.round(el.getBoundingClientRect().top) : null,
                text: el ? (el.textContent || '').trim().slice(0, 18) : '',
                progress: dock ? dock.textContent.trim() : '',
              }
            }"""
        )
        key = info['progress']
        if key not in seen:
            seen.add(key)
            print(f"{time.time()-t0:5.1f}s  {info['progress']:6s} scrollY={info['y']:6} "
                  f"{info['tag']} top={info['top']} 「{info['text']}」")
        time.sleep(0.08)

    page.get_by_role('button', name='暂停本文').first.click()
    time.sleep(1.8)
    info = page.evaluate(
        """() => {
          const el = document.querySelector('#read .lg-prose .is-reading')
          const r = el.getBoundingClientRect()
          return { y: Math.round(window.scrollY), top: Math.round(r.top), h: Math.round(r.height),
                   ratio: +((r.top + r.height/2) / innerHeight).toFixed(3),
                   docH: document.documentElement.scrollHeight,
                   text: (el.textContent||'').trim().slice(0, 30) }
        }"""
    )
    print('暂停落定后:', info)
    browser.close()
