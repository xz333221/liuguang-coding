// 分支模型模拟器：Git Flow / GitHub Flow / Trunk-based 三种分支路径的横向生长。
//
// 每个模型只是一份事件序列（branch / commit / merge / tag），画布上的坐标全部
// 由「事件在序列里的位置 + 泳道顺序」算出来，没有一处写死坐标。
// 播放时按事件逐条显形：分支从上一处 HEAD 弯出去，合并再弯回目标泳道。
// 默认不自动播放，prefers-reduced-motion 下也保留手动单步（CSS 里关掉过渡即可）。

import { button, clamp, controls, el, note, select } from './dom'

type EventKind = 'branch' | 'commit' | 'merge' | 'tag'

interface FlowEvent {
  kind: EventKind
  /** 事件发生的泳道 */
  lane: string
  /** branch / merge 的来源泳道 */
  from?: string
  /** 提交说明或标签名 */
  label?: string
}

interface FlowLane {
  name: string
  color: string
}

interface FlowModel {
  key: string
  label: string
  hint: string
  lanes: FlowLane[]
  events: FlowEvent[]
}

const lane = (name: string, color: string): FlowLane => ({ name, color })

const MODELS: FlowModel[] = [
  {
    key: 'git-flow',
    label: 'Git Flow',
    hint: 'main 与 develop 两条长线常驻；feature、release、hotfix 都是短分支，各自从该拉的地方拉出、合回该回的地方。',
    lanes: [
      lane('main', 'var(--accent)'),
      lane('develop', 'var(--code-function)'),
      lane('feature/login', 'var(--code-string)'),
      lane('release/1.0', 'var(--code-tag)'),
      lane('hotfix/1.0.1', 'var(--wrong)'),
    ],
    events: [
      { kind: 'commit', lane: 'main', label: '初始提交' },
      { kind: 'branch', lane: 'develop', from: 'main' },
      { kind: 'commit', lane: 'develop', label: '集成日常提交' },
      { kind: 'branch', lane: 'feature/login', from: 'develop' },
      { kind: 'commit', lane: 'feature/login', label: '登录表单' },
      { kind: 'commit', lane: 'feature/login', label: '校验与错误提示' },
      { kind: 'merge', lane: 'develop', from: 'feature/login' },
      { kind: 'branch', lane: 'release/1.0', from: 'develop' },
      { kind: 'commit', lane: 'release/1.0', label: '修发布问题' },
      { kind: 'merge', lane: 'main', from: 'release/1.0' },
      { kind: 'tag', lane: 'main', label: 'v1.0' },
      { kind: 'merge', lane: 'develop', from: 'release/1.0' },
      { kind: 'branch', lane: 'hotfix/1.0.1', from: 'main' },
      { kind: 'commit', lane: 'hotfix/1.0.1', label: '修复线上崩溃' },
      { kind: 'merge', lane: 'main', from: 'hotfix/1.0.1' },
      { kind: 'tag', lane: 'main', label: 'v1.0.1' },
      { kind: 'merge', lane: 'develop', from: 'hotfix/1.0.1' },
    ],
  },
  {
    key: 'github-flow',
    label: 'GitHub Flow',
    hint: '只有 main 一条长线，特性分支活几天就通过 PR 合回来，main 每次合并后继续前进。',
    lanes: [
      lane('main', 'var(--accent)'),
      lane('feature/search', 'var(--code-string)'),
      lane('feature/cart', 'var(--code-string)'),
    ],
    events: [
      { kind: 'commit', lane: 'main', label: '初始提交' },
      { kind: 'branch', lane: 'feature/search', from: 'main' },
      { kind: 'commit', lane: 'feature/search', label: '搜索框' },
      { kind: 'commit', lane: 'feature/search', label: '结果过滤' },
      { kind: 'merge', lane: 'main', from: 'feature/search' },
      { kind: 'commit', lane: 'main', label: '部署第一版' },
      { kind: 'branch', lane: 'feature/cart', from: 'main' },
      { kind: 'commit', lane: 'feature/cart', label: '购物车' },
      { kind: 'merge', lane: 'main', from: 'feature/cart' },
      { kind: 'commit', lane: 'main', label: '部署第二版' },
    ],
  },
  {
    key: 'trunk',
    label: 'Trunk-based',
    hint: '只有 main 一条主干，提交连续往前走；未完成的特性用开关挡在代码里，发布靠 tag 标记。',
    lanes: [lane('main', 'var(--accent)')],
    events: [
      { kind: 'commit', lane: 'main', label: '提交 1' },
      { kind: 'commit', lane: 'main', label: '提交 2' },
      { kind: 'tag', lane: 'main', label: 'v1.0' },
      { kind: 'commit', lane: 'main', label: '提交 3' },
      { kind: 'commit', lane: 'main', label: '提交 4' },
      { kind: 'tag', lane: 'main', label: 'v1.1' },
      { kind: 'commit', lane: 'main', label: '提交 5' },
    ],
  },
]

function sentence(event: FlowEvent): string {
  switch (event.kind) {
    case 'branch':
      return `从 ${event.from} 拉出 ${event.lane}`
    case 'commit':
      return `${event.lane} 上提交「${event.label}」`
    case 'merge':
      return `把 ${event.from} 合并回 ${event.lane}`
    case 'tag':
      return `${event.lane} 上打标签 ${event.label}`
  }
}

const NS = 'http://www.w3.org/2000/svg'
const LEFT = 148
const RIGHT = 44
const LANE_GAP = 46
const BASE_WIDTH = 880

interface Point {
  x: number
  y: number
}

interface NodeSpec extends Point {
  at: number
  kind: 'commit' | 'branch' | 'merge'
  color: string
}

interface EdgeSpec {
  at: number
  from: Point
  to: Point
  color: string
}

interface TagSpec {
  at: number
  x: number
  y: number
  label: string
}

interface Layout {
  width: number
  height: number
  laneY: Map<string, number>
  nodes: NodeSpec[]
  edges: EdgeSpec[]
  tags: TagSpec[]
}

/** 所有坐标都由事件序号与泳道序号算出，换一份事件序列就能直接重排 */
function buildLayout(model: FlowModel): Layout {
  const laneIndex = new Map(model.lanes.map((item, index) => [item.name, index]))
  const colorOf = new Map(model.lanes.map((item) => [item.name, item.color]))
  const laneSpan = (model.lanes.length - 1) * LANE_GAP
  const height = Math.max(150, laneSpan + 96)
  const top = (height - laneSpan) / 2 + 4
  const yOf = (name: string) => top + (laneIndex.get(name) ?? 0) * LANE_GAP

  const slots = model.events.filter((event) => event.kind !== 'tag').length
  const gap =
    slots > 1 ? clamp((BASE_WIDTH - LEFT - RIGHT) / (slots - 1), 46, BASE_WIDTH) : BASE_WIDTH / 2
  const width = LEFT + gap * Math.max(0, slots - 1) + RIGHT

  const nodes: NodeSpec[] = []
  const edges: EdgeSpec[] = []
  const tags: TagSpec[] = []
  const head = new Map<string, Point>()
  let cursor = 0

  model.events.forEach((event, at) => {
    const y = yOf(event.lane)
    const color = colorOf.get(event.lane) ?? 'var(--accent)'

    if (event.kind === 'tag') {
      const anchor = head.get(event.lane)
      tags.push({ at, x: anchor?.x ?? LEFT, y: y - 28, label: event.label ?? '' })
      return
    }

    const point: Point = { x: LEFT + gap * cursor, y }
    cursor += 1

    if (event.kind === 'branch') {
      const source = head.get(event.from ?? '')
      if (source) edges.push({ at, from: source, to: point, color })
      nodes.push({ at, kind: 'branch', x: point.x, y: point.y, color })
    } else if (event.kind === 'commit') {
      const previous = head.get(event.lane)
      if (previous) edges.push({ at, from: previous, to: point, color })
      nodes.push({ at, kind: 'commit', x: point.x, y: point.y, color })
    } else {
      const previous = head.get(event.lane)
      if (previous) edges.push({ at, from: previous, to: point, color })
      const source = head.get(event.from ?? '')
      if (source) edges.push({ at, from: source, to: point, color })
      nodes.push({ at, kind: 'merge', x: point.x, y: point.y, color })
    }

    head.set(event.lane, point)
  })

  return { width, height, laneY: new Map(model.lanes.map((item) => [item.name, yOf(item.name)])), nodes, edges, tags }
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
  return node
}

function curve(from: Point, to: Point): string {
  if (Math.abs(from.y - to.y) < 0.5) return `M ${from.x} ${from.y} L ${to.x} ${to.y}`
  const bend = (to.x - from.x) * 0.46
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`
}

function buildSvg(model: FlowModel, layout: Layout): SVGSVGElement {
  const svg = svgEl('svg', {
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    role: 'img',
    'aria-label': `${model.label} 分支演进示意`,
    class: 'lg-git-canvas',
  })

  for (const item of model.lanes) {
    const y = layout.laneY.get(item.name) ?? 0
    const group = svgEl('g', { class: 'lg-git-lane' })
    group.append(svgEl('circle', { cx: 14, cy: y, r: 4, style: `--lg-git-c:${item.color}`, class: 'lg-git-lane-dot' }))
    const text = svgEl('text', {
      x: LEFT - 30,
      y: y + 4,
      'text-anchor': 'end',
      class: 'lg-git-lane-label',
    })
    text.textContent = item.name
    group.append(text)
    svg.append(group)
  }

  for (const edge of layout.edges) {
    const path = svgEl('path', {
      d: curve(edge.from, edge.to),
      pathLength: 1,
      class: 'lg-git-edge',
      'data-at': edge.at,
      style: `--lg-git-c:${edge.color}`,
    })
    svg.append(path)
  }

  for (const item of layout.nodes) {
    const group = svgEl('g', {
      class: 'lg-git-node',
      'data-at': item.at,
      style: `--lg-git-c:${item.color}`,
    })
    group.append(svgEl('circle', { cx: item.x, cy: item.y, r: 11, class: 'lg-git-halo' }))
    if (item.kind === 'merge') {
      group.append(svgEl('circle', { cx: item.x, cy: item.y, r: 7.5, class: 'lg-git-ring' }))
      group.append(svgEl('circle', { cx: item.x, cy: item.y, r: 3.4, class: 'lg-git-core' }))
    } else {
      group.append(svgEl('circle', {
        cx: item.x,
        cy: item.y,
        r: item.kind === 'branch' ? 4.6 : 6.2,
        class: 'lg-git-core',
      }))
    }
    svg.append(group)
  }

  for (const tag of layout.tags) {
    const width = tag.label.length * 7.4 + 16
    const group = svgEl('g', { class: 'lg-git-tag', 'data-at': tag.at })
    group.append(svgEl('rect', {
      x: tag.x - width / 2,
      y: tag.y,
      width,
      height: 19,
      rx: 3,
      class: 'lg-git-tag-box',
    }))
    const text = svgEl('text', {
      x: tag.x,
      y: tag.y + 13.5,
      'text-anchor': 'middle',
      class: 'lg-git-tag-text',
    })
    text.textContent = tag.label
    group.append(text)
    svg.append(group)
  }

  return svg
}

export function mountGitFlows(root: HTMLElement, config: Record<string, unknown>): void {
  const initial = MODELS.find((model) => model.key === config.model) ?? MODELS[0]!
  let model = initial
  let layout = buildLayout(model)
  let index = -1
  let timer: number | undefined

  const stage = el('div', 'lg-sim-git-stage')
  const hint = el('p', 'lg-sim-git-hint', model.hint)
  const noteBox = note('')
  noteBox.setAttribute('aria-live', 'polite')
  const progress = el('span', 'lg-sim-progress')
  const actions = el('div', 'lg-sim-actions')
  const stepBtn = button('单步', true)
  const playBtn = button('播放')
  const resetBtn = button('重置')
  actions.append(stepBtn, playBtn, resetBtn)

  let svg = buildSvg(model, layout)
  stage.append(svg)

  const modelField = select({
    label: '模型',
    value: model.key,
    items: MODELS.map((item) => ({ value: item.key, label: item.label })),
    onChange: (value) => {
      model = MODELS.find((item) => item.key === value) ?? MODELS[0]!
      layout = buildLayout(model)
      svg = buildSvg(model, layout)
      stage.replaceChildren(svg)
      hint.textContent = model.hint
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

  function paint(): void {
    for (const item of Array.from(svg.querySelectorAll<SVGElement>('[data-at]'))) {
      const at = Number(item.getAttribute('data-at'))
      item.classList.toggle('is-on', at <= index)
      item.classList.toggle('is-current', at === index)
    }

    const total = model.events.length
    progress.textContent = index < 0 ? `0 / ${total}` : `${index + 1} / ${total}`
    noteBox.textContent =
      index < 0
        ? '点「播放」或「单步」，看分支从哪儿拉出来、在哪儿合回去。'
        : `第 ${index + 1} 步 · ${sentence(model.events[index]!)}`

    const done = index >= total - 1
    stepBtn.disabled = done
    playBtn.disabled = done
    if (done) stop()
  }

  function reset(): void {
    stop()
    index = -1
    paint()
  }

  function tick(): void {
    if (index >= model.events.length - 1) {
      paint()
      return
    }
    index += 1
    paint()
  }

  stepBtn.addEventListener('click', tick)
  resetBtn.addEventListener('click', reset)
  playBtn.addEventListener('click', () => {
    if (timer != null) {
      stop()
      return
    }
    if (index >= model.events.length - 1) reset()
    playBtn.textContent = '暂停'
    timer = window.setInterval(() => {
      tick()
      if (index >= model.events.length - 1) stop()
    }, 850)
  })

  const head = el('div', 'lg-sim-actions lg-sim-actions--split')
  head.append(progress, actions)

  root.replaceChildren(controls(modelField.root), stage, head, noteBox, hint)
  paint()
}
