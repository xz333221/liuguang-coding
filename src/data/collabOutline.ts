// 工程协作的章节目录树(3 章 9 节)。
//
// 与 javaOutline.ts / frontendOutline.ts 同一套约定:编号不写进数据,由树位置推导
// (catalog.outlineNumber);节点一律 status: 'active',空不空由「子树里有几篇文章」推导,
// 补上内容后「筹备中」自动消失。文章靠 frontmatter 的 `node` 指到这里的某个 id,
// `category` 是 collab。
//
// Git 是跨岗位工具,单独成一级分类:先讲清对象模型与日常命令,再进入分支与远程协作,
// 最后把提交规范、自动化检查与评审固定成团队流程。
import type { Category } from './catalog'

interface OutlineNode {
  id: string
  name: string
  /** 章节落地页上的一句话说明;叶子节点省略(名字已经说清了) */
  intro?: string
  children?: OutlineNode[]
}

const outline: OutlineNode[] = [
  {
    id: 'collab-git-basics',
    name: 'Git 基础',
    intro: '先理解快照、对象与分支指针，再把日常提交、查看与撤销用顺。',
    children: [
      { id: 'collab-git-internals', name: 'Git 原理：快照、对象与分支指针' },
      { id: 'collab-git-commands', name: '常用命令：add、commit、status、log 与 diff' },
      { id: 'collab-git-undo', name: '撤销操作：reset、revert、restore 与 checkout' },
    ],
  },
  {
    id: 'collab-git-workflow',
    name: '分支与协作',
    intro: '分支模型决定发布节奏，远程协作决定冲突成本;合并与变基各有适用边界。',
    children: [
      { id: 'collab-git-branch', name: '分支策略：主干开发与特性分支' },
      { id: 'collab-git-remote', name: '远程协作：fetch、pull、push 与变基' },
      { id: 'collab-git-advanced', name: '进阶操作：cherry-pick、rebase 与 bisect' },
    ],
  },
  {
    id: 'collab-git-team',
    name: '团队流程',
    intro: '把提交信息、自动化检查与代码评审固定成流程，协作才能重复且可追溯。',
    children: [
      { id: 'collab-git-message', name: '提交信息与 Change log 规范' },
      { id: 'collab-git-hooks', name: 'Git 钩子与 GitHub Actions 持续集成' },
      { id: 'collab-git-pr', name: 'PR、Issue 与代码评审流程' },
    ],
  },
]

function toCategory(node: OutlineNode): Category {
  return {
    id: node.id,
    name: node.name,
    intro: node.intro,
    status: 'active',
    children: node.children?.map(toCategory),
  }
}

/** 挂到 catalog 里 collab 分类的 children 上 */
export const collabChapters: Category[] = outline.map(toCategory)