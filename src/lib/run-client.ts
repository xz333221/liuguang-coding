// 「运行结果 + 逐步推演」的客户端逻辑。
//
// 骨架由 run-markup.ts 在构建期输出；这里只做接管：
// - 点「下一步」时高亮源码对应行（用 .line 元素的 rect 在 pre 里放一块底色，
//   不改 Shiki 的 DOM，也不依赖它给行加 attribute）；
// - 同步显示这一步的变量快照与说明。
// 页面上可以有任意多个块，各自独立状态。

import type { RunStep, RunValue } from './run-markup'

type StepNode = RunStep & { vars?: Record<string, RunValue> }

const formatValue = (value: RunValue): string => {
  if (typeof value === 'string') return value
  if (value === null) return 'null'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function bind(root: HTMLElement) {
  const dataNode = root.querySelector<HTMLScriptElement>('[data-run-data]')
  const stepsBox = root.querySelector<HTMLElement>('[data-run-steps]')
  const noteBox = root.querySelector<HTMLElement>('[data-run-note]')
  const varsBox = root.querySelector<HTMLElement>('[data-run-vars]')
  const progress = root.querySelector<HTMLElement>('[data-run-progress]')
  const prevBtn = root.querySelector<HTMLButtonElement>('[data-run-prev]')
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-run-next]')
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-run-reset]')
  const codeBox = root.querySelector<HTMLElement>('[data-run-code]')

  if (!stepsBox || !noteBox || !varsBox || !progress || !prevBtn || !nextBtn || !codeBox) return

  let steps: StepNode[] = []
  try {
    const parsed: unknown = JSON.parse(dataNode?.textContent ?? '[]')
    if (Array.isArray(parsed)) steps = parsed as StepNode[]
  } catch {
    return
  }
  if (steps.length === 0) return

  const pre = codeBox.querySelector<HTMLPreElement>('pre')
  const code = pre?.querySelector<HTMLElement>('code')
  let lines: HTMLElement[] = []

  const lineElements = () => {
    if (lines.length > 0) return lines
    if (!code) return lines
    lines = Array.from(code.querySelectorAll<HTMLElement>('.line'))
    return lines
  }

  let highlight: HTMLElement | null = null
  let currentIndex = -1

  const clearHighlight = () => {
    highlight?.remove()
    highlight = null
  }

  const paintLine = (lineNumber: number | undefined) => {
    if (!pre || !code || lineNumber == null) {
      clearHighlight()
      return
    }
    const target = lineElements()[lineNumber - 1]
    if (!target) {
      clearHighlight()
      return
    }

    if (!highlight) {
      // pre 的内容模型只允许 phrasing content,用 span 绝对定位;不能塞 div
      highlight = document.createElement('span')
      highlight.className = 'lg-run-hl'
      highlight.setAttribute('aria-hidden', 'true')
      pre.appendChild(highlight)
    }

    const preRect = pre.getBoundingClientRect()
    const lineRect = target.getBoundingClientRect()
    // .line 是 inline 元素,rect 只有字形高度;按 pre 的行高补上上下半行,
    // 否则高亮只盖住文字本身,看起来比一行窄。
    const lineHeight = Number.parseFloat(getComputedStyle(code).lineHeight)
    const height = Number.isFinite(lineHeight) ? lineHeight : lineRect.height
    const top = lineRect.top - preRect.top - pre.clientTop + pre.scrollTop
    highlight.style.top = `${top - Math.max(0, (height - lineRect.height) / 2)}px`
    highlight.style.height = `${height}px`
    highlight.style.width = `${Math.max(code.scrollWidth, pre.clientWidth)}px`
  }

  const renderVars = (vars: StepNode['vars']) => {
    varsBox.replaceChildren()
    if (!vars || Object.keys(vars).length === 0) {
      const empty = document.createElement('span')
      empty.className = 'lg-run-empty'
      empty.textContent = '这一步没有变量变化。'
      varsBox.appendChild(empty)
      return
    }

    for (const [key, value] of Object.entries(vars)) {
      const item = document.createElement('span')
      item.className = 'lg-run-var'
      const name = document.createElement('span')
      name.className = 'lg-run-var-key'
      name.textContent = key
      const val = document.createElement('span')
      val.className = 'lg-run-var-val'
      val.textContent = formatValue(value)
      item.append(name, val)
      varsBox.appendChild(item)
    }
  }

  const render = () => {
    const total = steps.length
    if (currentIndex < 0) {
      progress.textContent = `共 ${total} 步`
      noteBox.textContent = '点「下一步」逐步看源码行与变量快照。'
      noteBox.hidden = false
      noteBox.classList.add('lg-run-note--idle')
      renderVars(undefined)
      prevBtn.disabled = true
      nextBtn.disabled = false
      if (resetBtn) resetBtn.hidden = true
      clearHighlight()
      return
    }

    const step = steps[currentIndex]
    progress.textContent = `第 ${currentIndex + 1} / ${total} 步`
    noteBox.classList.remove('lg-run-note--idle')
    noteBox.textContent = step.note ?? ''
    noteBox.hidden = !step.note
    renderVars(step.vars)
    prevBtn.disabled = currentIndex === 0
    nextBtn.disabled = currentIndex === total - 1
    if (resetBtn) resetBtn.hidden = currentIndex !== total - 1
    paintLine(step.line)
  }

  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) currentIndex -= 1
    render()
  })

  nextBtn.addEventListener('click', () => {
    if (currentIndex < steps.length - 1) currentIndex += 1
    render()
  })

  resetBtn?.addEventListener('click', () => {
    currentIndex = -1
    render()
  })

  // 窗口尺寸变化后行高会变，当前步骤的底色要跟着重算
  window.addEventListener('resize', () => {
    if (currentIndex >= 0) paintLine(steps[currentIndex].line)
  })

  render()
}

/** 幂等：组件渲染的块和 markdown 生成的块都走这里 */
export function setupRunResults(root: ParentNode = document) {
  for (const node of Array.from(
    root.querySelectorAll<HTMLElement>('[data-run]:not([data-run-ready])'),
  )) {
    node.dataset.runReady = 'true'
    bind(node)
  }
}
