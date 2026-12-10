// GC 模拟器：Eden → Survivor → Old 的对象流转。
//
// 分配把对象放进 Eden；触发 Minor GC 时按「存活率」筛掉一部分，
// 活下来的年龄 +1，达到晋升阈值就进 Old，否则复制到另一个 Survivor。
// 年龄、数量都是真实算出来的，不是写死的动画。

import { button, clamp, controls, el, note, range, readNumber, readouts } from './dom'

interface Heap {
  eden: number[]
  survivors: [number[], number[]]
  /** 当前 to-space 的下标（from-space 是另一个） */
  to: 0 | 1
  old: number[]
  last: string
}

const BATCH = 24
const MAX_DOTS = 60

function createHeap(): Heap {
  return {
    eden: [],
    survivors: [[], []],
    to: 0,
    old: [],
    last: '还没有回收。点「分配一批」，再点「触发 Minor GC」看对象去哪。',
  }
}

/** 均匀取 keepCount 个：存活对象在年龄上的分布不被人工偏向某一端 */
function sample<T>(items: readonly T[], keepCount: number): T[] {
  if (keepCount <= 0 || items.length === 0) return []
  const kept: T[] = []
  for (let index = 0; index < keepCount; index += 1) {
    const pick = Math.floor((index * items.length) / keepCount)
    kept.push(items[pick]!)
  }
  return kept
}

function minorGc(heap: Heap, survivalRate: number, threshold: number): void {
  const from = heap.to
  const to: 0 | 1 = from === 0 ? 1 : 0
  const candidates = [...heap.eden, ...heap.survivors[from]]
  const kept = sample(candidates, Math.round(candidates.length * survivalRate))

  heap.eden = []
  heap.survivors[from] = []
  heap.survivors[to] = []

  let promoted = 0
  for (const age of kept) {
    const nextAge = age + 1
    if (nextAge >= threshold) {
      heap.old.push(nextAge)
      promoted += 1
    } else {
      heap.survivors[to].push(nextAge)
    }
  }

  heap.to = to
  heap.last = `本次回收 ${candidates.length} 个对象：死亡 ${candidates.length - kept.length}，升入 Survivor ${kept.length - promoted}，晋升 Old ${promoted}。`
}

function region(label: string, count: number, kind: string, detail?: string): HTMLElement {
  const root = el('div', 'lg-sim-gc-region')
  root.dataset.kind = kind
  const head = el('div', 'lg-sim-gc-head')
  head.append(el('span', 'lg-sim-gc-label', label))
  head.append(el('span', 'lg-sim-gc-count', String(count)))
  root.append(head)

  const dots = el('div', 'lg-sim-gc-dots')
  for (let index = 0; index < Math.min(count, MAX_DOTS); index += 1) {
    dots.append(el('span', 'lg-sim-gc-dot'))
  }
  if (count > MAX_DOTS) dots.append(el('span', 'lg-sim-gc-more', `+${count - MAX_DOTS}`))
  root.append(dots)
  if (detail) root.append(el('span', 'lg-sim-gc-detail', detail))
  return root
}

export function mountGc(root: HTMLElement, config: Record<string, unknown>): void {
  let threshold = clamp(Math.round(readNumber(config, 'threshold', 3)), 1, 15)
  let survival = clamp(readNumber(config, 'survival', 50), 0, 100)
  let heap = createHeap()

  const regions = el('div', 'lg-sim-gc')
  const summary = el('div')
  const action = note('')
  const advice = el('div', 'lg-sim-advice')
  const actions = el('div', 'lg-sim-actions')

  const thresholdField = range({
    label: '晋升阈值（次 GC）',
    min: 1,
    max: 15,
    step: 1,
    value: threshold,
    format: (value) => String(value),
    onInput: (value) => {
      threshold = Math.round(value)
      render()
    },
  })

  const survivalField = range({
    label: '对象存活率',
    min: 0,
    max: 100,
    step: 5,
    value: survival,
    format: (value) => `${value}%`,
    onInput: (value) => {
      survival = value
      render()
    },
  })

  const allocBtn = button(`分配 ${BATCH} 个对象`)
  const gcBtn = button('触发 Minor GC', true)
  const resetBtn = button('重置')
  actions.append(allocBtn, gcBtn, resetBtn)

  allocBtn.addEventListener('click', () => {
    for (let index = 0; index < BATCH; index += 1) heap.eden.push(0)
    heap.last = `向 Eden 分配了 ${BATCH} 个新对象（年龄 0）。Eden 现在有 ${heap.eden.length} 个，触发 GC 时才会清理。`
    render()
  })

  gcBtn.addEventListener('click', () => {
    if (heap.eden.length + heap.survivors[heap.to].length === 0) {
      heap.last = 'Eden 与 Survivor 都是空的，没有可回收的对象。'
      render()
      return
    }
    minorGc(heap, survival / 100, threshold)
    render()
  })

  resetBtn.addEventListener('click', () => {
    heap = createHeap()
    render()
  })

  function render(): void {
    const active = heap.survivors[heap.to].length
    const inactive = heap.survivors[heap.to === 0 ? 1 : 0].length
    regions.replaceChildren(
      region('Eden', heap.eden.length, 'eden', '新对象先放这里'),
      region(
        'Survivor（to-space）',
        active,
        'survivor',
        inactive === 0 ? '另一个 Survivor 为空' : `另一个 Survivor 还有 ${inactive} 个`,
      ),
      region('Old', heap.old.length, 'old', '熬过阈值或装不下时晋升'),
    )

    const total = heap.eden.length + active + heap.old.length
    summary.replaceChildren(
      readouts([
        { label: 'Eden', value: String(heap.eden.length) },
        { label: 'Survivor', value: String(active) },
        { label: 'Old', value: String(heap.old.length) },
        { label: '对象总数', value: String(total) },
      ]),
    )

    action.textContent = heap.last
    advice.replaceChildren()
    if (survival >= 90) {
      advice.append(
        note('存活率很高时复制成本会上去，Survivor 也容易装不下，JVM 会提前晋升到 Old。'),
      )
    }
    if (threshold >= 10) {
      advice.append(note(`阈值 ${threshold}：对象要在 Survivor 熬过 ${threshold} 次 GC 才进 Old。`))
    } else {
      advice.append(note(`阈值 ${threshold}：年龄到 ${threshold} 就晋升；调高它可以让对象多留一会儿。`))
    }
  }

  root.replaceChildren(
    controls(thresholdField.root, survivalField.root),
    actions,
    regions,
    summary,
    action,
    advice,
  )
  render()
}
