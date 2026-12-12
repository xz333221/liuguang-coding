// 代码块行内运行(Playground)的客户端逻辑。
//
// 设计取舍:
// - 首屏零成本:模块本身不 import 任何运行时,JS 用 new Function、HTML 用沙箱
//   iframe、Python 的 Pyodide(约 10MB)只有点「运行」才去 CDN 拉。
// - 骨架由构建期(playground-markup.ts)直接输出,这里只做「接管」:
//   给 [data-pg] 挂事件、按 data-* 找子节点,和 CodeTabs 的写法保持一致。
// - 每个块独立状态,页面上可以有任意多个。
// - 编辑态才是 CodeMirror:动态 import,构建后是独立 chunk,首屏不发请求。

import type { EditorView } from '@codemirror/view'

type Mode = 'js' | 'html' | 'python'
type LogKind = 'log' | 'warn' | 'error' | 'muted'

const PYODIDE_VERSION = '0.27.7'
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`

interface Pyodide {
  runPythonAsync(code: string): Promise<unknown>
  setStdout(options: { batched?: (text: string) => void }): void
  setStderr(options: { batched?: (text: string) => void }): void
}

let pyodidePromise: Promise<Pyodide> | null = null

/** 主题切换后要重建 srcdoc 的块(iframe 里的底色是运行那一刻取的值) */
const themeWatchers = new Set<() => void>()

function watchTheme(rebuild: () => void) {
  themeWatchers.add(rebuild)
  if (themeWatchers.size !== 1) return

  new MutationObserver(() => {
    for (const item of themeWatchers) item()
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}

function loadPyodide(): Promise<Pyodide> {
  if (pyodidePromise) return pyodidePromise

  pyodidePromise = new Promise<Pyodide>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${PYODIDE_BASE}pyodide.js`
    script.async = true
    script.onload = () => {
      const loader = (window as unknown as { loadPyodide?: (opts: { indexURL: string }) => Promise<Pyodide> })
        .loadPyodide
      if (typeof loader !== 'function') {
        reject(new Error('Python 运行时没有就绪'))
        return
      }
      loader({ indexURL: PYODIDE_BASE }).then(resolve, reject)
    }
    script.onerror = () => reject(new Error('Python 运行时下载失败,检查网络后重试'))
    document.head.appendChild(script)
  })

  // 失败后允许下次重试
  pyodidePromise.catch(() => {
    pyodidePromise = null
  })

  return pyodidePromise
}

/** 编辑器主题:颜色全部走站点 CSS 变量,所以深浅主题切换不用重建 EditorView */
const editorThemeSpec = {
  '&': {
    backgroundColor: 'var(--canvas)',
    color: 'var(--ink)',
    fontSize: '0.81rem',
    minHeight: '8.5rem',
    maxHeight: '60vh',
  },
  '&.cm-focused': {
    outline: 'none',
    boxShadow: 'inset 3px 0 0 var(--accent)',
  },
  '.cm-scroller': {
    overflow: 'auto',
    fontFamily: 'var(--font-mono)',
    lineHeight: '1.7',
  },
  '.cm-content': {
    padding: '0.9rem 0',
    caretColor: 'var(--accent)',
  },
  '.cm-line': {
    padding: '0 1.15rem 0 0.55rem',
  },
  '.cm-gutters': {
    border: '0',
    backgroundColor: 'var(--canvas)',
    color: 'var(--muted)',
  },
  '.cm-activeLine': {
    backgroundColor: 'var(--accent-soft)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--accent-soft)',
    color: 'var(--ink)',
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--accent)',
  },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 24%, transparent)',
  },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--accent-soft)',
    outline: '1px solid var(--line-strong)',
  },
}

/**
 * 第一次点「编辑」时才拉 CodeMirror。返回的扩展对象在页面上复用,
 * 每个 playground 只是 new 一个 EditorView。
 */
async function loadEditorKit() {
  const [{ EditorView: CoreView, basicSetup }, view, commands, language, hl] = await Promise.all([
    import('codemirror'),
    import('@codemirror/view'),
    import('@codemirror/commands'),
    import('@codemirror/language'),
    import('@lezer/highlight'),
  ])

  const { tags } = hl
  const highlightStyle = language.HighlightStyle.define([
    { tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment], color: 'var(--code-comment)' },
    { tag: [tags.meta, tags.annotation], color: 'var(--code-comment)' },
    {
      tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.modifier, tags.self, tags.operator],
      color: 'var(--code-keyword)',
    },
    { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--code-string)' },
    { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--code-number)' },
    {
      tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.macroName],
      color: 'var(--code-function)',
    },
    {
      tag: [tags.typeName, tags.className, tags.namespace, tags.standard(tags.typeName)],
      color: 'var(--code-type)',
    },
    { tag: tags.tagName, color: 'var(--code-tag)' },
    { tag: tags.attributeName, color: 'var(--code-attr)' },
    { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: 'var(--code-property)' },
    {
      tag: [tags.variableName, tags.definition(tags.variableName), tags.local(tags.variableName)],
      color: 'var(--code-variable)',
    },
  ])

  return {
    EditorView: CoreView,
    basicSetup,
    keymap: view.keymap,
    indentWithTab: commands.indentWithTab,
    lineWrapping: CoreView.lineWrapping,
    updateListener: CoreView.updateListener,
    contentAttributes: CoreView.contentAttributes,
    theme: CoreView.theme(editorThemeSpec),
    highlight: language.syntaxHighlighting(highlightStyle),
  }
}

let editorKitPromise: ReturnType<typeof loadEditorKit> | null = null

const getEditorKit = () => (editorKitPromise ??= loadEditorKit())

/** html 模式按页签挂不同语言;其它模式只有一块 code */
async function loadLanguage(mode: Mode, part: string) {
  if (mode === 'python') return (await import('@codemirror/lang-python')).python()
  if (mode === 'js') return (await import('@codemirror/lang-javascript')).javascript()
  if (part === 'css') return (await import('@codemirror/lang-css')).css()
  if (part === 'js') return (await import('@codemirror/lang-javascript')).javascript()
  return (await import('@codemirror/lang-html')).html()
}

function format(value: unknown): string {
  if (typeof value === 'string') return value
  if (value instanceof Error) return value.stack ?? `${value.name}: ${value.message}`
  if (value instanceof Element) return `<${value.tagName.toLowerCase()}>`
  try {
    const text = JSON.stringify(value)
    return text === undefined ? String(value) : text
  } catch {
    return String(value)
  }
}

/** iframe 里跑的桥:把 console 与未捕获错误转成 postMessage 发给父页面 */
function bridgeScript(): string {
  const close = `</${'script'}>`
  return `<script>
(function () {
  function fmt(value) {
    if (typeof value === 'string') return value
    try { var t = JSON.stringify(value); return t === undefined ? String(value) : t }
    catch (e) { return String(value) }
  }
  ['log', 'info', 'debug', 'warn', 'error'].forEach(function (kind) {
    var original = console[kind]
    console[kind] = function () {
      var text = Array.prototype.map.call(arguments, fmt).join(' ')
      try { parent.postMessage({ lgPg: 1, kind: kind, text: text }, '*') } catch (e) {}
      if (original) original.apply(console, arguments)
    }
  })
  window.addEventListener('error', function (event) {
    try { parent.postMessage({ lgPg: 1, kind: 'error', text: event.message + ' @' + (event.lineno || 0) }, '*') } catch (e) {}
  })
  window.addEventListener('unhandledrejection', function (event) {
    try { parent.postMessage({ lgPg: 1, kind: 'error', text: '未处理的 Promise 拒绝: ' + fmt(event.reason) }, '*') } catch (e) {}
  })
  function reportHeight() {
    // 用 body 的高度而不是 documentElement.scrollHeight:后者永远不小于 iframe 视口,
    // 一旦长高就再也回不去,编辑改成短内容时预览会留一大片空白。
    var body = document.body
    var height = Math.max(body.scrollHeight, Math.ceil(body.getBoundingClientRect().height))
    try { parent.postMessage({ lgPg: 1, kind: 'height', text: String(height) }, '*') } catch (e) {}
  }
  window.addEventListener('load', reportHeight)
  setTimeout(reportHeight, 120)
  setTimeout(reportHeight, 400)
})()
${close}`
}

function themeVars() {
  const root = document.documentElement
  const style = getComputedStyle(root)
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
  return {
    theme: root.dataset.theme === 'light' ? 'light' : 'dark',
    canvas: read('--canvas', '#0b0a09'),
    ink: read('--ink', '#f5f2ee'),
    accent: read('--accent', '#e9a23b'),
    mono: read('--font-mono', 'monospace'),
  }
}

function buildDocument(sources: Record<string, string>): string {
  const vars = themeVars()
  const base = [
    `html{color-scheme:${vars.theme}}`,
    `body{margin:0;padding:18px;background:${vars.canvas};color:${vars.ink};font-family:system-ui,-apple-system,'PingFang SC',sans-serif;font-size:15px;line-height:1.7}`,
    '*{box-sizing:border-box}',
    `a{color:${vars.accent}}`,
    `code,pre{font-family:${vars.mono}}`,
  ].join('')

  const userScript = sources.js ? `<script>${sources.js}</script>` : ''
  const html = sources.html ?? ''

  // 整篇文档(带 doctype 或 html 标签)不能再塞进壳的 body,直接当 srcdoc 用,
  // 只往 head 里补主题样式与 console 桥,并把被拆到 CSS / JS 页签的内容接回去。
  if (/^\s*(<!doctype|<html[\s>])/i.test(html)) {
    const head = `<style>${base}</style>${sources.css ? `<style>${sources.css}</style>` : ''}${bridgeScript()}`
    const withHead = /<head[^>]*>/i.test(html)
      ? html.replace(/<head[^>]*>/i, (open) => open + head)
      : html.replace(/<html[^>]*>/i, (open) => `${open}<head>${head}</head>`)
    return /<\/body>/i.test(withHead)
      ? withHead.replace(/<\/body>/i, `${userScript}</body>`)
      : withHead + userScript
  }

  // 桥放进 head:HTML 页签里内联的 <script> 在解析 body 时就跑,晚一步挂 console
  // 钩子就抓不到它的输出;放 head 也不会插进 body,免得打乱用户 CSS 的 :first-child。
  return `<!doctype html><html lang="zh-CN" data-theme="${vars.theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${base}</style><style>${sources.css ?? ''}</style>${bridgeScript()}</head><body>${html}${userScript}</body></html>`
}

function bind(root: HTMLElement) {
  const mode = (root.dataset.mode ?? 'js') as Mode
  const view = root.querySelector<HTMLElement>('[data-pg-view]')
  const editor = root.querySelector<HTMLElement>('[data-pg-editor]')
  const output = root.querySelector<HTMLElement>('[data-pg-out]')
  const logBox = root.querySelector<HTMLElement>('[data-pg-log]')
  const frameBox = root.querySelector<HTMLElement>('[data-pg-frame]')
  const runBtn = root.querySelector<HTMLButtonElement>('[data-pg-run]')
  const editBtn = root.querySelector<HTMLButtonElement>('[data-pg-edit]')
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-pg-reset]')
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-pg-clear]')
  const sourceNode = root.querySelector<HTMLScriptElement>('[data-pg-source]')

  if (!view || !editor || !output || !logBox) return
  // 三种模式都有「运行」:html 在预览工具条里,js / python 在顶部
  if (!runBtn) return

  const panes = Array.from(root.querySelectorAll<HTMLTextAreaElement>('[data-pg-part]'))
  const original: Record<string, string> = (() => {
    try {
      return JSON.parse(sourceNode?.textContent ?? '{}') as Record<string, string>
    } catch {
      return {}
    }
  })()

  const values = () => {
    const next: Record<string, string> = {}
    for (const pane of panes) next[pane.dataset.pgPart ?? 'code'] = pane.value
    return next
  }

  const log = (kind: LogKind, text: string) => {
    output.hidden = false
    logBox.hidden = false
    const line = document.createElement('div')
    line.className = 'lg-pg-line'
    line.dataset.kind = kind
    line.textContent = text
    logBox.appendChild(line)
    logBox.scrollTop = logBox.scrollHeight
  }

  const clearLog = () => {
    logBox.replaceChildren()
    // html 的预览工具条不需要常驻空控制台,清空后收起来
    if (mode === 'html') logBox.hidden = true
  }

  // 编辑态:原 textarea 藏起来当数据源,位置交给 CodeMirror
  const cmViews = new Map<HTMLTextAreaElement, EditorView>()
  const cmHosts: HTMLElement[] = []
  let cmMounted = false
  let cmMounting = false

  // 编辑内容变化的出口:html 模式接上防抖重渲染,其它模式是空操作
  let sourceChanged: () => void = () => {}
  // html 模式的立即重渲染(重置后要马上回到原始代码的效果)
  let rerenderHtml: ((force?: boolean) => void) | null = null

  const activeView = () => {
    const pane = panes.find((item) => !item.hidden) ?? panes[0]
    return pane ? cmViews.get(pane) : undefined
  }

  const mountEditors = async () => {
    const kit = await getEditorKit()
    const langs = await Promise.all(
      panes.map((pane) => loadLanguage(mode, pane.dataset.pgPart ?? 'code')),
    )

    panes.forEach((pane, index) => {
      const part = pane.dataset.pgPart ?? 'code'
      const host = document.createElement('div')
      host.className = 'lg-pg-cm'
      host.dataset.pgCm = part
      host.hidden = pane.hidden
      pane.after(host)
      pane.classList.add('lg-pg-source')

      const cmView = new kit.EditorView({
        doc: pane.value,
        extensions: [
          // Tab 缩进放在 basicSetup 前面,优先级更高
          kit.keymap.of([kit.indentWithTab]),
          kit.basicSetup,
          kit.lineWrapping,
          langs[index],
          kit.highlight,
          kit.updateListener.of((update) => {
            if (!update.docChanged) return
            pane.value = update.state.doc.toString()
            sourceChanged()
          }),
          kit.contentAttributes.of({ 'aria-label': pane.getAttribute('aria-label') ?? '代码' }),
          kit.theme,
        ],
        parent: host,
      })

      cmViews.set(pane, cmView)
      cmHosts.push(host)
    })
  }

  const setEditing = (on: boolean) => {
    editBtn?.setAttribute('aria-pressed', String(on))
    if (editBtn) editBtn.textContent = on ? '完成' : '编辑'
    editor.hidden = !on
    view.hidden = on
    if (resetBtn) resetBtn.hidden = !on
  }

  editBtn?.addEventListener('click', () => {
    void toggleEditing()
  })

  async function toggleEditing() {
    if (cmMounting) return
    const next = editBtn?.getAttribute('aria-pressed') !== 'true'

    if (next && !cmMounted) {
      cmMounting = true
      if (editBtn) {
        editBtn.disabled = true
        editBtn.textContent = '载入…'
      }
      try {
        await mountEditors()
      } catch (error) {
        // 加载失败就退回原生 textarea,编辑功能不丢
        console.warn('[playground] CodeMirror 加载失败,使用原生编辑框', error)
      } finally {
        cmMounted = true
        cmMounting = false
        if (editBtn) editBtn.disabled = false
      }
    }

    setEditing(next)
    if (!next) return

    // 编辑器是在 hidden 容器里创建的,显示出来要重新量一次高度
    requestAnimationFrame(() => {
      const current = activeView()
      if (!current) return
      current.requestMeasure()
      current.focus()
    })
  }

  resetBtn?.addEventListener('click', () => {
    for (const pane of panes) {
      const key = pane.dataset.pgPart ?? 'code'
      const value = original[key] ?? ''
      pane.value = value
      const cmView = cmViews.get(pane)
      if (cmView && cmView.state.doc.toString() !== value) {
        cmView.dispatch({ changes: { from: 0, to: cmView.state.doc.length, insert: value } })
      }
    }
    // 原生 textarea 改值不会触发 input 事件,这里补一次;预览要跟着回原始代码
    rerenderHtml?.()
  })

  clearBtn?.addEventListener('click', clearLog)

  // html 模式的三栏页签
  for (const tab of Array.from(root.querySelectorAll<HTMLElement>('[data-pg-tab]'))) {
    tab.addEventListener('click', () => {
      const key = tab.dataset.pgTab
      for (const item of Array.from(root.querySelectorAll<HTMLElement>('[data-pg-tab]'))) {
        item.dataset.active = String(item.dataset.pgTab === key)
        item.setAttribute('aria-selected', String(item.dataset.pgTab === key))
      }
      for (const pane of panes) pane.hidden = pane.dataset.pgPart !== key
      for (const host of cmHosts) host.hidden = host.dataset.pgCm !== key
      const pane = panes.find((item) => item.dataset.pgPart === key)
      const cmView = pane ? cmViews.get(pane) : undefined
      // 从 display:none 里出来要重新测量,否则行高与滚动区是旧的
      if (cmView) requestAnimationFrame(() => cmView.requestMeasure())
    })
  }

  // Tab 键插入缩进,不要跳焦点
  for (const pane of panes) {
    pane.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey) return
      event.preventDefault()
      const indent = mode === 'python' ? '    ' : '  '
      const start = pane.selectionStart
      const end = pane.selectionEnd
      pane.value = `${pane.value.slice(0, start)}${indent}${pane.value.slice(end)}`
      pane.selectionStart = pane.selectionEnd = start + indent.length
    })
  }

  // html 模式:iframe 的 console/错误转发
  let iframe: HTMLIFrameElement | null = null
  let lastSources: Record<string, string> | null = null
  const onMessage = (event: MessageEvent) => {
    if (!iframe || event.source !== iframe.contentWindow) return
    const data = event.data as { lgPg?: number; kind?: string; text?: string } | null
    if (!data || data.lgPg !== 1) return
    if (data.kind === 'height') {
      const height = Number(data.text)
      if (Number.isFinite(height)) {
        // 上限 480:整页骨架这类偏高的示例也能一次看全,再高就让 iframe 自己滚
        iframe.style.height = `${Math.min(480, Math.max(120, height + 2))}px`
      }
      return
    }
    const kind: LogKind = data.kind === 'error' ? 'error' : data.kind === 'warn' ? 'warn' : 'log'
    if (data.text) log(kind, data.text)
  }
  window.addEventListener('message', onMessage)

  /** 建 iframe 只做一次;之后改 srcdoc 就等于「重新运行」 */
  const ensureFrame = () => {
    if (!frameBox) return null
    if (iframe) return iframe
    iframe = document.createElement('iframe')
    iframe.className = 'lg-pg-iframe'
    iframe.setAttribute('sandbox', 'allow-scripts')
    iframe.setAttribute('title', '运行结果')
    iframe.style.height = '160px'
    frameBox.appendChild(iframe)
    frameBox.hidden = false
    return iframe
  }

  const renderHtml = (sources: Record<string, string>) => {
    const frame = ensureFrame()
    if (!frame) return
    lastSources = sources
    frame.srcdoc = buildDocument(sources)
  }

  // html:预览是默认行为。滚到可见处才建 iframe,一页多个也不会同时渲染;
  // 编辑内容一变就防抖重建 srcdoc,不用点任何按钮。
  if (mode === 'html') {
    output.hidden = false
    if (frameBox) frameBox.hidden = false

    let lastKey: string | null = null
    let rendered = false

    /** 内容与上次渲染一致就不重建;iframe 复用同一个,只换 srcdoc */
    const render = (force = false) => {
      const sources = values()
      const key = JSON.stringify(sources)
      if (!force && key === lastKey) return
      lastKey = key
      rendered = true
      clearLog()
      renderHtml(sources)
    }
    rerenderHtml = render

    // 主题切换时用同一份代码重建,预览里的底色/文字色跟着变
    watchTheme(() => {
      if (!rendered || !lastSources) return
      clearLog()
      renderHtml(lastSources)
    })

    // 实时预览:输入停顿 300ms 才重建,不要每键都来一次;
    // 输入法组合期间先不渲染,compositionend 后再补,避免半截代码闪一下。
    let composing = false
    let timer: number | undefined
    const schedule = () => {
      if (composing) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = undefined
        if (composing) return
        render()
      }, 300)
    }
    sourceChanged = schedule

    editor.addEventListener('compositionstart', () => {
      composing = true
    })
    editor.addEventListener('compositionend', () => {
      composing = false
      schedule()
    })
    // CodeMirror 的改动走 updateListener;退化成原生 textarea 时靠 input 事件
    for (const pane of panes) pane.addEventListener('input', schedule)

    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer.disconnect()
          if (!rendered) render()
        },
        { rootMargin: '200px 0px' },
      )
      observer.observe(root)
    } else {
      render()
    }
  }

  const runJs = (code: string) => {
    const scoped = {
      log: (...args: unknown[]) => log('log', args.map(format).join(' ')),
      info: (...args: unknown[]) => log('log', args.map(format).join(' ')),
      debug: (...args: unknown[]) => log('log', args.map(format).join(' ')),
      warn: (...args: unknown[]) => log('warn', args.map(format).join(' ')),
      error: (...args: unknown[]) => log('error', args.map(format).join(' ')),
      table: (...args: unknown[]) => log('log', args.map(format).join(' ')),
    }

    try {
      // 局部 console:同步与异步回调里都指向这块面板,不污染页面全局
      const fn = new Function('console', code) as (console: typeof scoped) => unknown
      const result = fn(scoped)
      if (result !== undefined) log('log', format(result))
    } catch (error) {
      log('error', format(error))
    }
  }

  const runPython = async (code: string) => {
    if (!runBtn) return
    const firstLoad = !pyodidePromise
    if (firstLoad) log('muted', '正在下载 Python 运行时(约 10 MB),之后会被浏览器缓存…')

    runBtn.disabled = true
    runBtn.textContent = firstLoad ? '加载中…' : '运行中…'
    try {
      const py = await loadPyodide()
      if (firstLoad) log('muted', 'Python 运行时已就绪。')
      py.setStdout({ batched: (text) => log('log', text.replace(/\n$/, '')) })
      py.setStderr({ batched: (text) => log('error', text.replace(/\n$/, '')) })
      const result = await py.runPythonAsync(code)
      if (result !== undefined && result !== null) log('log', format(result))
    } catch (error) {
      log('error', format(error))
    } finally {
      runBtn.disabled = false
      runBtn.textContent = '运行'
    }
  }

  // html 的「运行」在预览工具条里:立刻用当前代码重跑一次,console 也换成这一轮的
  runBtn.addEventListener('click', () => {
    if (mode === 'html') {
      rerenderHtml?.(true)
      return
    }
    clearLog()
    output.hidden = false
    const sources = values()
    if (mode === 'python') {
      void runPython(sources.code ?? '')
      return
    }
    runJs(sources.code ?? '')
  })
}

/** 幂等:页面上可以有来自 markdown 的骨架,也可以有组件渲染的骨架 */
export function setupPlaygrounds(root: ParentNode = document) {
  for (const node of Array.from(root.querySelectorAll<HTMLElement>('[data-pg]:not([data-pg-ready])'))) {
    node.dataset.pgReady = 'true'
    bind(node)
  }
}
