// 盒模型模拟器：width / padding / border / margin 四个滑杆，实时算出内容区与占位尺寸。
//
// 数字按 CSS 的定义算：
//   content-box：元素宽 = width + 2 × padding + 2 × border；content = width
//   border-box：元素宽 = width；content = width − 2 × padding − 2 × border
// 下方画的是按真实比例缩放的盒子，标签里的数字与滑杆一致。

import { clamp, controls, el, note, range, readNumber, readouts, readString, select } from './dom'

const STAGE_WIDTH = 430

export function mountBoxModel(root: HTMLElement, config: Record<string, unknown>): void {
  let sizing = readString(config, 'sizing', 'content-box', ['content-box', 'border-box'] as const)
  let width = clamp(readNumber(config, 'width', 200), 80, 400)
  let padding = clamp(readNumber(config, 'padding', 16), 0, 40)
  let border = clamp(readNumber(config, 'border', 4), 0, 12)
  let margin = clamp(readNumber(config, 'margin', 16), 0, 40)

  const stage = el('div', 'lg-sim-box-stage')
  const marginBox = el('div', 'lg-sim-box-margin')
  const borderBox = el('div', 'lg-sim-box-border')
  const paddingBox = el('div', 'lg-sim-box-padding')
  const contentBox = el('div', 'lg-sim-box-content')
  paddingBox.append(contentBox)
  borderBox.append(paddingBox)
  marginBox.append(borderBox)
  stage.append(marginBox)

  const summary = el('div')
  const advice = el('div', 'lg-sim-advice')

  const sizingField = select({
    label: 'box-sizing',
    value: sizing,
    items: [
      { value: 'content-box', label: 'content-box（默认）' },
      { value: 'border-box', label: 'border-box' },
    ],
    onChange: (value) => {
      sizing = value
      render()
    },
  })

  const widthField = range({
    label: 'width',
    min: 80,
    max: 400,
    step: 10,
    value: width,
    format: (value) => `${value}px`,
    onInput: (value) => {
      width = value
      render()
    },
  })

  const paddingField = range({
    label: 'padding（单边）',
    min: 0,
    max: 40,
    step: 1,
    value: padding,
    format: (value) => `${value}px`,
    onInput: (value) => {
      padding = value
      render()
    },
  })

  const borderField = range({
    label: 'border（单边）',
    min: 0,
    max: 12,
    step: 1,
    value: border,
    format: (value) => `${value}px`,
    onInput: (value) => {
      border = value
      render()
    },
  })

  const marginField = range({
    label: 'margin（单边）',
    min: 0,
    max: 40,
    step: 1,
    value: margin,
    format: (value) => `${value}px`,
    onInput: (value) => {
      margin = value
      render()
    },
  })

  function render(): void {
    const contentWidth =
      sizing === 'border-box'
        ? Math.max(0, width - padding * 2 - border * 2)
        : width
    const elementWidth =
      sizing === 'border-box' ? width : width + padding * 2 + border * 2
    const occupied = elementWidth + margin * 2
    const scale = Math.min(1, STAGE_WIDTH / Math.max(occupied, 1))
    const px = (value: number) => `${value * scale}px`

    marginBox.style.padding = px(margin)
    borderBox.style.padding = px(border)
    paddingBox.style.padding = px(padding)
    contentBox.style.width = px(contentWidth)
    contentBox.textContent = `content ${Math.round(contentWidth)} × 48`
    borderBox.classList.toggle('is-empty', border === 0)

    summary.replaceChildren(
      readouts([
        { label: '内容宽', value: `${Math.round(contentWidth)}px` },
        { label: '元素宽', value: `${Math.round(elementWidth)}px` },
        { label: '含左右 margin', value: `${Math.round(occupied)}px` },
        { label: 'box-sizing', value: sizing },
      ]),
    )

    advice.replaceChildren()
    if (contentWidth <= 0) {
      const tip = note('内容宽已经被 padding + border 吃成 0：border-box 下 width 不够分。')
      tip.classList.add('lg-sim-note--warn')
      advice.append(tip)
    }
    advice.append(
      note(
        sizing === 'border-box'
          ? `border-box：width ${Math.round(width)} 已经包含 padding 与 border，内容区只剩 ${Math.round(contentWidth)}px。`
          : `content-box：width 只管内容区（${Math.round(width)}px），加上 padding 与 border 后元素实际 ${Math.round(elementWidth)}px。`,
      ),
    )
  }

  root.replaceChildren(
    controls(sizingField.root, widthField.root, paddingField.root, borderField.root, marginField.root),
    stage,
    summary,
    advice,
  )
  render()
}
