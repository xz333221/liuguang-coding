// 模拟器的 HTML 骨架。
//
// 首屏只给工具条和一句「正在加载」；控件与结果由 sim-client.ts 在浏览器里
// 用真实计算生成。骨架里带一份 JSON 初始参数，客户端按名字找到对应模块。
//
// 视觉沿用 Playground / 运行结果的规则：顶部工具条用 panel 背景 + 左侧一条
// accent 竖线分层，不做「圆角 + 单 border」的卡片。

import { SIM_META, type SimName } from './sim-meta'

const escapeText = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** JSON 里的 < 一律转义，避免配置里的 </script> 提前闭合标签 */
const embedJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

export function simHtml(name: SimName, config: Record<string, unknown>): string {
  const meta = SIM_META[name]
  return `<div class="lg-sim" data-sim="${escapeText(name)}">
<div class="lg-sim-head"><span class="lg-sim-head-tag">模拟器</span><span class="lg-sim-head-title">${escapeText(meta.title)}</span><span class="lg-sim-head-hint">${escapeText(meta.hint)}</span></div>
<div class="lg-sim-body" data-sim-body><p class="lg-sim-note">正在加载模拟器…</p></div>
<script type="application/json" data-sim-config>${embedJson(config)}</script>
</div>`
}
