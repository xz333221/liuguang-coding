// 采样模拟器：温度 / top-k / top-p → 词表概率条，点「采样」按概率抽一个 token。
//
// 用 src/lib/softmax.ts 里同一份示例 logits，和文章里的表格对得上。
// top-k / top-p 都是先截断候选、再在剩余集合上重新归一化，和真实框架的做法一致。

import { candidates, formatPercent, sample, softmax } from '../softmax'
import {
  button,
  clamp,
  controls,
  el,
  note,
  range,
  readNumber,
  readouts,
} from './dom'

interface Filtered {
  /** 在原始候选里的下标，采样结果与高亮都用它 */
  index: number
  token: string
  probability: number
}

function filter(temperature: number, topK: number, topP: number): Filtered[] {
  const base = softmax(candidates, temperature)
  const order = candidates
    .map((_, index) => index)
    .sort((a, b) => (base[b] ?? 0) - (base[a] ?? 0))

  let keep = order
  if (topK > 0) keep = keep.slice(0, clamp(topK, 1, candidates.length))

  if (topP < 1) {
    const nucleus: number[] = []
    let cumulative = 0
    for (const index of keep) {
      nucleus.push(index)
      cumulative += base[index] ?? 0
      if (cumulative >= topP) break
    }
    keep = nucleus.length > 0 ? nucleus : [keep[0]!]
  }

  const total = keep.reduce((sum, index) => sum + (base[index] ?? 0), 0)
  return keep.map((index) => ({
    index,
    token: candidates[index]?.token ?? '',
    probability: total > 0 ? (base[index] ?? 0) / total : 0,
  }))
}

export function mountSampling(root: HTMLElement, config: Record<string, unknown>): void {
  let temperature = clamp(readNumber(config, 'temperature', 1), 0.05, 2)
  let topK = clamp(Math.round(readNumber(config, 'topK', 0)), 0, candidates.length)
  let topP = clamp(readNumber(config, 'topP', 1), 0.05, 1)
  let picked: number | null = null

  const bars = el('div', 'lg-sim-probs')
  const stats = el('div')
  const status = note('调温度看分布变尖还是变平；再点「采样」，每次抽到的 token 可能不同。')
  const resetStatus = () => {
    status.textContent = '参数变了：分布已重算，再点「采样一次」看这次抽到谁。'
  }

  const tempField = range({
    label: '温度',
    min: 0.05,
    max: 2,
    step: 0.05,
    value: temperature,
    format: (value) => value.toFixed(2),
    onInput: (value) => {
      temperature = value
      picked = null
      resetStatus()
      render()
    },
  })

  const kField = range({
    label: 'top-k',
    min: 0,
    max: candidates.length,
    step: 1,
    value: topK,
    format: (value) => (value === 0 ? '不限' : String(value)),
    onInput: (value) => {
      topK = Math.round(value)
      picked = null
      resetStatus()
      render()
    },
  })

  const pField = range({
    label: 'top-p',
    min: 0.05,
    max: 1,
    step: 0.05,
    value: topP,
    format: (value) => (value >= 1 ? '不限' : value.toFixed(2)),
    onInput: (value) => {
      topP = value
      picked = null
      resetStatus()
      render()
    },
  })

  const draw = button('采样一次', true)
  const reset = button('重置高亮')
  const actions = el('div', 'lg-sim-actions')
  actions.append(draw, reset)

  draw.addEventListener('click', () => {
    const rows = filter(temperature, topK, topP)
    const hit = sample(rows.map((row) => row.probability))
    const pickedRow = rows[hit]
    if (!pickedRow) return
    picked = pickedRow.index
    status.textContent = `本次抽中「${pickedRow.token}」（该 token 当前概率 ${formatPercent(pickedRow.probability)}）。重复点，低概率 token 偶尔也会出现。`
    status.classList.remove('lg-sim-note--warn')
    render()
  })

  reset.addEventListener('click', () => {
    picked = null
    status.textContent = '已清除高亮。再点「采样一次」看这一次抽到谁。'
    render()
  })

  function render(): void {
    const rows = filter(temperature, topK, topP)
    bars.replaceChildren()

    for (const row of rows) {
      const item = el('div', 'lg-sim-prob')
      if (row.index === picked) item.classList.add('lg-sim-prob--picked')
      const name = el('span', 'lg-sim-prob-name', row.token)
      const track = el('div', 'lg-sim-prob-track')
      const fill = el('div', 'lg-sim-prob-fill')
      fill.style.width = `${Math.max(row.probability * 100, 0.5)}%`
      track.append(fill)
      const value = el('span', 'lg-sim-prob-value', formatPercent(row.probability))
      item.append(name, track, value)
      bars.append(item)
    }

    stats.replaceChildren(
      readouts([
        { label: '候选数', value: `${rows.length} / ${candidates.length}` },
        { label: '最高概率', value: formatPercent(rows[0]?.probability ?? 0) },
      ]),
    )
  }

  root.replaceChildren(
    controls(tempField.root, kField.root, pField.root),
    bars,
    stats,
    actions,
    status,
  )
  render()
}
