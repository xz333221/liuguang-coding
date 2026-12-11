// 构建期把 ```sim <name> 代码块改写成模拟器骨架。
//
// 语法：
//   ```sim sampling
//   { "temperature": 1, "topK": 6, "topP": 0.9 }
//   ```
//
// 代码块里的 JSON 是初始参数（可以省略）。和 Playground / run 一样走 mdast 阶段：
// 围栏信息串里的 name 只在 mdast 的 meta 上，Shiki 跑完就没了。
//
// 认不出的 name 不报错，退回普通代码块，但要在 stderr 提示 —— 写作时写错名字
// 不该让整站构建失败，也不能悄悄渲染一个空壳。
// 认得出的 name 换成 raw HTML 骨架，交互由 sim-client.ts 接管。

import { isSimName } from './sim-meta'
import { simHtml } from './sim-markup'

interface CodeNode {
  readonly type: 'code'
  readonly lang?: string | null
  readonly meta?: string | null
  readonly value: string
}

interface MdastContext {
  replaceNode(node: Readonly<CodeNode>, next: { type: 'html'; value: string }): void
  readonly fileURL?: URL
}

const where = (ctx: MdastContext) => (ctx.fileURL ? `（${ctx.fileURL.pathname}）` : '')

export function simPlugin(warn: (message: string) => void = console.warn) {
  return {
    name: 'markdown-sim',
    code(node: Readonly<CodeNode>, ctx: MdastContext) {
      if ((node.lang ?? '').toLowerCase() !== 'sim') return

      const name = (node.meta ?? '').trim().split(/\s+/).filter(Boolean)[0] ?? ''
      if (!name || !isSimName(name)) {
        warn(
          `[markdown-sim] 未知模拟器「${name || '(空)'}」${where(ctx)}，按普通代码块渲染。可用：sampling / context-window / event-loop / thread-pool / gc / box-model / flex / git-flows`,
        )
        return
      }

      const raw = node.value.trim()
      let config: Record<string, unknown> = {}
      if (raw) {
        try {
          const parsed: unknown = JSON.parse(raw)
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('配置必须是一个 JSON 对象')
          }
          config = parsed as Record<string, unknown>
        } catch (error) {
          throw new Error(
            `[markdown-sim] ${name} 的配置不是合法 JSON${where(ctx)}：${error instanceof Error ? error.message : String(error)}`,
          )
        }
      }

      ctx.replaceNode(node, { type: 'html', value: simHtml(name, config) })
    },
  }
}
