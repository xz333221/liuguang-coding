// 「模拟终端」的 HTML 骨架。
//
// ```bash terminal
//   → 代码块里的内容是首屏的示例会话（$ 开头的行会按命令样式显示）
//   → 紧跟一个 ```commands 块，用简单的文本格式写可回放的命令：
//
//     $ uname -a
//     Linux web-01 5.15.0-91-generic ...
//     # note: 输出示例
//     $ tail -f /var/log/nginx/error.log
//     2026/12/09 10:12:01 [warn] ...
//     # truncated
//
// 顶部固定标注「模拟终端 · 输出为示例，真实环境以你自己的为准」，
// 交互由 terminal-client.ts 接管；未知命令只列出预置命令，不假装执行。

export interface TerminalCommand {
  cmd: string
  output: string[]
  note?: string
  /** 长命令 / 持续输出只回放一小段时打标，结束时注明截断 */
  truncated?: boolean
}

export interface TerminalOptions {
  /** 首屏示例会话的原文 */
  code: string
  commands: TerminalCommand[]
}

const escapeText = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const escapeAttr = (value: string) =>
  escapeText(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** JSON 里的 < 一律转义，避免源码里的 </script> 提前闭合标签 */
const embedJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

/**
 * 解析 ```commands 块。
 * `$ ` 开头是新命令，`# note:` 是这条命令的说明，`# truncated` 标明输出被截断，
 * 其余行原样算命令输出。
 */
export function parseCommandBlock(raw: string): TerminalCommand[] {
  const commands: TerminalCommand[] = []
  let current: TerminalCommand | null = null

  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (line.startsWith('$ ')) {
      current = { cmd: line.slice(2).trim(), output: [] }
      commands.push(current)
      continue
    }
    if (!current) continue
    if (line.startsWith('# note:')) {
      current.note = line.slice(7).trim()
      continue
    }
    if (line.trim() === '# truncated') {
      current.truncated = true
      continue
    }
    current.output.push(line)
  }

  for (const command of commands) {
    while (command.output.length > 0 && command.output.at(-1) === '') command.output.pop()
  }

  return commands.filter((command) => command.cmd.length > 0)
}

/** 生成一整块终端 HTML。命令数据同时写进 JSON，客户端只负责回放 */
export function terminalHtml(options: TerminalOptions): string {
  const { code, commands } = options
  const seed = code.replace(/\r\n?/g, '\n').trim()

  const seedHtml = seed
    ? `<div class="lg-terminal-seed" data-term-seed>${seed
        .split('\n')
        .map((line) =>
          line.startsWith('$ ')
            ? `<span class="lg-terminal-seed-cmd"><span class="lg-terminal-ps">$</span> ${escapeText(line.slice(2))}</span>`
            : escapeText(line),
        )
        .join('\n')}</div>`
    : ''

  const chips = commands
    .map(
      (command) =>
        `<button type="button" class="lg-terminal-chip" data-term-fill="${escapeAttr(command.cmd)}">${escapeText(command.cmd)}</button>`,
    )
    .join('')

  return `<div class="lg-terminal" data-term>
<div class="lg-terminal-bar"><span class="lg-window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="lg-terminal-tag">Terminal</span><span class="lg-terminal-warn" title="模拟终端 · 输出为示例，真实环境以你自己的为准">模拟终端 · 输出为示例，真实环境以你自己的为准</span><button type="button" class="lg-terminal-clear" data-term-clear>清屏</button></div>
<div class="lg-terminal-screen" data-term-screen>
${seedHtml}<div class="lg-terminal-log" data-term-log aria-live="polite"></div>
<div class="lg-terminal-prompt" data-term-prompt><span class="lg-terminal-ps" aria-hidden="true">$</span><input class="lg-terminal-input" data-term-input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="输入命令" placeholder="输入下方列出的命令，回车回放"></div>
</div>
<div class="lg-terminal-chips"><span class="lg-terminal-chip-label">可回放的命令（点击填入）</span>${chips}</div>
<script type="application/json" data-term-data>${embedJson(commands)}</script>
</div>`
}
