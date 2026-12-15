// 术语表的唯一入口。页面、正文自动标注插件都从这里取数据。
//
// 这个模块必须保持"纯数据 + 纯函数":它会被 astro.config.mjs 在 Node 侧直接 import
// (给 markdown 插件用),那里没有 import.meta.env,也不该碰浏览器 API。
// 需要拼站内地址时用 src/lib/content.ts 里的 termHref(),不要写在这里。

import { algorithmTerms } from './algorithm'
import { aiTerms } from './ai'
import { commonTerms } from './common'
import { javaTerms } from './java'
import { pythonTerms } from './python'
import type { Term, TermGroup, TermGroupMeta } from './types'

export type { Term, TermGroup, TermGroupMeta, TermSource } from './types'

export const groups: TermGroupMeta[] = [
  {
    id: 'common',
    name: '通用',
    intro: '跨语言、跨方向的通用概念:对象、引用、协议，以及 Web、数据库与数据工程里的高频名词。',
  },
  {
    id: 'python',
    name: 'Python',
    intro: '数据模型与迭代这两条线上的名词。',
  },
  {
    id: 'java',
    name: 'Java',
    intro: '环境与运行这条线:JDK / JRE / JVM、字节码与 classpath;相等性这条线:身份、内容、常量池与哈希;再加上工程与建模这一线的 Maven、容器、持久层与领域模型。',
  },
  {
    id: 'ai',
    name: 'AI',
    intro: '从 token、logit、采样、注意力，到提示词、检索、工具调用与 Agent 这条应用链上的名词。',
  },
  {
    id: 'algorithm',
    name: '算法',
    intro: '复杂度这条线上的名词:上界、下界、增长率与规模。',
  },
]

/** 全部名词,按分组顺序排 */
export const terms: Term[] = [
  ...commonTerms,
  ...pythonTerms,
  ...javaTerms,
  ...aiTerms,
  ...algorithmTerms,
]

const byId = new Map(terms.map((term) => [term.id, term]))

export function findTerm(id: string): Term | undefined {
  return byId.get(id)
}

export function termsOfGroup(group: TermGroup): Term[] {
  return terms.filter((term) => term.group === group)
}

export function groupMeta(id: TermGroup): TermGroupMeta | undefined {
  return groups.find((group) => group.id === id)
}

/** 解析相关名词,过滤掉还没写的 */
export function relatedTerms(term: Term): Term[] {
  return (term.related ?? []).map((id) => byId.get(id)).filter((item): item is Term => Boolean(item))
}

/**
 * 把文章 frontmatter 里的 terms 列表解析成名词对象。
 * 写错的 id 直接抛错,让构建失败 —— 术语表写漏一个词,比页面静默少一节好。
 */
export function resolveTerms(ids: string[]): Term[] {
  return ids.map((id) => {
    const term = byId.get(id)
    if (!term) throw new Error(`术语表里没有 id 为 "${id}" 的名词，请检查 src/data/glossary/`)
    return term
  })
}

export interface LinkEntry {
  /** 正文里要匹配的字面串 */
  name: string
  /** 命中的名词 id */
  id: string
  /** 悬浮卡上显示的说人话解释 */
  plain: string
}

/**
 * 给正文自动标注用的匹配表:名字长的排前面,避免"迭代器"被"迭代"抢先切掉。
 * linkable 为 false 的名词(太通用的那种)不参与匹配。
 */
export function linkEntries(ids: string[]): LinkEntry[] {
  const entries: LinkEntry[] = []
  for (const term of resolveTerms(ids)) {
    if (term.linkable === false) continue
    for (const name of [term.term, ...(term.aliases ?? [])]) {
      // 空串会匹配在任意位置且长度为 0,正文标注那边会原地打转,这里先挡掉
      if (!name) continue
      entries.push({ name, id: term.id, plain: term.plain })
    }
  }
  return entries.sort((a, b) => b.name.length - a.name.length)
}
