---
title: Git 原理：快照、对象与分支指针
summary: 'Git 把每次提交保存成完整快照，底层是 blob、tree、commit、tag 四类对象，用内容哈希串成有向无环图。分支只是一枚指向提交的指针，HEAD 指向当前分支。理解对象模型，merge、rebase、reset 的行为都能推导出来。'
category: frontend
node: frontend-git-internals
order: 201
level: 进阶
tags: [Git, 对象模型, 快照, 分支指针, HEAD]
updated: 2026-12-08
mindmap: git-internals.mindmap.json
terms: []
sources:
  - title: Pro Git · Git 内部原理
    url: https://git-scm.com/book/zh/v2/Git-内部原理-Git-对象
    note: blob、tree、commit 对象与引用机制。
  - title: Git · gitglossary
    url: https://git-scm.com/docs/gitglossary
    note: commit、tree、ref、HEAD 等术语定义。
---

多数版本控制工具记录「文件改了什么」，Git 记录「提交这一刻整个项目长什么样」。这个差异决定了 Git 的分支、合并与撤销为什么这样设计。理解对象模型，很多命令就不再需要死记。

## 快照，而非差异

每次提交时，Git 对项目当前状态做一次快照。没有变化的文件不重复存储，只保留指向上一个版本的引用；变化的文件保存新内容。检出某个提交，就是把当时的完整快照还原到工作区。

这种设计让切换分支变得很快：分支指向哪个提交，工作区就切到哪份快照。合并时也比较两份快照的差异，而不是逐条重放修改记录。

## 四类对象

Git 仓库里的内容都由对象组成，每个对象用内容的 SHA-1（新版本支持 SHA-256）哈希作为 id：

| 对象 | 内容 | 对应 |
|---|---|---|
| blob | 文件内容 | 一个文件的数据 |
| tree | 目录结构，列出文件名、模式与指向的 blob/tree | 一个目录 |
| commit | 指向一棵 tree、父提交、作者与说明 | 一次提交 |
| tag | 指向某个对象的附注标签 | 版本标签 |

一次提交的引用关系：

```text
commit → tree → blob（文件）
              → tree（子目录）→ blob
commit → parent commit → …
```

`git cat-file -p HEAD` 可以看到提交对象的内容，`git cat-file -p HEAD^{tree}` 可以逐层查看目录与文件对象。日常开发不需要直接操作这些对象，但排障时它们能解释很多现象。

## 分支是指针

分支（branch）本质上是一个文件，里面保存某个提交的哈希。`main` 分支指向最新的提交，提交一次，指针就向前移动一格。

HEAD 是「当前在哪」的指针，通常指向某个分支。`git switch main` 改变 HEAD 的指向，工作区随之切换。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="Git 提交链与分支指针：main 指向最新提交，feature 指向较早提交，HEAD 指向 main">
    <defs>
      <marker id="gitArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">分支只是指向提交的指针，提交让指针前进</text>
    <rect x="60" y="90" width="120" height="60" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="120" y="116" font-size="11.5" fill="var(--ink)" text-anchor="middle">C1</text>
    <text x="120" y="136" font-size="9.5" fill="var(--muted)" text-anchor="middle">初始提交</text>
    <rect x="240" y="90" width="120" height="60" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="300" y="116" font-size="11.5" fill="var(--ink)" text-anchor="middle">C2</text>
    <text x="300" y="136" font-size="9.5" fill="var(--muted)" text-anchor="middle">add login</text>
    <rect x="420" y="90" width="120" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="480" y="116" font-size="11.5" fill="var(--ink)" text-anchor="middle">C3</text>
    <text x="480" y="136" font-size="9.5" fill="var(--muted)" text-anchor="middle">fix styles</text>
    <rect x="600" y="90" width="120" height="60" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="660" y="116" font-size="11.5" fill="var(--ink)" text-anchor="middle">C4</text>
    <text x="660" y="136" font-size="9.5" fill="var(--muted)" text-anchor="middle">latest</text>
    <g stroke="var(--accent)" stroke-width="1.5">
      <line x1="180" y1="120" x2="234" y2="120" marker-end="url(#gitArrow)" />
      <line x1="360" y1="120" x2="414" y2="120" marker-end="url(#gitArrow)" />
      <line x1="540" y1="120" x2="594" y2="120" marker-end="url(#gitArrow)" />
    </g>
    <rect x="584" y="188" width="152" height="34" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="660" y="210" font-size="11" fill="var(--ink)" text-anchor="middle">main → C4</text>
    <rect x="420" y="188" width="130" height="34" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="485" y="210" font-size="11" fill="var(--ink)" text-anchor="middle">feature → C3</text>
    <rect x="584" y="242" width="152" height="34" rx="6" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="660" y="264" font-size="11" fill="var(--ink)" text-anchor="middle">HEAD → main</text>
    <line x1="660" y1="188" x2="660" y2="166" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4 3" />
    <line x1="485" y1="188" x2="485" y2="156" stroke="var(--line-strong)" stroke-width="1.3" stroke-dasharray="4 3" />
    <text x="32" y="286" font-size="11.5" fill="var(--muted)">提交对象包含父提交指针，所有提交串成有向无环图；分支与 HEAD 只是图上的标签。</text>
    <text x="32" y="306" font-size="11.5" fill="var(--muted)">删除分支只是删除标签，提交对象仍然存在，直到被垃圾回收。</text>
  </svg>
  <figcaption>提交串成图，分支是指向图中某个节点的可移动标签；HEAD 记录当前检出的是哪个分支。</figcaption>
</figure>

## 三棵树

Git 管理的三个区域：

| 区域 | 内容 | 常用命令 |
|---|---|---|
| 工作区 | 当前检出的文件 | 编辑文件 |
| 暂存区（index） | 下一次提交的快照 | `git add` |
| 仓库（HEAD） | 最近一次提交 | `git commit` |

`git status` 比较这三者，告诉你哪些改动未暂存、哪些已暂存、哪些未跟踪。`git diff` 看工作区与暂存区，`git diff --cached` 看暂存区与 HEAD。

## 对象存储与压缩

对象按内容哈希存储，相同内容只存一份。松散对象积累多了会打包成 packfile，用差异压缩减少体积。`git gc` 负责清理与打包，`git count-objects -v` 可以查看对象数量与体积。

内容寻址带来两个特性：同样的文件内容在所有提交间共享；对象一旦写入就不可变，修改文件会产生新对象。

## 这些原理对应的命令行为

- **merge**：找到两个分支的最近公共祖先，做三方合并，生成一个新的合并提交；
- **rebase**：把当前分支的提交逐个「复制」到目标分支末尾，历史变成一条直线；
- **reset**：移动当前分支指针，配合 `--soft` / `--mixed` / `--hard` 决定是否改暂存区与工作区；
- **revert**：生成一个反向提交，历史保留，适合已推送的提交。

理解了「分支是指针、提交是不可变快照」，这些命令的差别就是指针和区域的组合，不需要背口诀。

## 小结

- Git 保存完整快照，未变化的内容复用旧对象；
- blob、tree、commit、tag 四类对象用内容哈希串联；
- 分支是提交指针，HEAD 指向当前分支；
- 工作区、暂存区、HEAD 三者的差异由 status 与 diff 展示；
- merge、rebase、reset、revert 的区别都能从对象模型推导。