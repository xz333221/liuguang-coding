// 「运行结果 + 逐步推演」的 HTML 骨架。
//
// ```java result / ```sql result / ```bash result
//   → 代码块后面紧跟一个 ```steps 块，内容是 JSON：
//     {
//       "output": "第一行\n第二行",
//       "note": "可选，覆盖顶部那行说明",
//       "steps": [{ "line": 3, "vars": { "n": 100 }, "note": "…" }]
//     }
//
// 代码块本身保留站内 Shiki 双主题高亮；结果区只输出静态文本，交互由
// run-client.ts 在点击「下一步」时接管（和 Playground 的 data-* 套路一致）。
// 高亮源码行不依赖 Shiki 给行加 attribute：客户端用 .line 元素的
// getBoundingClientRect 定位，再在 pre 里放一块绝对定位的底色。

import { highlight } from './highlight'

export type RunValue =
  | string
  | number
  | boolean
  | null
  | RunValue[]
  | { [key: string]: RunValue }

export interface RunStep {
  /** 源码行号，从 1 开始；不传就只换变量快照 */
  line?: number
  vars?: Record<string, RunValue>
  note?: string
}

export interface RunResultOptions {
  /** 原文里的语言标记，只影响高亮与默认说明 */
  lang: string
  code: string
  /** 预期输出，按原文换行 */
  output: string
  /** 覆盖顶部那行说明 */
  note?: string
  steps?: RunStep[]
}

const NOTE_BY_LANG: Record<string, string> = {
  java: '示例输出来自 JDK 21（java Main.java 直接运行）',
  sql: '示例输出来自 MySQL 8.0（InnoDB，结果随数据量变化）',
  bash: '示例输出来自 Linux + Bash 5.2（命令与路径为示例）',
  shell: '示例输出来自 Linux + Bash 5.2（命令与路径为示例）',
  sh: '示例输出来自 Linux + Bash 5.2（命令与路径为示例）',
  console: '示例输出来自 Linux 终端（命令与路径为示例）',
}

const escapeText = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** JSON 里的 < 一律转义，避免源码里的 </script> 提前闭合标签 */
const embedJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

const noteOf = (lang: string, note?: string) =>
  note ?? NOTE_BY_LANG[lang.toLowerCase()] ?? `示例输出来自 ${lang || '对应环境'}`

/**
 * 生成「高亮代码 + 运行结果」整块 HTML。
 * 代码与结果放在同一个 [data-run] 容器里，客户端才能按行高亮上面那份代码。
 */
export async function runResultHtml(options: RunResultOptions): Promise<string> {
  const { lang, code, output, steps = [] } = options
  const trimmed = code.trim()
  const lineCount = trimmed.split('\n').length

  for (const [index, step] of steps.entries()) {
    if (step.line == null) continue
    if (!Number.isInteger(step.line) || step.line < 1 || step.line > lineCount) {
      throw new Error(
        `steps 第 ${index + 1} 步的 line=${step.line} 超出代码行数 1..${lineCount}（语言 ${lang}）`,
      )
    }
  }

  const highlighted = await highlight(trimmed, lang)
  const hint = noteOf(lang, options.note)
  const stepsHtml = steps.length
    ? `<div class="lg-run-steps" data-run-steps>
<div class="lg-run-steps-bar"><span class="lg-run-progress" data-run-progress aria-live="polite">共 ${steps.length} 步</span><span class="lg-run-step-btns"><button type="button" class="lg-run-btn" data-run-prev disabled>上一步</button><button type="button" class="lg-run-btn lg-run-btn--next" data-run-next>下一步</button><button type="button" class="lg-run-btn" data-run-reset hidden>重来</button></span></div>
<div class="lg-run-step"><p class="lg-run-note" data-run-note>点「下一步」逐步看源码行与变量快照。</p><div class="lg-run-vars" data-run-vars></div></div>
</div>`
    : ''

  return `<div class="lg-run" data-run data-lang="${escapeText(lang)}">
<div class="lg-run-code" data-run-code>${highlighted}</div>
<div class="lg-run-panel">
<div class="lg-run-bar"><span class="lg-run-tag">运行结果</span><span class="lg-run-hint">${escapeText(hint)}</span></div>
<div class="lg-run-body"><details class="lg-run-out-wrap" open><summary>预期输出</summary><pre class="lg-run-out" data-run-out>${escapeText(output)}</pre></details></div>
${stepsHtml}
</div>
${steps.length ? `<script type="application/json" data-run-data>${embedJson(steps)}</script>` : ''}
</div>`
}
