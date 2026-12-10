// 事件循环模拟器：调用栈、微任务队列、宏任务队列三条时间线，单步或播放。
//
// 这里不是把顺序写死成一张表，而是真的跑一个小模型：
// 一个「宏任务」是一串操作（输出 / 排微任务 / 排宏任务），
// 每次栈空后先清空微任务（过程中新排入的也算），再给一次渲染检查，最后取下一个宏任务。
// 所以只要模型对，任何示例的执行顺序都是算出来的。

import { button, controls, el, note, range, select } from './dom'

type Op =
  | { kind: 'log'; text: string }
  | { kind: 'micro'; label: string; body: Op[] }
  | { kind: 'macro'; label: string; body: Op[] }

interface Task {
  label: string
  ops: Op[]
  pc: number
}

interface Snapshot {
  stack: string[]
  micro: string[]
  macro: string[]
  log: string[]
  note: string
  done: boolean
}

/** 一串链式微任务：m1 排 m2，m2 排 m3……都在同一次清空里跑完 */
function microChain(count: number): Op[] {
  if (count <= 0) return []
  let body: Op[] = [{ kind: 'log', text: `m${count}` }]
  for (let index = count - 1; index >= 1; index -= 1) {
    body = [
      { kind: 'log', text: `m${index}` },
      { kind: 'micro', label: `then m${index + 1}`, body },
    ]
  }
  return [{ kind: 'micro', label: 'then m1', body }]
}

function scenario(kind: string, extraMicros: number): Op[] {
  const chain = microChain(extraMicros)
  if (kind === 'nested') {
    return [
      ...chain,
      {
        kind: 'micro',
        label: 'then A',
        body: [
          { kind: 'log', text: 'A' },
          { kind: 'micro', label: 'then B', body: [{ kind: 'log', text: 'B' }] },
        ],
      },
      { kind: 'micro', label: 'then C', body: [{ kind: 'log', text: 'C' }] },
      { kind: 'log', text: '同步代码' },
    ]
  }
  if (kind === 'macro-chain') {
    return [
      ...chain,
      {
        kind: 'macro',
        label: 'timer 1',
        body: [
          { kind: 'log', text: 't1' },
          {
            kind: 'macro',
            label: 'timer 2',
            body: [
              { kind: 'log', text: 't2' },
              { kind: 'macro', label: 'timer 3', body: [{ kind: 'log', text: 't3' }] },
            ],
          },
        ],
      },
      { kind: 'log', text: '同步 A' },
      { kind: 'log', text: '同步 B' },
    ]
  }
  return [
    ...chain,
    { kind: 'log', text: '1' },
    { kind: 'macro', label: 'setTimeout(cb)', body: [{ kind: 'log', text: '2' }] },
    { kind: 'micro', label: 'then 3', body: [{ kind: 'log', text: '3' }] },
    { kind: 'micro', label: 'queueMicrotask 4', body: [{ kind: 'log', text: '4' }] },
    { kind: 'log', text: '5' },
  ]
}

class EventLoopSim {
  private micro: Task[] = []
  private macro: Task[] = []
  private current: Task | null
  private stack: string[]
  private lines: string[] = []
  private pendingRender = false
  private finished = false
  private message = '点「单步」或「播放」，按宏任务 → 微任务 → 渲染的顺序走一遍。'
  private steps = 0

  constructor(script: Op[]) {
    this.current = { label: 'script（当前宏任务）', ops: script, pc: 0 }
    this.stack = ['script（当前宏任务）']
  }

  get done(): boolean {
    return this.finished
  }

  step(): void {
    if (this.finished) return
    this.steps += 1

    if (this.current) {
      const op = this.current.ops[this.current.pc]
      if (op) {
        this.current.pc += 1
        this.run(op)
        return
      }
      const finishedLabel = this.current.label
      this.current = null
      this.stack = []
      if (this.micro.length > 0) {
        this.message = `「${finishedLabel}」执行完，调用栈空；先清空微任务。`
      } else {
        this.pendingRender = true
        this.message = `「${finishedLabel}」执行完，调用栈空，微任务队列也空了。`
      }
      return
    }

    const micro = this.micro.shift()
    if (micro) {
      this.current = micro
      this.stack = [micro.label]
      this.message = `清空微任务：取「${micro.label}」。`
      return
    }

    if (this.pendingRender) {
      this.pendingRender = false
      this.message = '这一轮微任务清空，浏览器获得一次渲染检查的机会（样式 → 布局 → 绘制）。'
      return
    }

    const macro = this.macro.shift()
    if (macro) {
      this.current = macro
      this.stack = [macro.label]
      this.message = `取下一个宏任务：「${macro.label}」。`
      return
    }

    this.finished = true
    this.message = '所有队列为空，事件循环停在这里，等待新事件。'
  }

  private run(op: Op): void {
    if (op.kind === 'log') {
      this.lines.push(op.text)
      this.message = `执行同步代码，输出 ${op.text}。`
      return
    }
    if (op.kind === 'micro') {
      this.micro.push({ label: op.label, ops: op.body, pc: 0 })
      this.message = `排入微任务「${op.label}」，等当前宏任务的同步代码跑完再清。`
      return
    }
    this.macro.push({ label: op.label, ops: op.body, pc: 0 })
    this.message = `排入宏任务「${op.label}」，要等这一轮结束才轮到它。`
  }

  snapshot(): Snapshot {
    return {
      stack: [...this.stack],
      micro: this.micro.map((task) => task.label),
      macro: this.macro.map((task) => task.label),
      log: [...this.lines],
      note: `第 ${this.steps} 步 · ${this.message}`,
      done: this.finished,
    }
  }
}

function lane(title: string, empty: string): { root: HTMLElement; body: HTMLElement } {
  const root = el('div', 'lg-sim-loop-col')
  root.append(el('span', 'lg-sim-loop-title', title))
  const body = el('div', 'lg-sim-loop-items')
  body.dataset.empty = empty
  root.append(body)
  return { root, body }
}

export function mountEventLoop(root: HTMLElement, config: Record<string, unknown>): void {
  const allowed = ['classic', 'nested', 'macro-chain'] as const
  const example = config.example
  let kind: string =
    typeof example === 'string' && (allowed as readonly string[]).includes(example) ? example : 'classic'
  let extra = Math.min(3, Math.max(0, Math.round(Number(config.extraMicros) || 0)))
  let timer: number | undefined

  let sim = new EventLoopSim(scenario(kind, extra))

  const stackLane = lane('调用栈', '空')
  const microLane = lane('微任务队列', '空')
  const macroLane = lane('宏任务队列', '空')
  const lanes = el('div', 'lg-sim-loop')
  lanes.append(stackLane.root, microLane.root, macroLane.root)

  const logBox = el('div', 'lg-sim-loop-log')
  const noteBox = note('')
  const progress = el('span', 'lg-sim-progress')
  const actions = el('div', 'lg-sim-actions')
  const stepBtn = button('单步', true)
  const playBtn = button('播放')
  const resetBtn = button('重置')
  actions.append(stepBtn, playBtn, resetBtn)

  const exampleField = select({
    label: '示例',
    value: kind,
    items: [
      { value: 'classic', label: '经典 1 5 3 4 2' },
      { value: 'nested', label: '嵌套微任务' },
      { value: 'macro-chain', label: '宏任务里排宏任务' },
    ],
    onChange: (value) => {
      kind = value
      reset()
    },
  })

  const extraField = range({
    label: '追加链式微任务',
    min: 0,
    max: 3,
    step: 1,
    value: extra,
    format: (value) => `${value} 个`,
    onInput: (value) => {
      extra = Math.round(value)
      reset()
    },
  })

  function stop(): void {
    if (timer != null) {
      window.clearInterval(timer)
      timer = undefined
    }
    playBtn.textContent = '播放'
  }

  function reset(): void {
    stop()
    sim = new EventLoopSim(scenario(kind, extra))
    render()
  }

  function render(): void {
    const state = sim.snapshot()
    fill(stackLane.body, state.stack)
    fill(microLane.body, state.micro)
    fill(macroLane.body, state.macro)

    logBox.replaceChildren()
    if (state.log.length === 0) {
      logBox.append(el('span', 'lg-sim-loop-empty', '还没有输出。'))
    } else {
      state.log.forEach((line, index) => {
        const chip = el('span', 'lg-sim-loop-out', line)
        if (index === state.log.length - 1) chip.classList.add('lg-sim-loop-out--latest')
        logBox.append(chip)
      })
    }

    noteBox.textContent = state.note
    progress.textContent = state.done ? '已结束' : '可继续'
    stepBtn.disabled = state.done
    playBtn.disabled = state.done
    if (state.done) stop()
  }

  function fill(body: HTMLElement, items: string[]): void {
    body.replaceChildren()
    if (items.length === 0) {
      body.append(el('span', 'lg-sim-loop-empty', body.dataset.empty ?? '空'))
      return
    }
    for (const label of items) body.append(el('span', 'lg-sim-loop-item', label))
  }

  function tick(): void {
    sim.step()
    render()
  }

  stepBtn.addEventListener('click', tick)

  playBtn.addEventListener('click', () => {
    if (timer != null) {
      stop()
      return
    }
    playBtn.textContent = '暂停'
    timer = window.setInterval(() => {
      tick()
      if (sim.done) stop()
    }, 700)
  })

  resetBtn.addEventListener('click', reset)

  const head = el('div', 'lg-sim-actions lg-sim-actions--split')
  head.append(progress, actions)

  root.replaceChildren(
    controls(exampleField.root, extraField.root),
    lanes,
    logBox,
    head,
    noteBox,
  )
  render()
}
