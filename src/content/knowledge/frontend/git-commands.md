---
title: 常用命令：add、commit、status、log 与 diff
summary: '日常 Git 操作围绕工作区、暂存区与仓库的三区流转：status 看状态，add 暂存，commit 提交，log 看历史，diff 看差异。掌握 add -p、log 过滤与 diff 范围，就能覆盖大多数协作场景。'
category: collab
node: collab-git-commands
order: 202
level: 入门
tags: [Git, git add, git commit, git log, git diff]
updated: 2026-12-09
mindmap: git-commands.mindmap.json
terms: []
sources:
  - title: Git · 官方文档
    url: https://git-scm.com/docs
    note: 各命令的完整参数与行为说明。
  - title: Pro Git · 基础
    url: https://git-scm.com/book/zh/v2/Git-基础-记录每次更新到仓库
    note: 查看状态、暂存与提交的基本流程。
---

Git 命令很多，日常高频的其实就几个。把它们放回「工作区 → 暂存区 → 仓库」的三区模型里，命令的作用就清楚了。

## 一次提交的完整流程

```bash
git status                 # 看哪些文件改了、哪些未跟踪
git diff                   # 看工作区与暂存区的差异
git add src/app.ts         # 把指定文件放入暂存区
git diff --cached          # 看即将提交的内容
git commit -m "feat: 增加登录校验"  # 生成提交
git log --oneline -5       # 看最近五次提交
```

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="Git 三区流转：工作区经 add 进入暂存区，commit 进入本地仓库，push 同步到远程仓库">
    <defs>
      <marker id="cmdArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">三区模型：每个命令只负责把改动推到下一个区域</text>
    <rect x="36" y="80" width="150" height="100" rx="10" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="111" y="112" font-size="12" fill="var(--ink)" text-anchor="middle">工作区</text>
    <text x="111" y="136" font-size="10.5" fill="var(--muted)" text-anchor="middle">你正在编辑的文件</text>
    <rect x="230" y="80" width="150" height="100" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="305" y="112" font-size="12" fill="var(--ink)" text-anchor="middle">暂存区 index</text>
    <text x="305" y="136" font-size="10.5" fill="var(--muted)" text-anchor="middle">下一次提交的内容</text>
    <rect x="424" y="80" width="150" height="100" rx="10" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="499" y="112" font-size="12" fill="var(--ink)" text-anchor="middle">本地仓库</text>
    <text x="499" y="136" font-size="10.5" fill="var(--muted)" text-anchor="middle">提交历史</text>
    <rect x="618" y="80" width="110" height="100" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <text x="673" y="112" font-size="12" fill="var(--ink)" text-anchor="middle">远程仓库</text>
    <text x="673" y="136" font-size="10.5" fill="var(--muted)" text-anchor="middle">origin</text>
    <g stroke="var(--accent)" stroke-width="1.5">
      <line x1="190" y1="112" x2="224" y2="112" marker-end="url(#cmdArrow)" />
      <line x1="384" y1="112" x2="418" y2="112" marker-end="url(#cmdArrow)" />
      <line x1="578" y1="112" x2="612" y2="112" marker-end="url(#cmdArrow)" />
      <line x1="612" y1="150" x2="578" y2="150" marker-end="url(#cmdArrow)" />
    </g>
    <text x="207" y="100" font-size="10.5" fill="var(--accent)" text-anchor="middle">git add</text>
    <text x="401" y="100" font-size="10.5" fill="var(--accent)" text-anchor="middle">git commit</text>
    <text x="595" y="100" font-size="10.5" fill="var(--accent)" text-anchor="middle">git push</text>
    <text x="595" y="170" font-size="10.5" fill="var(--muted)" text-anchor="middle">git pull / fetch</text>
    <text x="36" y="224" font-size="11.5" fill="var(--muted)">git status 比较三个区域，告诉你文件处于「未跟踪 / 已修改 / 已暂存 / 已提交」哪一步。</text>
    <text x="36" y="248" font-size="11.5" fill="var(--muted)">git restore --staged 把文件从暂存区退回工作区；git restore 丢弃工作区改动。</text>
    <text x="36" y="272" font-size="11.5" fill="var(--muted)">提交前先看 git diff --cached，避免把调试代码与无关文件带进提交。</text>
  </svg>
  <figcaption>add、commit、push 分别把改动推进到下一个区域；status 与 diff 是每一步的检查点。</figcaption>
</figure>

下面把检查动作串起来跑一遍（输出为示例，仓库状态和你的不会完全一样）：

```bash terminal
$ git status -sb
## main...origin/main [ahead 1]
 M src/app.ts
?? docs/p1-notes.md
$ git diff --stat
 src/app.ts | 12 ++++++------
 1 file changed, 6 insertions(+), 6 deletions(-)
```

```commands
$ git status -sb
## main...origin/main [ahead 1]
 M src/app.ts
?? docs/p1-notes.md
# note: 第一行是分支与领先/落后，下面两行是已修改与未跟踪文件。
$ git diff --stat
 src/app.ts | 12 ++++++------
 1 file changed, 6 insertions(+), 6 deletions(-)
$ git diff --cached --stat
 src/app.ts | 8 ++++----
 1 file changed, 4 insertions(+), 4 deletions(-)
# note: --cached 只看已经 add 进暂存区的内容。
$ git log --oneline -3
8ae4f41 feat(kb): 代码块支持行内运行（Playground）
a7feb35 feat(footer): add ICP license link to docs footer
89a059a fix(kb): 正文裸类型参数炸掉标题闭合导致整段字号偏大
$ git add src/app.ts
# note: add 成功时没有输出，Linux 的安静设计。
$ git commit -m "feat: 增加登录校验"
[main 1a2b3c4] feat: 增加登录校验
 1 file changed, 6 insertions(+), 6 deletions(-)
```

## add：控制提交内容

```bash
git add file.ts           # 暂存单个文件
git add src/              # 暂存目录
git add -p                # 逐块选择要暂存的改动
git add -u                # 只暂存已跟踪文件的修改
```

`git add -p` 是拆分提交的好工具：同一个文件里既有功能改动又有调试代码时，可以只暂存其中一部分，让每个提交主题单一。

`git add .` 会把当前目录所有改动加入暂存区，容易误带无关文件。提交前用 `git status` 与 `git diff --cached` 复核。

## commit：写清一次变更

```bash
git commit -m "fix: 修正登录态过期判断"
git commit                  # 打开编辑器写多行说明
git commit --amend          # 修改最近一次提交（未推送时用）
git commit -a               # 跳过 add，直接提交已跟踪文件的修改
```

`--amend` 会改写提交哈希，已经推送到共享分支的提交不要 amend。需要修改时用新的提交说明问题，或与团队约定后强制推送。

## status 与 diff：看清状态

```bash
git status -sb             # 简洁模式，显示分支与文件状态
git diff                   # 工作区 vs 暂存区
git diff --cached          # 暂存区 vs HEAD
git diff HEAD              # 工作区 + 暂存区 vs HEAD
git diff main...feature    # 两个分支分叉后的差异
```

`git diff` 的默认范围常让人困惑：它只比较工作区与暂存区，已经 add 的改动不会出现。要看全部未提交改动，用 `git diff HEAD`。

## log：查历史

```bash
git log --oneline --graph --decorate   # 图形化查看分支与提交
git log -p src/app.ts                  # 某文件的每次改动
git log --since="2 weeks ago"          # 按时间过滤
git log --author="xu"                  # 按作者过滤
git log -S "functionName"              # 搜索引入/删除某字符串的提交
```

`git log -S`（pickaxe）特别适合追查「这行代码是什么时候加的」。`--graph` 能看到分支合并结构。

## 常用配置与别名

```bash
git config --global user.name "你的名字"
git config --global user.email "you@example.com"
git config --global alias.st "status -sb"
git config --global alias.lg "log --oneline --graph --decorate"
git config --global core.autocrlf input   # Windows 下统一换行
```

别名只影响本地，团队可以各自配置。换行符配置要统一，否则跨平台协作会出现整文件 diff。

## 工具：zen-gitsync

同时维护多个仓库时，逐个执行 `git add`、`git commit`、`git push` 比较耗时。zen-gitsync 提供可视化 Git 面板：选中文件、填写提交信息后一键完成暂存、提交与推送；也可以根据 diff 生成提交信息、定时后台同步，并在一个界面内管理分支、远程、Stash、Tag 与自定义命令流。

工具地址：[zen-gitsync](https://zen-gitsync.flowdash.cn/)

## 小结

- 日常流程围绕工作区、暂存区与仓库三区流转；
- `git add -p` 让提交主题单一，`git diff --cached` 是提交前必看；
- `git diff` 默认不含已暂存内容，用 `git diff HEAD` 看全部；
- `git log -S` 追查代码来源，`--graph` 看分支结构；
- 未推送前可用 `--amend`，已共享的提交不要改写历史。
