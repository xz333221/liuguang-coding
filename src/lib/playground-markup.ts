// Playground 的 HTML 骨架。
//
// 为什么单独抽出来:同一段骨架有两个产出方 —— 组件 Playground.astro 直接渲染,
// markdown 插件(markdown-playground.ts)在构建期把 ```js run 之类的代码块改写
// 成同样的标记。两边共用这一份,避免结构与 data-* 约定漂移。
//
// 首屏只输出高亮后的静态代码 + 一份 JSON 源码,不加载任何运行时;
// 交互全部由 playground-client.ts 接管:html 滚到可见处就自动渲染,js / python 点「运行」才执行。

import { highlight } from './highlight'

export type PlaygroundMode = 'js' | 'html' | 'python'

export interface PlaygroundOptions {
  mode: PlaygroundMode
  /** 原文里的语言标记,只影响高亮 */
  lang: string
  code: string
  /** html 模式可以按页签拆成三份;不传就自动从 <style> / <script> 拆 */
  parts?: { html?: string; css?: string; js?: string }
}

/** 各页签里的源码,序列化进 data-pg-source,重置时用 */
type Sources = Record<string, string>

const LABELS: Record<PlaygroundMode, string> = {
  js: 'JavaScript',
  html: 'HTML',
  python: 'Python',
}

/** html 的预览是默认行为,不需要任何说明文案,所以没有条目 */
const HINTS: Partial<Record<PlaygroundMode, string>> = {
  js: '单文件 JS · console 输出在下方',
  python: 'Python（Pyodide）· 首次运行才下载运行时',
}

/** 代码块语言 → 运行模式。认不出来就返回 null,保持普通代码块 */
export function playgroundMode(lang: string): PlaygroundMode | null {
  switch (lang.toLowerCase()) {
    case 'js':
    case 'javascript':
      return 'js'
    case 'html':
    case 'htm':
      return 'html'
    case 'python':
    case 'py':
      return 'python'
    default:
      return null
  }
}

/** html 代码块里顶格的 <style> / <script> 拆到对应页签,剩下的当 HTML */
export function splitHtmlSource(code: string): { html: string; css: string; js: string } {
  const styleRe = /^[ \t]*<style[^>]*>[ \t]*\r?\n([\s\S]*?)^[ \t]*<\/style>[ \t]*$/gim
  const scriptRe = /^[ \t]*<script[^>]*>[ \t]*\r?\n([\s\S]*?)^[ \t]*<\/script>[ \t]*$/gim

  const css: string[] = []
  const js: string[] = []

  const html = code
    .replace(styleRe, (_match, body: string) => {
      css.push(body.trim())
      return ''
    })
    .replace(scriptRe, (_match, body: string) => {
      js.push(body.trim())
      return ''
    })

  return { html: html.trim(), css: css.join('\n\n'), js: js.join('\n\n') }
}

const escapeText = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** JSON 里的 < 一律转义,避免源码里的 </script> 提前闭合标签 */
const embedJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

function sourcesOf(mode: PlaygroundMode, code: string, parts?: PlaygroundOptions['parts']): Sources {
  if (mode !== 'html') return { code }
  const split = splitHtmlSource(code)
  return {
    html: parts?.html ?? split.html,
    css: parts?.css ?? split.css,
    js: parts?.js ?? split.js,
  }
}

function editorHtml(mode: PlaygroundMode, sources: Sources): string {
  if (mode !== 'html') {
    return `<textarea class="lg-pg-code" data-pg-part="code" spellcheck="false" aria-label="${LABELS[mode]} 代码" rows="8">${escapeText(sources.code ?? '')}</textarea>`
  }

  const tabs: Array<[string, string]> = [
    ['html', 'HTML'],
    ['css', 'CSS'],
    ['js', 'JS'],
  ]

  const tabBar = tabs
    .map(
      ([key, label], index) =>
        `<button type="button" class="lg-pg-tab" role="tab" data-pg-tab="${key}" data-active="${index === 0}" aria-selected="${index === 0}">${label}</button>`,
    )
    .join('')

  const panes = tabs
    .map(
      ([key, label], index) =>
        `<textarea class="lg-pg-code" data-pg-part="${key}" spellcheck="false" aria-label="${label} 代码" rows="8"${index === 0 ? '' : ' hidden'}>${escapeText(sources[key] ?? '')}</textarea>`,
    )
    .join('')

  return `<div class="lg-pg-tabs" role="tablist" aria-label="代码分栏">${tabBar}</div><div class="lg-pg-panes">${panes}</div>`
}

/**
 * 输出区。
 * - html：预览先行,滚到可见处由客户端自动生成 iframe,编辑内容变化会自动重建;
 *   工具条留「运行」,想立刻用当前代码重跑一次并看这一轮 console 就点它;
 * - js / python：点「运行」才有输出,所以先藏起来。
 */
function outHtml(mode: PlaygroundMode): string {
  if (mode === 'html') {
    return `<div class="lg-pg-out lg-pg-out--browser" data-pg-out><div class="lg-pg-out-bar"><span class="lg-window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="lg-pg-browser-address"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg><span>预览 · 实时更新</span></span><button type="button" class="lg-pg-out-run" data-pg-run><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z"/></svg>运行</button></div><div class="lg-pg-frame" data-pg-frame></div><div class="lg-pg-log" data-pg-log aria-live="polite" hidden></div></div>`
  }
  return `<div class="lg-pg-out lg-pg-out--console" data-pg-out hidden><div class="lg-pg-out-bar"><span class="lg-window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="lg-pg-out-title">Console</span><span class="lg-pg-gap"></span><button type="button" class="lg-pg-clear" data-pg-clear>清空</button></div><div class="lg-pg-frame" data-pg-frame hidden></div><div class="lg-pg-log" data-pg-log aria-live="polite"></div></div>`
}

/** html 的预览已经跟随编辑实时更新,顶部只留「重置 / 编辑」,不再放第二个「运行」 */
function actionsHtml(mode: PlaygroundMode): string {
  const run =
    mode === 'html'
      ? ''
      : '<button type="button" class="lg-pg-btn lg-pg-btn--run" data-pg-run>运行</button>'
  return `<span class="lg-pg-actions"><button type="button" class="lg-pg-btn" data-pg-reset hidden>重置</button><button type="button" class="lg-pg-btn" data-pg-edit aria-pressed="false">编辑</button>${run}</span>`
}

/**
 * 生成一整块 Playground 骨架。
 * 高亮用站内统一的双主题 Shiki 配置,所以深浅主题切换时不用重渲染。
 */
export async function playgroundHtml(options: PlaygroundOptions): Promise<string> {
  const { mode, lang, code } = options
  const sources = sourcesOf(mode, code, options.parts)
  const highlighted = await highlight(code, lang)
  const hint = HINTS[mode]

  return `<div class="lg-pg" data-pg data-mode="${mode}">
<div class="lg-pg-bar"><span class="lg-pg-tag">${LABELS[mode]}</span>${hint ? `<span class="lg-pg-hint">${hint}</span>` : '<span class="lg-pg-gap"></span>'}${actionsHtml(mode)}</div>
<div class="lg-pg-view" data-pg-view>${highlighted}</div>
<div class="lg-pg-edit" data-pg-editor hidden>${editorHtml(mode, sources)}</div>
${outHtml(mode)}
<script type="application/json" data-pg-source>${embedJson(sources)}</script>
</div>`
}
