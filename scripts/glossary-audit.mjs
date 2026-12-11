#!/usr/bin/env node
// 术语表与正文的对账脚本。
//
// 做的事:把 src/content/knowledge 下所有文章的正文扒成纯文本,抽出"像术语"的候选词,
// 再和 src/data/glossary 里已有的名词比对,输出还没收录的候选(出现次数 + 出现篇数 + 主要出处)。
//
// 用法:
//   node scripts/glossary-audit.mjs            # 默认写 tmp/glossary-audit.json
//   node scripts/glossary-audit.mjs --top 60   # 控制台多打一些
//
// 说明:
// - 英文候选走正则(全大写缩写 / 驼峰 / 带连字符的复合词),基本能直接人工复核;
// - 中文候选是 2–6 字 n-gram + 停用字过滤,只作线索 —— 中文没有分词器,这一半必须人工看;
// - 输出只进 tmp/,不进 git。

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.resolve(import.meta.dirname, '..')
const CONTENT_DIR = path.join(ROOT, 'src/content/knowledge')
const GLOSSARY_DIR = path.join(ROOT, 'src/data/glossary')
const OUT_FILE = path.join(ROOT, 'tmp/glossary-audit.json')

const argv = process.argv.slice(2)
const TOP = Number(argv[argv.indexOf('--top') + 1]) || 40

// ---------------------------------------------------------------------------
// 1. 现有术语表
// ---------------------------------------------------------------------------

async function loadTerms() {
  const files = ['common', 'python', 'java', 'ai', 'algorithm']
  const all = []
  for (const name of files) {
    const mod = await import(pathToFileURL(path.join(GLOSSARY_DIR, `${name}.ts`)).href)
    const key = `${name}Terms`
    all.push(...mod[key])
  }
  return all
}

/** "MRO / C3 linearization" 这种一个 en 里塞多个写法的,拆开都算已知 */
function knownNames(terms) {
  const names = new Set()
  const add = (value) => {
    const text = String(value ?? '').trim()
    if (!text) return
    names.add(text.toLowerCase())
    for (const part of text.split(/\s*\/\s*|\s*,\s*/)) {
      const piece = part.trim()
      if (piece) names.add(piece.toLowerCase())
    }
  }
  for (const term of terms) {
    add(term.term)
    add(term.en)
    for (const alias of term.aliases ?? []) add(alias)
  }
  return names
}

// ---------------------------------------------------------------------------
// 2. 正文清洗
// ---------------------------------------------------------------------------

function stripFrontmatter(md) {
  if (!md.startsWith('---')) return md
  const end = md.indexOf('\n---', 3)
  if (end === -1) return md
  const after = md.indexOf('\n', end + 4)
  return after === -1 ? '' : md.slice(after + 1)
}

function cleanMarkdown(md) {
  let text = stripFrontmatter(md)
  // 围栏代码块(``` / ~~~),连内容一起扔掉
  text = text.replace(/^ {0,3}(```|~~~)[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gm, ' ')
  // 行内代码
  text = text.replace(/`[^`\n]*`/g, ' ')
  // 图片、链接(链接文字也不要,已链过的词不该再算一次)
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  text = text.replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
  // 裸链接、自动链接、HTML 标签
  text = text.replace(/<?https?:\/\/[^\s)<>]+>?/g, ' ')
  text = text.replace(/<[^>]+>/g, ' ')
  // 表格竖线、引用符号、强调标记
  text = text.replace(/^\s{0,3}>\s?/gm, '')
  text = text.replace(/[|*_~]+/g, ' ')
  return text
}

// ---------------------------------------------------------------------------
// 3. 英文候选
// ---------------------------------------------------------------------------

// HTTP/2、TLS 1.3 -> 只取主体,版本号跟着名字一起走的情况单独支持
const EN_PATTERNS = [
  /\b[A-Z]{2,8}(?:\/\d(?:\.\d)?)?\b/g, // TLS / CORS / HTTP/2
  /\b[a-z]+(?:[A-Z][a-z0-9]+)+\b/g, // useState / toString
  /\b[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+\b/g, // EventSource / LinkedList
  /\b[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+\b/g, // fine-tuning / read-modify-write
]

const EN_STOP = new Set(['ok', 'id', 'idk', 'todo', 'http', 'https', 'www', 'com', 'png', 'jpg', 'svg'])

function* englishCandidates(text) {
  for (const pattern of EN_PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[0]
      if (raw.length < 2) continue
      if (/^\d/.test(raw)) continue
      if (EN_STOP.has(raw.toLowerCase())) continue
      yield raw
    }
  }
}

// ---------------------------------------------------------------------------
// 4. 中文候选:2–6 字 n-gram
// ---------------------------------------------------------------------------

const CJK_RUN = /[\u4e00-\u9fff]+/g
const ZH_STOP_CHARS = new Set('的了是在和与或及就也都很更最这那有被把对从到为以于等个些么什怎样吗呢吧啊呀哦嗯我你他她它们自己者时中上下里内外个每某各该此其并而且但可会能要需将已还没不无非常所有一些一种通过因为所以如果虽然然后另外其中之前之后以及对于关于由于基于用于用来可以可能应该')
const ZH_STOP_WORDS = new Set([
  '我们', '你们', '他们', '它们', '自己', '什么', '怎么', '怎样', '如何', '这个', '那个', '这些', '那些',
  '一个', '一种', '一些', '没有', '不是', '就是', '可以', '可能', '应该', '需要', '因为', '所以',
  '如果', '但是', '而且', '并且', '然后', '还是', '或者', '通过', '由于', '对于', '关于', '基于',
  '用于', '用来', '其中', '之前', '之后', '以及', '这种', '那种', '这样', '那样', '时候', '问题',
  '地方', '东西', '事情', '情况', '内容', '方式', '方法', '结果', '过程', '时候', '一直', '已经',
])

function* zhCandidates(text) {
  for (const match of text.matchAll(CJK_RUN)) {
    const run = match[0]
    for (let len = 2; len <= 6; len++) {
      for (let i = 0; i + len <= run.length; i++) {
        const gram = run.slice(i, i + len)
        if (ZH_STOP_CHARS.has(gram[0]) || ZH_STOP_CHARS.has(gram[gram.length - 1])) continue
        if (ZH_STOP_WORDS.has(gram)) continue
        yield gram
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 5. 扫描
// ---------------------------------------------------------------------------

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full)
  }
  return out
}

function topArticles(item, limit = 3) {
  return [...item.docs.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([docPath, count]) => ({
      path: docPath,
      route: `/${docPath.replace(/\.md$/, '')}/`,
      count,
    }))
}

function serialize(item, covered) {
  return {
    name: item.display,
    key: item.name,
    occurrences: item.occurrences,
    articles: item.docs.size,
    covered,
    topArticles: topArticles(item),
  }
}

async function main() {
  const terms = await loadTerms()
  const known = knownNames(terms)

  const files = walk(CONTENT_DIR)
  const en = new Map()
  const zh = new Map()

  for (const file of files) {
    const docPath = path.relative(CONTENT_DIR, file).split(path.sep).join('/')
    const text = cleanMarkdown(fs.readFileSync(file, 'utf8'))

    const perDocEn = new Map()
    for (const raw of englishCandidates(text)) {
      const key = raw.toLowerCase()
      const entry = perDocEn.get(key)
      if (entry) entry.count += 1
      else perDocEn.set(key, { count: 1, display: raw })
    }
    for (const [key, { count, display }] of perDocEn) {
      let item = en.get(key)
      if (!item) {
        item = { name: key, display, occurrences: 0, docs: new Map() }
        en.set(key, item)
      }
      item.occurrences += count
      item.docs.set(docPath, count)
    }

    const perDocZh = new Map()
    for (const raw of zhCandidates(text)) {
      perDocZh.set(raw, (perDocZh.get(raw) ?? 0) + 1)
    }
    for (const [key, count] of perDocZh) {
      let item = zh.get(key)
      if (!item) {
        item = { name: key, display: key, occurrences: 0, docs: new Map() }
        zh.set(key, item)
      }
      item.occurrences += count
      item.docs.set(docPath, count)
    }
  }

  const enItems = [...en.values()]
    .map((item) => serialize(item, known.has(item.name)))
    .filter((item) => item.articles >= 2)
    .sort((a, b) => b.articles - a.articles || b.occurrences - a.occurrences)

  const zhItems = [...zh.values()]
    .map((item) => {
      const exact = known.has(item.name)
      const fragment = !exact && [...known].some((name) => /[\u4e00-\u9fff]/.test(name) && (name.includes(item.name) || item.name.includes(name)))
      return { ...serialize(item, exact), fragment }
    })
    .filter((item) => item.articles >= 3)
    .sort((a, b) => b.articles - a.articles || b.occurrences - a.occurrences)

  const payload = {
    generatedAt: new Date().toISOString(),
    articles: files.length,
    knownTerms: terms.length,
    english: enItems,
    chinese: zhItems,
  }
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n')

  const missingEn = enItems.filter((item) => !item.covered)
  console.log(`文章 ${files.length} 篇,已有术语 ${terms.length} 条`)
  console.log(`英文候选(≥2 篇)${enItems.length} 个,未收录 ${missingEn.length} 个`)
  console.log(`中文候选(≥3 篇)${zhItems.length} 个,未收录 ${zhItems.filter((i) => !i.covered).length} 个`)
  console.log(`\n未收录英文 Top ${TOP}:`)
  for (const item of missingEn.slice(0, TOP)) {
    console.log(`  ${String(item.articles).padStart(3)} 篇 ${String(item.occurrences).padStart(4)} 次  ${item.name}`)
  }
  console.log(`\n未收录中文 Top ${TOP}(只作线索,需人工复核):`)
  for (const item of zhItems.filter((i) => !i.covered).slice(0, TOP)) {
    console.log(`  ${String(item.articles).padStart(3)} 篇 ${String(item.occurrences).padStart(4)} 次  ${item.name}`)
  }
  console.log(`\n结果已写入 ${path.relative(ROOT, OUT_FILE)}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
