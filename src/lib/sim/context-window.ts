// 上下文预算模拟器：把 system、历史、文档、当前问题、输出预留摊在一条总预算上。
//
// 当前问题的 token 按文章里的经验值估算（中文 1.8 字符 / token），其余是滑杆直接给的。
// 超出窗口时给出按各项占比推导的建议，而不是一句笼统的「截断一下」。

import {
  clamp,
  controls,
  el,
  note,
  range,
  readNumber,
  readString,
  readouts,
  select,
} from './dom'

const WINDOWS = [4096, 8192, 16384, 32768, 131072] as const

const formatTokens = (value: number) => `${Math.round(value).toLocaleString('en-US')} tok`

/** 中文估算：1.8 个字符一个 token；英文混排也按这个粗算，和文章口径一致 */
export function estimateTokens(text: string): number {
  const chars = Array.from(text.trim()).length
  return Math.ceil(chars / 1.8)
}

export function mountContextWindow(root: HTMLElement, config: Record<string, unknown>): void {
  let windowSize = clamp(readNumber(config, 'window', 8192), 1024, 131072)
  let system = clamp(readNumber(config, 'system', 900), 0, 6000)
  let history = clamp(readNumber(config, 'history', 2600), 0, 12000)
  let doc = clamp(readNumber(config, 'doc', 1800), 0, 16000)
  let output = clamp(readNumber(config, 'output', 1024), 128, 8192)

  const question = el('textarea', 'lg-sim-text')
  question.rows = 2
  question.spellcheck = false
  question.value = readString(
    config,
    'question',
    '把这周的会议记录整理成三条结论，每条不超过 40 字。',
  )

  const questionField = el('label', 'lg-sim-field lg-sim-field--wide')
  const questionHead = el('span', 'lg-sim-field-head')
  questionHead.append(el('span', 'lg-sim-field-label', '当前问题（按 1.8 字符/token 估算）'))
  const questionOut = el('output', 'lg-sim-field-out')
  questionHead.append(questionOut)
  questionField.append(questionHead, question)

  const budget = el('div', 'lg-sim-budget')
  const track = el('div', 'lg-sim-budget-track')
  const mark = el('div', 'lg-sim-budget-mark')
  mark.append(el('span', 'lg-sim-budget-mark-label', '窗口上限'))
  const overflow = el('div', 'lg-sim-budget-overflow')
  budget.append(track, mark, overflow)

  const legend = el('div', 'lg-sim-legend')
  const summary = el('div')
  const advice = el('div', 'lg-sim-advice')

  const windowField = select({
    label: '窗口上限',
    value: String(windowSize),
    items: WINDOWS.map((value) => ({ value: String(value), label: `${value / 1024}K token` })),
    onChange: (value) => {
      windowSize = Number(value)
      render()
    },
  })

  const systemField = range({
    label: 'system / 规则',
    min: 0,
    max: 6000,
    step: 50,
    value: system,
    format: formatTokens,
    onInput: (value) => {
      system = value
      render()
    },
  })

  const historyField = range({
    label: '对话历史',
    min: 0,
    max: 12000,
    step: 100,
    value: history,
    format: formatTokens,
    onInput: (value) => {
      history = value
      render()
    },
  })

  const docField = range({
    label: '检索文档',
    min: 0,
    max: 16000,
    step: 100,
    value: doc,
    format: formatTokens,
    onInput: (value) => {
      doc = value
      render()
    },
  })

  const outputField = range({
    label: '输出预留',
    min: 128,
    max: 8192,
    step: 128,
    value: output,
    format: formatTokens,
    onInput: (value) => {
      output = value
      render()
    },
  })

  question.addEventListener('input', render)

  const SEGMENTS = ['system', 'history', 'doc', 'question', 'output'] as const
  type SegmentKind = (typeof SEGMENTS)[number]
  const labels: Record<SegmentKind, string> = {
    system: 'system',
    history: '历史',
    doc: '文档',
    question: '当前问题',
    output: '输出预留',
  }

  function render(): void {
    const questionTokens = estimateTokens(question.value)
    const tokens: Record<SegmentKind, number> = {
      system,
      history,
      doc,
      question: questionTokens,
      output,
    }
    const total = SEGMENTS.reduce((sum, kind) => sum + tokens[kind], 0)
    const basis = Math.max(total, windowSize)

    questionOut.textContent = formatTokens(questionTokens)

    // 预算条：每段按占 basis 的比例画，窗口上限处画一条竖线，超出的部分盖斜纹
    for (const child of Array.from(budget.querySelectorAll('.lg-sim-budget-seg'))) child.remove()
    for (const kind of SEGMENTS) {
      const seg = el('div', 'lg-sim-budget-seg')
      seg.dataset.kind = kind
      seg.style.width = `${(tokens[kind] / basis) * 100}%`
      track.append(seg)
    }
    mark.style.left = `${Math.min((windowSize / basis) * 100, 100)}%`
    // 刻度贴到右端时把标签放到线的左边，否则会被容器裁掉
    mark.classList.toggle('is-right', windowSize / basis > 0.7)
    const overflowed = total > windowSize
    overflow.hidden = !overflowed
    overflow.style.left = `${Math.min((windowSize / basis) * 100, 100)}%`

    legend.replaceChildren()
    for (const kind of SEGMENTS) {
      const item = el('span', 'lg-sim-legend-item')
      const dot = el('span', 'lg-sim-legend-dot')
      dot.dataset.kind = kind
      item.append(dot, el('span', '', `${labels[kind]} ${formatTokens(tokens[kind])}`))
      legend.append(item)
    }

    summary.replaceChildren(
      readouts([
        {
          label: '已用',
          value: `${Math.round(total).toLocaleString('en-US')} / ${windowSize.toLocaleString('en-US')}`,
        },
        {
          label: overflowed ? '超支' : '剩余',
          value: formatTokens(Math.abs(windowSize - total)),
        },
      ]),
    )

    advice.replaceChildren()
    if (overflowed) {
      const tip = note(
        `超出 ${formatTokens(total - windowSize)}。先把历史（${formatTokens(history)}）摘要到 1200 以内，或只保留检索命中的文档片段（当前 ${formatTokens(doc)}）；system 与输出预留不要动。`,
      )
      tip.classList.add('lg-sim-note--warn')
      advice.append(tip)
    } else {
      advice.append(note('预算够用。历史继续增长前先做摘要，别等超了再截断。'))
    }
    if (output < 512) {
      advice.append(note('输出预留偏小，长回答会被截断；max_tokens 同时也是成本上限。'))
    }
  }

  root.replaceChildren(
    controls(windowField.root, systemField.root, historyField.root, docField.root, outputField.root),
    questionField,
    budget,
    legend,
    summary,
    advice,
  )
  render()
}
