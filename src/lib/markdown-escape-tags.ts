// 兜底：把正文里裸写的类型参数当文本处理。
//
// 起因(2026-12):`## 泛型与继承：List<String> 不是 List<Object> 的子类型` 这行标题
// 里的尖括号没有转义,markdown 的原始 HTML 会原样落到产物里。浏览器把 <Object>
// 解析成 HTML 的 <object>(标签名大小写不敏感),而 object 是解析器的 scope 边界 ——
// `</h2>` 因此找不到作用域内的 h2 被当成解析错误丢弃,标题一直不闭合,
// 后面所有段落、代码块、列表全被吞进 <h2>,继承了标题的 1.3rem / 1.85,
// 整篇正文看起来"字号偏大",而代码块因为字号是 rem 不受继承影响,反而正常。
//
// 内容层已经把这批类型参数改成反引号了(那才是本该有的写法),这个插件是第二道防线:
// 以后谁再写成 List<Foo>,也不会把 DOM 结构炸掉 —— 直接当行内代码渲染。
//
// 只处理"单个 token"形态的 raw 节点(<Xxx>),带属性、带闭合、多行的手写 HTML
// 一律不碰;祖先里是 svg / figure 的也放过(内联 SVG 里的 <defs>、<g> 是真标签)。

import type { Element, Nodes } from 'hast'

/** 单个 token、无属性、无闭合的标签,才可能是类型参数写漏了反引号 */
const SINGLE_TAG = /^<([A-Za-z][A-Za-z0-9]*)>$/

/**
 * 这些单 token 标签是作者真想用的内联 HTML,保留原样。
 * 刻意不含 object / head / body / script / title —— 它们当正文用时一定是写错了,
 * 而且正好都是解析器的 scope 边界,留着就是给 DOM 结构埋雷。
 */
const KEEP_TAGS = new Set([
  'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'del', 'em', 'figcaption',
  'figure', 'hr', 'i', 'img', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small',
  'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr',
])

/** 手写内联 SVG / 图示块里的一切都不动 */
const SVG_ANCESTORS = new Set(['svg', 'figure', 'math'])

interface RawVisitorContext {
  parent(node: Nodes): Nodes | undefined
  replaceNode(node: Nodes, next: Nodes | Nodes[]): void
}

function insideSvg(ctx: RawVisitorContext, node: Nodes): boolean {
  let current = ctx.parent(node)
  while (current) {
    if (current.type === 'element' && SVG_ANCESTORS.has(current.tagName)) return true
    current = ctx.parent(current)
  }
  return false
}

/** 类型参数本来就是个代码片段,转成行内代码比留成纯文本更贴近作者意图 */
function codeNode(value: string): Element {
  return {
    type: 'element',
    tagName: 'code',
    properties: {},
    children: [{ type: 'text', value }],
  }
}

export function escapeStrayTagsPlugin() {
  return {
    name: 'escape-stray-tags',
    raw(node: { type: 'raw'; value: string }, ctx: RawVisitorContext) {
      const hit = SINGLE_TAG.exec(node.value)
      if (!hit) return
      if (KEEP_TAGS.has(hit[1].toLowerCase())) return
      if (insideSvg(ctx, node)) return
      ctx.replaceNode(node, codeNode(node.value))
    },
  }
}
