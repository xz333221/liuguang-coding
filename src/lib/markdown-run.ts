// 构建期把「跑不了但看得到结果」的代码块改写成可交互区块。
//
// 两种标记，都走 mdast 阶段（围栏参数只在 mdast 的 meta 上，Shiki 跑完就丢了）：
//
//   ```java result + 紧随其后的 ```steps  → 代码 + 运行结果 + 逐步推演
//   ```bash terminal + 紧随其后的 ```commands → 模拟终端
//
// 数据块本身在访问到自己的 code 节点时删掉，只留上面的交互区块。
// 和 markdown-playground.ts 一样，最终替换成 raw HTML，由各自的 client 模块接管。

import { runResultHtml, type RunStep } from './run-markup'
import { parseCommandBlock, terminalHtml } from './terminal-markup'

interface CodeNode {
  readonly type: 'code'
  readonly lang?: string | null
  readonly meta?: string | null
  readonly value: string
}

interface ChildNode {
  readonly type: string
  readonly lang?: string | null
  readonly value?: string
}

interface MdastContext {
  replaceNode(node: Readonly<CodeNode>, next: { type: 'html'; value: string }): void
  removeNode(node: Readonly<CodeNode>): void
  parent(node: Readonly<CodeNode>): { readonly children: readonly ChildNode[] } | undefined
  indexOf(node: Readonly<CodeNode>): number | undefined
  readonly fileURL?: URL
}

interface StepsData {
  output?: unknown
  note?: unknown
  steps?: unknown
}

const flagsOf = (meta: string | null | undefined) =>
  (meta ?? '').split(/\s+/).filter(Boolean)

const nextSibling = (node: Readonly<CodeNode>, ctx: MdastContext) => {
  const parent = ctx.parent(node)
  const index = ctx.indexOf(node)
  if (!parent || index == null) return null
  return parent.children[index + 1] ?? null
}

const languageOf = (node: ChildNode | null) => (node?.lang ?? '').toLowerCase()

/** 数据块不合法时直接让 build 失败，别静默渲染一个空壳 */
function fail(ctx: MdastContext, message: string): never {
  const where = ctx.fileURL ? `（${ctx.fileURL.pathname}）` : ''
  throw new Error(`[markdown-run] ${message}${where}`)
}

function readSteps(
  sibling: ChildNode | null,
  ctx: MdastContext,
): { output: string; note?: string; steps: RunStep[] } {
  if (!sibling || sibling.type !== 'code' || languageOf(sibling) !== 'steps') {
    fail(ctx, '带 result 标记的代码块后面必须紧跟一个 ```steps 数据块')
  }

  let data: StepsData
  try {
    const parsed: unknown = JSON.parse(sibling.value ?? '')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      fail(ctx, 'steps 块必须是 JSON 对象，形如 { "output": "...", "steps": [...] }')
    }
    data = parsed as StepsData
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('[markdown-run]')) throw error
    fail(ctx, `steps 块的 JSON 解析失败：${error instanceof Error ? error.message : String(error)}`)
  }

  if (typeof data.output !== 'string') {
    fail(ctx, 'steps 块缺少字符串类型的 output（预期输出）')
  }
  if (data.note != null && typeof data.note !== 'string') {
    fail(ctx, 'steps 块的 note 必须是字符串')
  }
  if (data.steps != null && !Array.isArray(data.steps)) {
    fail(ctx, 'steps 块的 steps 必须是数组')
  }

  const steps = (data.steps ?? []) as RunStep[]
  for (const [index, step] of steps.entries()) {
    if (!step || typeof step !== 'object') fail(ctx, `steps 第 ${index + 1} 项不是对象`)
    if (step.vars != null && (typeof step.vars !== 'object' || Array.isArray(step.vars))) {
      fail(ctx, `steps 第 ${index + 1} 项的 vars 必须是对象`)
    }
    if (step.note != null && typeof step.note !== 'string') {
      fail(ctx, `steps 第 ${index + 1} 项的 note 必须是字符串`)
    }
  }

  return {
    output: data.output,
    note: typeof data.note === 'string' ? data.note : undefined,
    steps,
  }
}

export function runPlugin() {
  return {
    name: 'markdown-run',
    async code(node: Readonly<CodeNode>, ctx: MdastContext) {
      const lang = languageOf(node)

      // 只作为上一条代码块的附加数据，不直接出现在正文里
      if (lang === 'steps' || lang === 'commands') {
        ctx.removeNode(node)
        return
      }

      const flags = flagsOf(node.meta)
      const wantsResult = flags.includes('result')
      const wantsTerminal = flags.includes('terminal')
      if (!wantsResult && !wantsTerminal) return
      if (wantsResult && wantsTerminal) {
        fail(ctx, 'result 与 terminal 不能同时用在一个代码块上')
      }

      const sibling = nextSibling(node, ctx)

      if (wantsResult) {
        const { output, note, steps } = readSteps(sibling, ctx)
        const html = await runResultHtml({
          lang: node.lang ?? '',
          code: node.value,
          output,
          note,
          steps,
        })
        ctx.replaceNode(node, { type: 'html', value: html })
        return
      }

      if (!sibling || sibling.type !== 'code' || languageOf(sibling) !== 'commands') {
        fail(ctx, '带 terminal 标记的代码块后面必须紧跟一个 ```commands 数据块')
      }
      const commands = parseCommandBlock(sibling.value ?? '')
      if (commands.length === 0) {
        fail(ctx, 'commands 块里没有以 `$ ` 开头的命令')
      }

      ctx.replaceNode(node, {
        type: 'html',
        value: terminalHtml({ code: node.value, commands }),
      })
    },
  }
}
