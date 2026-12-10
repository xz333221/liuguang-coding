// 给正文里所有静态代码块加一个「复制」按钮。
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
  button.textContent = '复制'
  button.setAttribute('aria-label', '复制代码')

  let timer: number | undefined
  button.addEventListener('click', async () => {
    const ok = await copyText(code.textContent ?? '')
    button.textContent = ok ? '已复制' : '复制失败'
    button.dataset.copied = String(ok)
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      button.textContent = '复制'
      delete button.dataset.copied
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
