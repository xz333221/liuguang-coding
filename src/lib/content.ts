import { getCollection, render } from 'astro:content'
import type { CollectionEntry } from 'astro:content'
import { findCategory, isLeaf, outlineRank, subtreeIds } from '../data/catalog'
import { findQuestion } from '../data/game'
import { withBase } from './paths'

export type Topic = CollectionEntry<'knowledge'>

// 地址拼接抽到 lib/paths.ts 了(那边不碰 astro:content,浏览器组件也能用),这里转出去,
// 老调用方不用改。
export {
  categoryPath,
  glossaryPath,
  interviewCategoryPath,
  interviewPath,
  termHref,
  topicHref,
  withBase,
} from './paths'

export function topicPath(topic: Topic): string {
  return withBase(`${topic.data.category}/${topic.id}/`)
}

// Intl.Collator 实例化一次:localeCompare 每次调用都会建一个比较器,排序一遍就要几千次
const collator = new Intl.Collator('zh-Hans-CN')

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/** 文章挂在目录树的哪个节点上:声明了 node 就用它,否则就是它的分类 */
export function topicNode(topic: Topic): string {
  return topic.data.node ?? topic.data.category
}

/**
 * 构建期只算一次的全量知识点(已按分类顺序 + 章节大纲 / order 排好)。
 *
 * 以前这里每调用一次就重新收集、校验、排序一遍,而每页要调三次(文章页 + 两份侧栏);
 * 排序的比较函数里还会反复 findCategory / outlineRank(每次都要遍历整棵目录树),
 * 一页就是几万次树遍历 —— 892 页的构建光耗在这上面。现在结果缓存、排序键预先算好。
 */
let topicsCache: Promise<Topic[]> | null = null

export function getTopics(): Promise<Topic[]> {
  return (topicsCache ??= loadTopics())
}

async function loadTopics(): Promise<Topic[]> {
  const entries = await getCollection('knowledge', ({ data }) => !data.draft)
  for (const topic of entries) {
    // 写错的 node 会让这篇文章从目录里静默消失,所以在构建期就炸掉
    if (topic.data.node && !findCategory(topic.data.node)) {
      throw new Error(`「${topic.id}」的 node 指向了不存在的章节:${topic.data.node}(见 src/data/*Outline.ts)`)
    }
    // quiz 指向题库里不存在的题目时,文章底部会静默少一道题,构建期直接报错
    for (const questionId of topic.data.quiz) {
      if (!findQuestion(questionId)) {
        throw new Error(`「${topic.id}」的 quiz 指向了不存在的题目:${questionId}(见 src/data/game/)`)
      }
    }
  }

  // 排序键一次算好:比较函数里只做查表和数值比较
  const keys = new Map<string, { group: string; rank?: number[] }>()
  for (const topic of entries) {
    keys.set(topic.id, {
      group: findCategory(topic.data.category)?.id ?? topic.data.category,
      rank: topic.data.node ? outlineRank(topic.data.node) : undefined,
    })
  }

  return entries.sort((a, b) => {
    const ka = keys.get(a.id)
    const kb = keys.get(b.id)
    if (ka && kb) {
      // 分类 id 是 ASCII,直接比较即可
      if (ka.group !== kb.group) return ka.group < kb.group ? -1 : 1
      if (ka.rank && kb.rank) {
        for (let i = 0; i < Math.max(ka.rank.length, kb.rank.length); i++) {
          // 缺的那一位补 0:父章节([3,2])排在它的小节([3,2,1])前面
          const diff = (ka.rank[i] ?? 0) - (kb.rank[i] ?? 0)
          if (diff !== 0) return diff
        }
      }
    }
    if (a.data.order !== b.data.order) return a.data.order - b.data.order
    return collator.compare(a.data.title, b.data.title)
  })
}

/** 挂在某个目录节点下的文章,含它子孙章节里的 */
export function topicsUnder(nodeId: string, topics: Topic[]): Topic[] {
  const ids = new Set(subtreeIds(nodeId))
  return topics.filter((topic) => ids.has(topicNode(topic)))
}

export function countByCategory(topics: Topic[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const topic of topics) {
    const id = topicNode(topic)
    counts[id] = (counts[id] ?? 0) + 1
  }
  return counts
}

/** 分类页上要展示的知识点数量:父分类算它所有子分类的和(章节树同理) */
export function countFor(categoryId: string, counts: Record<string, number>): number {
  const category = findCategory(categoryId)
  const own = counts[categoryId] ?? 0
  if (!category || isLeaf(category)) return own
  return own + (category.children ?? []).reduce((sum, child) => sum + countFor(child.id, counts), 0)
}

export interface TopicNeighbours {
  prev?: Topic
  next?: Topic
}

export function neighboursOf(current: Topic, topics: Topic[]): TopicNeighbours {
  const siblings = topics.filter((topic) => topic.data.category === current.data.category)
  const index = siblings.findIndex((topic) => topic.id === current.id)
  return { prev: siblings[index - 1], next: siblings[index + 1] }
}

/** 一篇文章"能不 能动手"的五个标记,列表徽章与筛选都按它来 */
export interface TopicFeatures {
  /** 正文里有 ```<lang> run 的代码块,可直接运行 */
  runnable: boolean
  /** 正文里有 ```<lang> result,能看到运行结果与逐步推演 */
  traceable: boolean
  /** 正文里有 ```<lang> terminal,能回放模拟终端 */
  replayable: boolean
  /** 正文里有 ```sim <name>,能调参数看结果 */
  tunable: boolean
  /** frontmatter 的 quiz 挂了题 */
  quiz: boolean
  /** 以上任意一项为真 */
  handsOn: boolean
}

// 每篇文章的能力只跟正文与 frontmatter 有关,构建期算一次缓存起来:
// 分类页动辄几百篇,每次渲染都扫一遍正文没必要。
const featureCache = new Map<string, TopicFeatures>()
// 只匹配围栏开头的整行(```js run / ```java result),正文里的行内代码不参与
const FENCE_RE = /^```[^\n]*$/gm

export function featuresOf(topic: Topic): TopicFeatures {
  const cached = featureCache.get(topic.id)
  if (cached) return cached

  const flags = new Set<string>()
  for (const match of (topic.body ?? '').matchAll(FENCE_RE)) {
    // 围栏信息串形如 "js run":第一段是语言,后面的都是标记
    const parts = match[0]
      .replace(/^```+/, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    // ```sim <name> 的语言就是 sim,名字在 meta 上
    if ((parts[0] ?? '').toLowerCase() === 'sim') flags.add('sim')
    for (const flag of parts.slice(1)) flags.add(flag.toLowerCase())
  }

  const runnable = flags.has('run')
  const traceable = flags.has('result')
  const replayable = flags.has('terminal')
  const tunable = flags.has('sim')
  const quiz = topic.data.quiz.length > 0
  const features: TopicFeatures = {
    runnable,
    traceable,
    replayable,
    tunable,
    quiz,
    handsOn: runnable || traceable || replayable || tunable || quiz,
  }
  featureCache.set(topic.id, features)
  return features
}

/** 一组文章里各能力的篇数,首页与分类页的统计文案直接用 */
export interface FeatureTotals {
  runnable: number
  traceable: number
  replayable: number
  tunable: number
  quiz: number
  handsOn: number
}

export function featureTotals(topics: Topic[]): FeatureTotals {
  const totals: FeatureTotals = {
    runnable: 0,
    traceable: 0,
    replayable: 0,
    tunable: 0,
    quiz: 0,
    handsOn: 0,
  }
  for (const topic of topics) {
    const features = featuresOf(topic)
    if (features.runnable) totals.runnable += 1
    if (features.traceable) totals.traceable += 1
    if (features.replayable) totals.replayable += 1
    if (features.tunable) totals.tunable += 1
    if (features.quiz) totals.quiz += 1
    if (features.handsOn) totals.handsOn += 1
  }
  return totals
}

export { render }
