// 给正文里所有静态代码块加一个「复制」图标按钮。
//
// 只处理不能运行的 pre>code（Shiki 产物、CodeTabs 里的代码）；
// Playground 有自己的编辑器，mermaid 的源码块会被渲染逻辑隐藏，
// 运行结果的预期输出也不是代码，这几种都跳过。
//
// pre 外面包一层 div 用来放绝对定位的按钮；不动 Shiki 生成的 DOM。

// Playground 有自己的编辑器,mermaid 的源码块会被渲染逻辑隐藏,
// 运行结果的预期输出也不是代码,练一练/闯关里的代码块由 React 管(SSR 后加 wrapper 会让水合错位),
// 这几种都跳过。
const SKIP = '[data-pg], .lg-mermaid, .lg-run-out, .lg-game-code'

const ICON_COPY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3.5" width="8" height="4" rx="1.5"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>'
const ICON_DONE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
const ICON_FAIL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // 非安全上下文（或旧浏览器）退回到临时 textarea + execCommand
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-9999px'
    document.body.appendChild(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    area.remove()
    return ok
  }
}

function wrap(pre: HTMLElement) {
  const parent = pre.parentElement
  const code = pre.querySelector('code')
  if (!parent || !code) return

  const box = document.createElement('div')
  box.className = 'lg-code-copy'
  parent.insertBefore(box, pre)
  box.appendChild(pre)

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'lg-copy-btn'
  button.innerHTML = ICON_COPY
  button.title = '复制代码'
  button.setAttribute('aria-label', '复制代码')

  let timer: number | undefined
  button.addEventListener('click', async () => {
    const ok = await copyText(code.textContent ?? '')
    button.innerHTML = ok ? ICON_DONE : ICON_FAIL
    button.dataset.copied = String(ok)
    button.setAttribute('aria-label', ok ? '已复制' : '复制失败')
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      button.innerHTML = ICON_COPY
      delete button.dataset.copied
      button.setAttribute('aria-label', '复制代码')
    }, 1600)
  })

  box.appendChild(button)
}

/** 幂等：重复调用不会套两层 */
export function setupCopyButtons(root: ParentNode = document) {
  for (const pre of Array.from(root.querySelectorAll<HTMLElement>('pre'))) {
    if (pre.closest(`.lg-code-copy, ${SKIP}`)) continue
    // mermaid 的源码块会被渲染逻辑换成图,不能包复制按钮(否则 mermaid 会把图塞进 wrapper)
    if (pre.dataset.language === 'mermaid') continue
    if (pre.hidden) continue
    wrap(pre)
  }
}
