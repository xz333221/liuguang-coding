// 知识库的分类树:顺序、状态、说明都写在这里,页面不各自硬编码。
//
// status:
//   active  有内容,正常进入
//    soon   置灰可见,点进去是"还在整理"的空状态
//    hidden 完全不出现在导航与首页(预留给以后不想公开的方向)
//
// 知识点通过 frontmatter 的 category 指向叶子分类的 id(如 python / ai / algorithm),
// 父分类(如 backend)只用来分组和做落地页。
//
// 章节树(numbered):java 与 frontend 的 children 各是一棵大纲(见 javaOutline.ts /
// frontendOutline.ts),文章再用 frontmatter 的 `node` 指到具体章节点。这类节点有两个特别之处:
//   · 编号由树位置推导(outlineNumber),不写进数据;
//   · 「筹备中」由子树里的文章数推导,不是看 status —— 所以大纲节点一律 active,
//     补上文章后徽标自动消失。方向级的 soon(前端/后端那些)仍照旧声明。

import { aiChapters } from './aiOutline'
import { bigdataChapters } from './bigdataOutline'
import { collabChapters } from './collabOutline'
import { frontendChapters } from './frontendOutline'
import { javaChapters } from './javaOutline'
import { opsChapters } from './opsOutline'
import { pythonChapters } from './pythonOutline'

export type CategoryStatus = 'active' | 'soon' | 'hidden'

export interface Category {
  id: string
  name: string
  /** 一句话说明,首页卡片与分类页都会用;章节树的叶子节点可以省略 */
  intro?: string
  status: CategoryStatus
  /** 置灰时给的提示语 */
  note?: string
  /** true = 我的 children 从 1 开始编号(章 → 节 → 小节),子孙继承这个编号 */
  numbered?: boolean
  children?: Category[]
}

export const catalog: Category[] = [
  {
    id: 'product',
    name: '产品设计',
    intro: '需求判断、流程设计、指标与迭代节奏。',
    status: 'hidden',
  },
  {
    id: 'ui',
    name: 'UI 设计',
    intro: '视觉层级、排版、色彩与组件规范。',
    status: 'hidden',
  },
  {
    id: 'frontend',
    name: '前端',
    intro:
      '按 22 章走完:HTML 与 CSS → JavaScript 语言与异步 → DOM 与浏览器 → 工程化与 TypeScript → 框架与数据 → 性能、测试、安全、可访问性 → 跨端与实战。',
    status: 'active',
    numbered: true,
    children: frontendChapters,
  },
  {
    id: 'collab',
    name: '工程协作',
    intro:
      '按 3 章走完:Git 基础 → 分支与协作 → 团队流程。版本控制是协作的地基，提交、检查与评审都要能重复。',
    status: 'active',
    numbered: true,
    children: collabChapters,
  },
  {
    id: 'backend',
    name: '后端',
    intro: 'Python 与 Java 两套语言教程，以及接口设计、数据库、缓存与一致性。',
    status: 'active',
    children: [
      {
        id: 'python',
        name: 'Python',
        intro:
          '按 14 章走完:环境与语法 → 容器、函数、面向对象 → 迭代器、异常、模块 → 标准库、并发、工程化 → 数据处理、Web 与性能。',
        status: 'active',
        numbered: true,
        children: pythonChapters,
      },
      {
        id: 'java',
        name: 'Java',
        intro: '按 17 章走完:环境与语法 → 面向对象 → 异常、泛型、集合 → 函数式、反射、IO、并发、JVM → Maven、Spring、MyBatis → 设计模式、DDD 与算法。',
        status: 'active',
        numbered: true,
        children: javaChapters,
      },
    ],
  },
  {
    id: 'ops',
    name: '运维',
    intro:
      '按 12 章走完:Linux 与 Shell → 网络排障 → 服务与 Nginx → 发布、容器与观测 → 中间件(Redis) → 安全与容量。',
    status: 'active',
    numbered: true,
    children: opsChapters,
  },
  {
    id: 'bigdata',
    name: '大数据',
    intro:
      '按 10 章走完:技术栈全景 → HDFS 与文件格式 → Spark 批处理 → Flink 流处理 → 数仓建模 → 湖仓表格式 → CDC 集成 → 调度治理 → OLAP → 平台运维与成本。',
    status: 'active',
    numbered: true,
    children: bigdataChapters,
  },
  {
    id: 'algorithm',
    name: '算法',
    intro: '先学会衡量一段代码有多慢，再看经典结构与方法怎么把规模问题做小。',
    status: 'hidden',
  },
  {
    id: 'ai',
    name: 'AI',
    intro: '大模型怎么生成文字、怎么调参、怎么把模型接进真实系统。',
    status: 'active',
    numbered: true,
    children: aiChapters,
  },
]

// 首页卡片摘要，与 public/directions 下的同名像素图标配套。
export const directionSummaries: Record<string, string> = {
  frontend: 'HTML、CSS、JavaScript 与框架',
  collab: 'Git 版本控制、分支与团队协作',
  backend: 'Python、Java 与服务端开发',
  ops: 'Linux、网络、容器与自动化部署',
  bigdata: '数据仓库、批处理与实时计算',
  ai: '大模型、提示词与 AI 应用开发',
}

/** 扁平化后的分类(不含 hidden),父在前、子紧跟其后 */
// catalog 是常量,而构建期它会被调用上万次(每篇文章排序的比较里都要查分类)。
// 扁平结果与 id 索引都只算一次;传了子树(如 subtreeIds)才现算。
let flatCatalog: Category[] | null = null
export function visibleCategories(list: Category[] = catalog): Category[] {
  if (list === catalog) return (flatCatalog ??= flattenVisible(list))
  return flattenVisible(list)
}

function flattenVisible(list: Category[]): Category[] {
  return list
    .filter((item) => item.status !== 'hidden')
    .flatMap((item) => [item, ...flattenVisible(item.children ?? [])])
}

let catalogIndex: Map<string, Category> | null = null
export function findCategory(id: string, list: Category[] = catalog): Category | undefined {
  if (list !== catalog) return visibleCategories(list).find((item) => item.id === id)
  catalogIndex ??= new Map(visibleCategories().map((item) => [item.id, item]))
  return catalogIndex.get(id)
}

/** 只有叶子分类能挂知识点 */
export function isLeaf(category: Category): boolean {
  return !category.children || category.children.length === 0
}

export function leafCategories(list: Category[] = catalog): Category[] {
  return visibleCategories(list).filter(isLeaf)
}

/** 从根到该节点的祖先链(不含自己,跳过 hidden),用来做面包屑 */
export function pathOf(id: string, list: Category[] = catalog): Category[] {
  const walk = (nodes: Category[], trail: Category[]): Category[] | null => {
    for (const node of nodes) {
      if (node.status === 'hidden') continue
      if (node.id === id) return trail
      const hit = walk(node.children ?? [], [...trail, node])
      if (hit) return hit
    }
    return null
  }
  return walk(list, []) ?? []
}

/** 该节点及其全部后代的 id(含自己)—— 章节落地页按这个把子孙章节的文章一起收上来 */
export function subtreeIds(id: string, list: Category[] = catalog): string[] {
  const node = findCategory(id, list)
  return node ? visibleCategories([node]).map((item) => item.id) : []
}

/**
 * 节点在编号大纲里的位置(如 [3,2,1]);不在任何 numbered 子树里则 undefined。
 * 编号只数可见节点 —— hidden 的兄弟不该占号。
 */
export function outlineRank(id: string, list: Category[] = catalog): number[] | undefined {
  const walk = (nodes: Category[], prefix: number[] | null): number[] | undefined => {
    let index = 0
    for (const node of nodes) {
      if (node.status === 'hidden') continue
      index += 1
      const mine = prefix ? [...prefix, index] : null
      if (node.id === id) return mine ?? undefined
      // numbered 的节点让 children 从 1 重新开始;否则把自己的编号往下传
      const hit = walk(node.children ?? [], node.numbered ? [] : mine)
      if (hit) return hit
    }
    return undefined
  }
  return walk(list, null)
}

/** 展示用编号('3.2.1');不在编号大纲里返回 '' */
export function outlineNumber(id: string, list: Category[] = catalog): string {
  return (outlineRank(id, list) ?? []).join('.')
}
