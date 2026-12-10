// 模拟器共用的小工具：建 DOM、读书值、滑杆 / 下拉 / 按钮。
//
// 7 个模拟器各自负责自己的计算与渲染，但表单控件的结构与可访问性统一在这里，
// 免得每个模块各写一套。

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

/** 只接受有限数字，否则用默认值 */
export function readNumber(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = config[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function readString(
  config: Record<string, unknown>,
  key: string,
  fallback: string,
  allowed?: readonly string[],
): string {
  const value = config[key]
  if (typeof value !== 'string') return fallback
  if (allowed && !allowed.includes(value)) return fallback
  return value
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export interface RangeOptions {
  label: string
  min: number
  max: number
  step?: number
  value: number
  format?: (value: number) => string
  onInput: (value: number) => void
}

export interface RangeControl {
  root: HTMLElement
  input: HTMLInputElement
  set(value: number): void
  disable(value: boolean): void
}

export function range(options: RangeOptions): RangeControl {
  const wrap = el('label', 'lg-sim-field')
  const head = el('span', 'lg-sim-field-head')
  head.append(el('span', 'lg-sim-field-label', options.label))
  const out = el('output', 'lg-sim-field-out')
  head.append(out)

  const input = el('input', 'lg-sim-range')
  input.type = 'range'
  input.min = String(options.min)
  input.max = String(options.max)
  input.step = String(options.step ?? 1)
  input.value = String(options.value)

  const format = options.format ?? ((value: number) => String(value))
  const paint = () => {
    out.textContent = format(Number(input.value))
  }

  input.addEventListener('input', () => {
    paint()
    options.onInput(Number(input.value))
  })

  wrap.append(head, input)
  paint()

  return {
    root: wrap,
    input,
    set(value: number) {
      input.value = String(value)
      paint()
    },
    disable(value: boolean) {
      input.disabled = value
    },
  }
}

export interface SelectOptions {
  label: string
  value: string
  items: readonly { value: string; label: string }[]
  onChange: (value: string) => void
}

export function select(options: SelectOptions): { root: HTMLElement; input: HTMLSelectElement } {
  const wrap = el('label', 'lg-sim-field')
  const head = el('span', 'lg-sim-field-head')
  head.append(el('span', 'lg-sim-field-label', options.label))

  const input = el('select', 'lg-sim-select')
  for (const item of options.items) {
    const option = el('option', '', item.label)
    option.value = item.value
    input.append(option)
  }
  input.value = options.value
  input.addEventListener('change', () => options.onChange(input.value))

  wrap.append(head, input)
  return { root: wrap, input }
}

export function button(label: string, primary = false): HTMLButtonElement {
  const node = el('button', `lg-sim-btn${primary ? ' lg-sim-btn--primary' : ''}`, label)
  node.type = 'button'
  return node
}

export function controls(...fields: HTMLElement[]): HTMLElement {
  const box = el('div', 'lg-sim-controls')
  box.append(...fields)
  return box
}

export function note(text = ''): HTMLElement {
  return el('p', 'lg-sim-note', text)
}

/** 带「标签：数值」的小读数条，模拟器结果区统一用它 */
export function readouts(items: readonly { label: string; value: string }[]): HTMLElement {
  const box = el('div', 'lg-sim-readouts')
  for (const item of items) {
    const cell = el('span', 'lg-sim-readout')
    cell.append(el('span', 'lg-sim-readout-label', item.label))
    cell.append(el('span', 'lg-sim-readout-value', item.value))
    box.append(cell)
  }
  return box
}

export function replaceChildren(node: HTMLElement, ...children: (Node | string)[]): void {
  node.replaceChildren(...children)
}
