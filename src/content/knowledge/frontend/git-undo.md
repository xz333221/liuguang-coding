---
title: 撤销操作：reset、revert、restore 与 checkout
summary: '撤销先分清改动在哪一层：工作区用 restore，暂存区用 restore --staged，本地提交用 reset，已推送的提交用 revert。reset 的三种模式决定是否保留暂存与工作区，reflog 是误操作后的最后一道保险。'
category: frontend
node: frontend-git-undo
order: 204
level: 进阶
tags: [Git, reset, revert, restore, reflog]
updated: 2026-12-08
mindmap: git-undo.mindmap.json
terms: []
sources:
  - title: Pro Git · 撤消操作
    url: https://git-scm.com/book/zh/v2/Git-基础-撤消操作
    note: 修改提交、取消暂存与恢复文件的方法。
  - title: Git · git-reset
    url: https://git-scm.com/docs/git-reset
    note: soft、mixed、hard 三种模式的行为差异。
  - title: Git · git-revert
    url: https://git-scm.com/docs/git-revert
    note: 生成反向提交以撤销已发布变更。
---

撤销是 Git 最容易出事的地方：有人一个 `reset --hard` 丢了半天工作，有人把已推送的提交 reset 掉导致同事历史错乱。核心原则是先判断改动处在哪一层，再选对应命令。

## 先分清要撤销什么

| 状态 | 想撤销什么 | 命令 |
|---|---|---|
| 工作区改动未暂存 | 丢弃文件修改 | `git restore file` |
| 已 add 未 commit | 取消暂存 | `git restore --staged file` |
| 已 commit 未 push | 修改提交或回退 | `git reset` / `git commit --amend` |
| 已 push | 安全撤销 | `git revert` |
| 误删分支或提交 | 找回 | `git reflog` |

## restore：管工作区与暂存区

```bash
git restore src/app.ts            # 丢弃工作区修改，回到暂存区版本
git restore --staged src/app.ts   # 取消暂存，改动保留在工作区
git restore --source=HEAD~2 src/app.ts  # 恢复到两次提交前的版本
```

`git restore` 是较新的命令，替代了旧版 `git checkout -- file`。语义更清晰：不带 `--staged` 管工作区，带 `--staged` 管暂存区。

## reset：移动分支指针

`git reset` 把当前分支指针移到指定提交，三种模式决定另外两个区域跟不跟着变：

| 模式 | 分支指针 | 暂存区 | 工作区 | 适用 |
|---|---|---|---|---|
| `--soft` | 移动 | 不变 | 不变 | 把提交退回暂存区，重新组织提交 |
| `--mixed`（默认） | 移动 | 重置 | 不变 | 取消提交与暂存，改动留在工作区 |
| `--hard` | 移动 | 重置 | 重置 | 彻底丢弃，危险 |

```bash
git reset --soft HEAD~1   # 撤销最近一次提交，改动回到暂存区
git reset HEAD~1          # 撤销提交与暂存，改动回到工作区
git reset --hard HEAD~1   # 丢弃最近一次提交与所有改动
```

`--hard` 前先确认没有未提交的工作，必要时先 `git stash` 或建临时分支备份。

## revert：生成反向提交

已推送到共享分支的提交不要用 reset 改写历史。`git revert` 生成一个反向提交，抵消目标提交的改动，历史继续向前：

```bash
git revert <commit>            # 撤销某次提交
git revert -m 1 <merge-commit> # 撤销合并提交，保留第一父分支
```

revert 可以安全推送，不会影响其他人的历史。撤销合并提交时要指定保留哪个父分支，通常用 `-m 1`。

## checkout 的旧用法

`git checkout` 历史上同时承担切换分支与恢复文件两种职责，容易误用。新版拆成两个命令：

- `git switch branch`：切换分支；
- `git restore file`：恢复文件。

旧脚本里仍可能看到 `git checkout -- file` 与 `git checkout -b branch`，理解即可，新代码优先用 switch / restore。

## reflog：误操作的保险

HEAD 每次移动都会记入 reflog，包括 reset、rebase、checkout 等操作：

```bash
git reflog                 # 查看 HEAD 移动历史
git reset --hard HEAD@{2}  # 回到两次移动前的状态
git branch rescue HEAD@{2} # 从旧位置建分支找回
```

reflog 默认保留 90 天。误删分支或 reset 错位置时，先查 reflog，再建分支或 reset 回去。它是本地记录，不会随 push 同步。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="撤销命令与三个区域的关系：restore 管工作区与暂存区，reset 移动分支指针，revert 生成反向提交">
    <defs>
      <marker id="undoArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">先看改动在哪一层，再选撤销命令</text>
    <rect x="36" y="72" width="150" height="90" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="111" y="102" font-size="12" fill="var(--ink)" text-anchor="middle">工作区</text>
    <text x="111" y="124" font-size="10.5" fill="var(--muted)" text-anchor="middle">未暂存修改</text>
    <rect x="230" y="72" width="150" height="90" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="305" y="102" font-size="12" fill="var(--ink)" text-anchor="middle">暂存区</text>
    <text x="305" y="124" font-size="10.5" fill="var(--muted)" text-anchor="middle">已 add</text>
    <rect x="424" y="72" width="150" height="90" rx="9" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="499" y="102" font-size="12" fill="var(--ink)" text-anchor="middle">本地提交</text>
    <text x="499" y="124" font-size="10.5" fill="var(--muted)" text-anchor="middle">已 commit</text>
    <rect x="618" y="72" width="110" height="90" rx="9" fill="var(--canvas)" stroke="var(--line)" />
    <text x="673" y="102" font-size="12" fill="var(--ink)" text-anchor="middle">远程</text>
    <text x="673" y="124" font-size="10.5" fill="var(--muted)" text-anchor="middle">已 push</text>
    <text x="111" y="196" font-size="11" fill="var(--accent)" text-anchor="middle">git restore</text>
    <text x="305" y="196" font-size="11" fill="var(--accent)" text-anchor="middle">restore --staged</text>
    <text x="499" y="196" font-size="11" fill="var(--accent)" text-anchor="middle">git reset</text>
    <text x="673" y="196" font-size="11" fill="var(--wrong)" text-anchor="middle">git revert</text>
    <g stroke="var(--accent)" stroke-width="1.3">
      <line x1="186" y1="117" x2="224" y2="117" marker-end="url(#undoArrow)" />
      <line x1="380" y1="117" x2="418" y2="117" marker-end="url(#undoArrow)" />
      <line x1="574" y1="117" x2="612" y2="117" marker-end="url(#undoArrow)" />
    </g>
    <text x="32" y="248" font-size="11.5" fill="var(--muted)">reset --soft 只移动指针；--mixed 连暂存区一起重置；--hard 连工作区一起清空。</text>
    <text x="32" y="272" font-size="11.5" fill="var(--muted)">已推送的提交用 revert 生成反向提交，不改写历史；误操作后用 git reflog 找回。</text>
    <text x="32" y="296" font-size="11.5" fill="var(--muted)">执行 reset --hard 前先 git stash 或建临时分支，给自己留后路。</text>
  </svg>
  <figcaption>撤销命令各管一层：restore 管文件与暂存区，reset 管本地提交，revert 管已推送提交，reflog 兜底。</figcaption>
</figure>

## 常见事故与处理

- **reset --hard 丢工作**：先 `git reflog` 找操作前的 HEAD，再建分支恢复；
- **rebase 后同事历史错乱**：已共享分支的 rebase 要团队约定，确认后再强推；
- **撤销合并提交冲突**：用 `git revert -m 1`，并评估后续合并的影响；
- **误删分支**：`git reflog` 找到分支末端的提交，`git branch name <sha>` 恢复。

## 小结

- 撤销先判断改动在哪一层：工作区、暂存区、本地提交还是已推送；
- `git restore` 管文件，`git reset` 管本地提交，`git revert` 管共享历史；
- reset 三种模式依次影响指针、暂存区与工作区；
- `--hard` 前先 stash 或建备份分支；
- `git reflog` 是找回误操作的本地保险。