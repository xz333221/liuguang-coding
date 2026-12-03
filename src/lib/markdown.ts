import { Marked } from 'marked'
import type { Tokens } from 'marked'
import { highlight } from './highlight'

// 不走内容集合的 markdown(面试题的展开讲解)在这里渲染。
// 代码块交给 Shiki,和正文、CodeTabs 共用同一套双主题。

// marked 18 的 Parser 是同步的:renderer 里返回 Promise 会被直接拼成 [object Promise]。
// walkTokens 是它唯一会 await 的扩展点,所以高亮在这里先算好挂到 token 上,renderer 只做取值。
type HighlightedCode = Tokens.Code & { html: string }

const md = new Marked({ gfm: true })

md.use({
  async walkTokens(token) {
    if (token.type !== 'code') return
    const code = token as HighlightedCode
    code.html = await highlight(code.text, code.lang || 'text')
  },
  renderer: {
    code: (token) => (token as HighlightedCode).html,
  },
})

export function renderMarkdown(source: string): Promise<string> {
  return md.parse(source, { async: true })
}