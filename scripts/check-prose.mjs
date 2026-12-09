// 构建后体检:抓「标题没闭合、正文被吞进去」这类 DOM 结构事故。
//
// 事故原型(2026-12):正文写裸的 List<Object> → <Object> 被解析成 <object>
// (解析器里的 scope 边界)→ `</h2>` 被判无效丢弃 → 后面整篇内容成了 h2 的子元素,
// 继承了标题字号(20.8px/38.48px),整块字看着偏大。这类问题 CSS 层看不出来,
// 只能在产物里查结构,所以放在构建之后跑。
//
// 用法:npm run build 会自动带上;也可以单独 `node scripts/check-prose.mjs`。
// 有问题时打印文件与片段并返回 1,让构建失败。

import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))

const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])

/** 标题里不该出现的块级元素 */
const BLOCK_TAGS = new Set([
  'p', 'pre', 'ul', 'ol', 'li', 'table', 'div', 'section', 'article',
  'blockquote', 'figure', 'aside', 'nav', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
])

/** 空元素,不参与嵌套判断 */
const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
])

/**
 * 这些标签名只可能来自"类型参数写漏了反引号"。
 * 用标签流判断,所以 meta content 属性里的 Box<T> 这种文本不会误报。
 */
const BLOCK_TAGS_RE = /<(p|pre|ul|ol|li|table|div|section|article|blockquote|figure|aside|nav|h[1-6])[\s>]/i

const TYPE_PARAM_TAGS = new Set([
  't', 'r', 'k', 'v', 'e', 'string', 'integer', 'number', 'double',
  'boolean', 'long', 'character', 'object', 'pid', 'foo',
])

/**
 * 标题里夹着块级元素 = 结束标签会被浏览器丢掉,后面整片内容被吞进标题。
 * 只能按文本切片看:源码里 `</h2>` 明明在,但浏览器认为它非法直接忽略,
 * 静态文本跟真实 DOM 不是一回事。
 */
const HEADING_BLOCK = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi

function scanHeadingBlocks(html) {
  const found = []
  for (const match of html.matchAll(HEADING_BLOCK)) {
    const block = BLOCK_TAGS_RE.exec(match[2])
    if (!block) continue
    const at = match.index + match[0].indexOf(match[2]) + block.index
    found.push({
      reason: `<${match[1].toLowerCase()}> 里夹着块级 <${block[1].toLowerCase()}>,结束标签会被解析器丢弃`,
      snippet: html.slice(Math.max(0, at - 60), at + 70),
    })
  }
  return found
}

/** 扫标签流:跳过注释与属性值里的尖括号,只吐真正的标签 */
function* tags(html) {
  let i = 0
  while ((i = html.indexOf('<', i)) !== -1) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i)
      i = end === -1 ? html.length : end + 3
      continue
    }
    const head = /^<\/?([a-zA-Z][\w:-]*)/.exec(html.slice(i, i + 80))
    if (!head) {
      i += 1
      continue
    }
    const name = head[1].toLowerCase()
    const isEnd = html[i + 1] === '/'
    yield { name, isEnd, start: i }
    // 跳到标签真正的收尾 '>':引号里的 '>' 不算
    let j = i + head[0].length
    let quote = null
    while (j < html.length) {
      const ch = html[j]
      if (quote) {
        if (ch === quote) quote = null
      } else if (ch === '"' || ch === "'") quote = ch
      else if (ch === '>') break
      j += 1
    }
    i = j + 1
    // script / style 的内容是代码或 JSON-LD,里面的 < 不是标签,整段跳过
    if (!isEnd && (name === 'script' || name === 'style')) {
      const close = html.toLowerCase().indexOf(`</${name}`, i)
      if (close !== -1) i = close
    }
  }
}

function scan(html) {
  const found = scanHeadingBlocks(html)
  const open = [] // 当前打开的标题

  for (const tag of tags(html)) {
    if (TYPE_PARAM_TAGS.has(tag.name)) {
      found.push({
        reason: `裸标签 <${tag.name}> 没被转义`,
        snippet: html.slice(tag.start, tag.start + 100),
      })
    }
    if (VOID_TAGS.has(tag.name)) continue

    if (!tag.isEnd) {
      if (HEADINGS.has(tag.name)) {
        // 标题里又开标题 = 上一个没闭合
        if (open.length) {
          found.push({
            reason: `<${open[open.length - 1]}> 里又开了 <${tag.name}>`,
            snippet: html.slice(tag.start, tag.start + 100),
          })
        }
        open.push(tag.name)
      } else if (open.length && BLOCK_TAGS.has(tag.name)) {
        found.push({
          reason: `<${open[open.length - 1]}> 里嵌了块级 <${tag.name}>`,
          snippet: html.slice(tag.start, tag.start + 100),
        })
      }
      continue
    }

    const at = open.lastIndexOf(tag.name)
    if (at !== -1) open.length = at
  }

  for (const left of open) {
    found.push({ reason: `<${left}> 到页面结束都没闭合`, snippet: '（结束标签被解析器丢弃）' })
  }
  return found
}

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) yield* htmlFiles(full)
    else if (entry.name.endsWith('.html')) yield full
  }
}

const problems = []
let scanned = 0

for await (const file of htmlFiles(DIST)) {
  scanned += 1
  for (const hit of scan(await readFile(file, 'utf8'))) {
    problems.push({ file: relative(DIST, file), ...hit })
  }
}

if (problems.length === 0) {
  console.log(`✓ 正文结构体检通过:${scanned} 个页面,标题闭合正常、无裸类型参数标签`)
  process.exit(0)
}

console.error(`✗ 正文结构体检发现 ${problems.length} 处问题(共 ${scanned} 个页面):`)
for (const p of problems.slice(0, 15)) {
  console.error(`  - ${p.file}: ${p.reason}`)
  if (p.snippet) console.error(`    ${p.snippet.replace(/\s+/g, ' ').trim()}`)
}
if (problems.length > 15) console.error(`  … 另有 ${problems.length - 15} 处,先看前 15 条`)
process.exit(1)
