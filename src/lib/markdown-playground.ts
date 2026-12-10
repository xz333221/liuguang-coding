// 构建期把带 run 标记的代码块改写成 Playground 骨架。
//
// ```js run / ```html run / ```python run
//   → mdast 的 code 节点里 lang 是 js,run 落在 meta 上。
//
// 为什么用 mdast 而不是 hast 阶段:正文的 Shiki 高亮是 Astro 自己的 hast 插件,
// 而且排在我们前面 —— 它会用 codeToHtml 重建 pre,把带 lang/meta 的原始 code
// 节点整个换掉,等到 hast 阶段已经看不到 run 这个标记了。mdast 阶段拿得到
// node.lang / node.meta,所以在这里判断,自己调站内同一套双主题高亮生成骨架,
// 再替换成 raw HTML。
//
// 骨架结构与 playground-markup.ts 共用,客户端由 playground-client.ts 统一接管
// (和 CodeTabs 的 data-* + 全局 script 是同一个套路)。

import { playgroundHtml, playgroundMode } from './playground-markup'

/** mdast code 节点里我们关心的字段 */
interface CodeNode {
  readonly type: 'code'
  readonly lang?: string | null
  readonly meta?: string | null
  readonly value: string
}

/** satteri 的 mdast 访问器上下文,只声明用到的部分 */
interface MdastContext {
  replaceNode(node: Readonly<CodeNode>, next: { type: 'html'; value: string }): void
}

/** 语言不认识(比如 cpp run)就原样保留,不要生成跑不起来的块 */
const hasRunFlag = (meta: string | null | undefined) =>
  (meta ?? '').split(/\s+/).filter(Boolean).includes('run')

export function playgroundPlugin() {
  return {
    name: 'markdown-playground',
    async code(node: Readonly<CodeNode>, ctx: MdastContext) {
      if (!hasRunFlag(node.meta)) return
      const lang = node.lang ?? ''
      const mode = playgroundMode(lang)
      if (!mode) return

      const html = await playgroundHtml({ mode, lang, code: node.value })
      ctx.replaceNode(node, { type: 'html', value: html })
    },
  }
}
