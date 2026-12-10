// Flex 模拟器：改 direction / justify-content / align-items / flex-grow，实时看一块真实布局。
//
// 项目尺寸不是抄来的数字：布局交给浏览器，测完 getBoundingClientRect 再把
// 主轴上的实际尺寸显示出来。所以 justify 与 flex-grow 抢空间的关系也一并真实。

import { clamp, controls, el, note, range, readNumber, readouts, select } from './dom'

const DIRECTION = ['row', 'row-reverse', 'column', 'column-reverse'] as const
const JUSTIFY = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] as const
const ALIGN = ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'] as const

export function mountFlex(root: HTMLElement, config: Record<string, unknown>): void {
  const directionValue = config.direction
  let direction: string =
    typeof directionValue === 'string' && (DIRECTION as readonly string[]).includes(directionValue)
      ? directionValue
      : 'row'
  const justifyValue = config.justify
  let justify: string =
    typeof justifyValue === 'string' && (JUSTIFY as readonly string[]).includes(justifyValue)
      ? justifyValue
      : 'flex-start'
  const alignValue = config.align
  let align: string =
    typeof alignValue === 'string' && (ALIGN as readonly string[]).includes(alignValue)
      ? alignValue
      : 'stretch'

  const grows = [0, 0, 0].map((_, index) => {
    const key = `grow${index + 1}`
    return clamp(Math.round(readNumber(config, key, index === 1 ? 2 : index === 0 ? 1 : 0)), 0, 4)
  })

  const stage = el('div', 'lg-sim-flex-stage')
  const items = ['A', 'B', 'C'].map((label, index) => {
    const item = el('div', 'lg-sim-flex-item')
    item.append(el('span', 'lg-sim-flex-name', label))
    const grow = el('span', 'lg-sim-flex-grow', `grow ${grows[index] ?? 0}`)
    item.append(grow)
    stage.append(item)
    return { item, grow }
  })

  const summary = el('div')
  const sizes = el('p', 'lg-sim-code')
  const advice = el('div', 'lg-sim-advice')

  const directionField = select({
    label: 'flex-direction',
    value: direction,
    items: DIRECTION.map((value) => ({ value, label: value })),
    onChange: (value) => {
      direction = value
      render()
    },
  })

  const justifyField = select({
    label: 'justify-content',
    value: justify,
    items: JUSTIFY.map((value) => ({ value, label: value })),
    onChange: (value) => {
      justify = value
      render()
    },
  })

  const alignField = select({
    label: 'align-items',
    value: align,
    items: ALIGN.map((value) => ({ value, label: value })),
    onChange: (value) => {
      align = value
      render()
    },
  })

  const growFields = items.map((entry, index) =>
    range({
      label: `项目 ${String.fromCharCode(65 + index)} flex-grow`,
      min: 0,
      max: 4,
      step: 1,
      value: grows[index] ?? 0,
      format: (value) => String(value),
      onInput: (value) => {
        grows[index] = Math.round(value)
        entry.grow.textContent = `grow ${grows[index]}`
        render()
      },
    }),
  )

  function measure(): void {
    // 直接量:样式刚写完,getBoundingClientRect 会强制同步布局;用 rAF 反而在
    // 无头浏览器里会被节流,读数停在上一帧。
    const vertical = direction.startsWith('column')
    const values = items.map(({ item }) => {
      const rect = item.getBoundingClientRect()
      return Math.round(vertical ? rect.height : rect.width)
    })
    sizes.textContent = `主轴尺寸: ${values.join(' / ')} px　（${vertical ? 'height' : 'width'}）`
  }

  function render(): void {
    stage.style.flexDirection = direction
    stage.style.justifyContent = justify
    stage.style.alignItems = align
    items.forEach(({ item, grow }, index) => {
      item.style.flex = `${grows[index] ?? 0} 1 48px`
      grow.textContent = `grow ${grows[index] ?? 0}`
    })

    summary.replaceChildren(
      readouts([
        { label: '主轴', value: direction.startsWith('column') ? '纵向' : '横向' },
        { label: '剩余空间', value: grows.some((value) => value > 0) ? '被 grow 分走' : '留给 justify' },
        { label: '交叉轴', value: align === 'stretch' ? '拉伸填满' : align },
      ]),
    )

    advice.replaceChildren()
    if (grows.some((value) => value > 0)) {
      advice.append(
        note('有项目 flex-grow > 0：剩余空间被按比例分掉，justify-content 能挪动的空间变小了。'),
      )
    } else {
      advice.append(note('所有项目 flex-grow 为 0：剩余空间留着，justify-content 的差异最明显。'))
    }
    if (direction.startsWith('column')) {
      advice.append(note('column 把主轴转成纵向：justify-content 管上下，align-items 管左右。'))
    }
    measure()
  }

  root.replaceChildren(
    controls(directionField.root, justifyField.root, alignField.root, ...growFields.map((field) => field.root)),
    stage,
    sizes,
    summary,
    advice,
  )
  render()
}
