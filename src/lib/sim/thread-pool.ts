// 线程池流转模拟器：提交 N 个任务，按 ThreadPoolExecutor 的真实顺序分配。
//
// 每个任务只做一次判断：核心线程没满就开核心线程；否则进有界队列；
// 队列满且线程数 < max 才扩非核心线程；两者都满就拒绝。
// 结果区显示核心 / 队列 / 额外线程 / 拒绝四段的占用，数字由这套规则算出。

import { clamp, controls, el, note, range, readNumber, readouts } from './dom'

interface Outcome {
  coreUsed: number
  queued: number
  extraUsed: number
  rejected: number
  running: number
}

function allocate(tasks: number, core: number, capacity: number, max: number): Outcome {
  let running = 0
  let queued = 0
  let rejected = 0
  let coreUsed = 0
  let extraUsed = 0

  for (let index = 0; index < tasks; index += 1) {
    if (running < core) {
      running += 1
      coreUsed += 1
    } else if (queued < capacity) {
      queued += 1
    } else if (running < max) {
      running += 1
      extraUsed += 1
    } else {
      rejected += 1
    }
  }

  return { coreUsed, queued, extraUsed, rejected, running }
}

const MAX_SQUARES = 12

function lane(
  label: string,
  used: number,
  total: number,
  kind: 'core' | 'queue' | 'extra' | 'reject',
): HTMLElement {
  const root = el('div', 'lg-sim-pool-lane')
  root.dataset.kind = kind
  const head = el('span', 'lg-sim-pool-label', label)
  const count = el('span', 'lg-sim-pool-count', `${used} / ${total}`)
  const chips = el('div', 'lg-sim-pool-chips')

  const shown = Math.min(used, MAX_SQUARES)
  for (let index = 0; index < shown; index += 1) {
    chips.append(el('span', 'lg-sim-pool-chip is-on'))
  }
  for (let index = shown; index < Math.min(total, MAX_SQUARES); index += 1) {
    chips.append(el('span', 'lg-sim-pool-chip'))
  }
  if (used > MAX_SQUARES) chips.append(el('span', 'lg-sim-pool-more', `+${used - MAX_SQUARES}`))
  if (total > MAX_SQUARES && used <= MAX_SQUARES) {
    chips.append(el('span', 'lg-sim-pool-more', `… 共 ${total}`))
  }

  root.append(head, count, chips)
  return root
}

export function mountThreadPool(root: HTMLElement, config: Record<string, unknown>): void {
  let tasks = clamp(Math.round(readNumber(config, 'tasks', 10)), 1, 24)
  let core = clamp(Math.round(readNumber(config, 'core', 2)), 1, 6)
  let capacity = clamp(Math.round(readNumber(config, 'capacity', 4)), 0, 10)
  let max = clamp(Math.round(readNumber(config, 'max', 4)), core, 8)

  const lanes = el('div', 'lg-sim-pool')
  const summary = el('div')
  const advice = el('div', 'lg-sim-advice')
  const flow = el('p', 'lg-sim-flow')
  flow.textContent = `提交 ${tasks} 个任务 → 核心线程 → 队列 → 扩到 max → 拒绝`

  const tasksField = range({
    label: '提交任务数',
    min: 1,
    max: 24,
    step: 1,
    value: tasks,
    onInput: (value) => {
      tasks = Math.round(value)
      render()
    },
  })

  const capacityField = range({
    label: '队列容量',
    min: 0,
    max: 10,
    step: 1,
    value: capacity,
    onInput: (value) => {
      capacity = Math.round(value)
      render()
    },
  })

  const maxField = range({
    label: 'maximumPoolSize',
    min: 1,
    max: 8,
    step: 1,
    value: max,
    onInput: (value) => {
      max = Math.max(core, Math.round(value))
      if (max !== Math.round(value)) maxField.set(max)
      render()
    },
  })

  const coreField = range({
    label: 'corePoolSize',
    min: 1,
    max: 6,
    step: 1,
    value: core,
    onInput: (value) => {
      core = Math.round(value)
      if (max < core) {
        max = core
        maxField.set(max)
      }
      render()
    },
  })

  function render(): void {
    const outcome = allocate(tasks, core, capacity, max)
    lanes.replaceChildren(
      lane('核心线程', outcome.coreUsed, core, 'core'),
      lane('队列', outcome.queued, capacity, 'queue'),
      lane('额外线程', outcome.extraUsed, Math.max(0, max - core), 'extra'),
      lane('拒绝', outcome.rejected, tasks, 'reject'),
    )

    summary.replaceChildren(
      readouts([
        { label: '运行线程', value: `${outcome.running} / ${max}` },
        { label: '排队', value: `${outcome.queued} / ${capacity}` },
        { label: '拒绝', value: String(outcome.rejected) },
      ]),
    )

    advice.replaceChildren()
    if (outcome.rejected > 0) {
      const tip = note(
        `有 ${outcome.rejected} 个任务被拒绝：默认 AbortPolicy 会抛 RejectedExecutionException，调用方要能接住。`,
      )
      tip.classList.add('lg-sim-note--warn')
      advice.append(tip)
    }
    if (capacity === 0) {
      advice.append(note('队列容量为 0：核心满后直接扩线程，线程到 max 之后再提交就拒绝。'))
    } else if (outcome.queued < capacity && outcome.rejected === 0) {
      advice.append(
        note('队列还没满，maximumPoolSize 根本用不上——这就是无界队列会让 max 失效的原因。'),
      )
    } else {
      advice.append(note('顺序是先排队再扩线程；把队列调大，拒绝会延后，但排队延迟也在变长。'))
    }
  }

  root.replaceChildren(
    controls(tasksField.root, coreField.root, capacityField.root, maxField.root),
    flow,
    lanes,
    summary,
    advice,
  )
  render()
}
