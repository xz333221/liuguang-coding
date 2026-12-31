// 「模拟终端」的客户端逻辑。
//
// 终端不执行任何命令：按 data-term-data 里的预置命令集回放输出。
// 未知命令只列出能回放的命令清单，避免读者误以为这是真环境。

import type { TerminalCommand } from './terminal-markup'

type LogKind = 'cmd' | 'out' | 'note' | 'muted' | 'err'

function bind(root: HTMLElement) {
  const dataNode = root.querySelector<HTMLScriptElement>('[data-term-data]')
  const screen = root.querySelector<HTMLElement>('[data-term-screen]')
  const seed = root.querySelector<HTMLElement>('[data-term-seed]')
  const logBox = root.querySelector<HTMLElement>('[data-term-log]')
  const prompt = root.querySelector<HTMLElement>('[data-term-prompt]')
  const input = root.querySelector<HTMLInputElement>('[data-term-input]')
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-term-clear]')

  if (!screen || !logBox || !prompt || !input) return

  let commands: TerminalCommand[] = []
  try {
    const parsed: unknown = JSON.parse(dataNode?.textContent ?? '[]')
    if (Array.isArray(parsed)) commands = parsed as TerminalCommand[]
  } catch {
    return
  }
  if (commands.length === 0) return

  const history: string[] = []
  let historyIndex = 0

  const scrollToEnd = () => {
    screen.scrollTop = screen.scrollHeight
  }

  const append = (kind: LogKind, text: string) => {
    const line = document.createElement('div')
    line.className = 'lg-terminal-line'
    line.dataset.kind = kind
    if (kind === 'cmd') {
      // 把 $ 提示符单独包一层,和示例会话的着色保持一致
      const ps = document.createElement('span')
      ps.className = 'lg-terminal-ps'
      ps.textContent = '$'
      line.append(ps, ` ${text.replace(/^\$\s+/, '')}`)
    } else {
      line.textContent = text
    }
    logBox.appendChild(line)
  }

  const printUnknown = (cmd: string) => {
    append('err', `未预置命令：${cmd}`)
    append('muted', '本终端只回放这些命令（点击下方命令可自动填入）：')
    for (const command of commands) append('muted', `  ${command.cmd}`)
  }

  // 归一化：去首尾空白、把连续空格并成一个，避免多敲一个空格就匹配不上
  const normalize = (value: string) => value.trim().replace(/^\$\s+/, '').replace(/\s+/g, ' ')

  const run = (raw: string) => {
    const cmd = raw.trim().replace(/^\$\s+/, '')
    if (!cmd) return

    append('cmd', `$ ${cmd}`)
    history.push(cmd)
    historyIndex = history.length

    const norm = normalize(cmd)
    const command =
      commands.find((item) => item.cmd === cmd) ??
      commands.find((item) => normalize(item.cmd) === norm)
    if (!command) {
      // 只敲了某条预置命令的开头（比如 nmcli）：列出能补全的几条，别让读者以为没收录
      const near = commands.filter((item) => normalize(item.cmd).startsWith(`${norm} `))
      if (near.length > 0) {
        append('muted', '本终端只回放示例输出，不执行真实命令。已预置这些相关命令，补全后回车：')
        for (const item of near) append('muted', `  ${item.cmd}`)
        scrollToEnd()
        return
      }
      printUnknown(cmd)
      scrollToEnd()
      return
    }

    for (const line of command.output) append('out', line)
    if (command.output.length === 0) append('muted', '（无输出）')
    if (command.note) append('note', `# ${command.note}`)
    if (command.truncated) append('muted', '…（输出已截断，仅回放前几行）')
    scrollToEnd()
  }

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      const value = input.value
      input.value = ''
      run(value)
      return
    }

    if (event.key === 'ArrowUp') {
      if (history.length === 0) return
      event.preventDefault()
      historyIndex = Math.max(0, historyIndex - 1)
      input.value = history[historyIndex] ?? ''
      input.setSelectionRange(input.value.length, input.value.length)
      return
    }

    if (event.key === 'ArrowDown') {
      if (history.length === 0) return
      event.preventDefault()
      historyIndex = Math.min(history.length, historyIndex + 1)
      input.value = history[historyIndex] ?? ''
      input.setSelectionRange(input.value.length, input.value.length)
    }
  })

  prompt.addEventListener('click', () => input.focus())

  for (const chip of Array.from(root.querySelectorAll<HTMLButtonElement>('[data-term-fill]'))) {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.termFill ?? ''
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
    })
  }

  clearBtn?.addEventListener('click', () => {
    seed?.remove()
    logBox.replaceChildren()
    input.value = ''
    input.focus()
  })
}

/** 幂等：组件渲染的块与 markdown 生成的块都走这里 */
export function setupTerminals(root: ParentNode = document) {
  for (const node of Array.from(
    root.querySelectorAll<HTMLElement>('[data-term]:not([data-term-ready])'),
  )) {
    node.dataset.termReady = 'true'
    bind(node)
  }
}
