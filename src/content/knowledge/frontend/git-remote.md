---
title: 远程协作：fetch、pull、push 与变基
summary: '远程协作围绕 fetch、pull、push 三个动作：fetch 只更新远程跟踪分支，pull 等于 fetch 加合并，push 把本地提交送到远端。合并与变基各有适用场景，已共享分支不要随意改写历史，强推要用 --force-with-lease。'
category: frontend
node: frontend-git-remote
order: 205
level: 进阶
tags: [Git, fetch, pull, push, rebase, 远程协作]
updated: 2026-12-08
mindmap: git-remote.mindmap.json
terms: []
sources:
  - title: Pro Git · 远程仓库
    url: https://git-scm.com/book/zh/v2/Git-基础-远程仓库的使用
    note: 远程仓库、跟踪分支与推送拉取。
  - title: Git · git-fetch
    url: https://git-scm.com/docs/git-fetch
    note: 远程跟踪分支与 fetch 的行为。
  - title: GitHub Docs · 同步远程仓库
    url: https://docs.github.com/en/get-started/using-git/syncing-your-fork
    note: fetch、pull 与变基的协作建议。
---

远程协作的冲突，多半来自「本地与远端各走各的」。先把 fetch、pull、push 的区别弄清，再决定合并还是变基，日常协作会顺很多。

## 三个动作

| 命令 | 作用 | 是否改本地分支 |
|---|---|---|
| `git fetch` | 下载远端新提交，更新远程跟踪分支 | 否 |
| `git pull` | fetch + merge（或 rebase） | 是 |
| `git push` | 上传本地提交到远端 | 否（改远端） |

`git fetch` 之后可以先用 `git log origin/main..main` 看本地领先哪些、`git log main..origin/main` 看远端领先哪些，再决定合并方式。

## 远程跟踪分支

`origin/main` 是远程跟踪分支，记录上次 fetch 时远端 main 的位置。它不是远端本身，只是本地的一份只读快照。

```bash
git remote -v                 # 查看远程地址
git fetch origin              # 更新所有远程跟踪分支
git switch -c fix/login origin/main  # 从远程分支创建本地分支
git branch -u origin/main     # 设置当前分支的上游
```

设置上游后，`git status` 会显示领先/落后多少提交，`git pull` / `git push` 可以省略远程名与分支名。

## pull：合并还是变基

`git pull` 默认是 fetch + merge，会产生合并提交。可以配置为 rebase：

```bash
git pull --rebase            # fetch 后把本地提交变基到远端最新
git config --global pull.rebase true
```

选择原则：

- **本地分支未推送、提交较多**：rebase 可以保持线性历史；
- **已推送或多人共享**：merge 更安全，避免改写别人的历史；
- **团队有统一规范**：按规范执行，别每个人一种风格。

## merge 与 rebase 的区别

- **merge**：保留分支历史，生成合并提交，两个父提交都在；
- **rebase**：把当前分支的提交逐个复制到目标分支末尾，历史变成一条直线，提交哈希会变。

rebase 让历史更好读，代价是改写提交。已经推送并被他人引用的分支不要 rebase，否则别人拉取会出现重复提交。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="远程协作模型：本地分支与远程跟踪分支通过 fetch、pull、push 同步，merge 保留分叉，rebase 拉直历史">
    <defs>
      <marker id="remoteArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">本地与远端各有一条历史，同步前先看清谁领先</text>
    <rect x="40" y="66" width="300" height="86" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="190" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">本地 main</text>
    <text x="190" y="114" font-size="10.5" fill="var(--muted)" text-anchor="middle">C1 → C2 → C3（本地新提交）</text>
    <text x="190" y="136" font-size="10" fill="var(--muted)" text-anchor="middle">git log origin/main..main</text>
    <rect x="420" y="66" width="300" height="86" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="570" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">origin/main</text>
    <text x="570" y="114" font-size="10.5" fill="var(--muted)" text-anchor="middle">C1 → C2 → C4（远端新提交）</text>
    <text x="570" y="136" font-size="10" fill="var(--muted)" text-anchor="middle">git log main..origin/main</text>
    <text x="40" y="190" font-size="12" fill="var(--ink)">同步方式</text>
    <text x="40" y="216" font-size="11" fill="var(--muted)">fetch：只更新 origin/main，不改本地分支</text>
    <text x="40" y="240" font-size="11" fill="var(--muted)">pull --merge：生成合并提交，保留两条历史</text>
    <text x="40" y="264" font-size="11" fill="var(--muted)">pull --rebase：把本地提交复制到 C4 之后，历史变直线</text>
    <text x="40" y="288" font-size="11" fill="var(--muted)">push：把本地提交送到远端，非快进会被拒绝</text>
    <line x1="340" y1="100" x2="414" y2="100" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#remoteArrow)" />
    <line x1="414" y1="126" x2="346" y2="126" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#remoteArrow)" />
  </svg>
  <figcaption>fetch 先看清差异，再选择 merge 或 rebase；已共享的提交不要 rebase，避免改写别人的历史。</figcaption>
</figure>

## push 与强推

```bash
git push                     # 推送当前分支到上游
git push -u origin feature   # 首次推送并设置上游
git push --force-with-lease  # 安全强推：远端没有别人新提交时才覆盖
```

`--force-with-lease` 比 `--force` 安全：如果远端在推送期间被他人更新，强推会被拒绝。即使如此，强推也只用于个人分支或团队明确约定的场景。

## 冲突处理

pull 或 merge 产生冲突时：

1. `git status` 查看冲突文件；
2. 打开文件解决 `<<<<<<<`、`=======`、`>>>>>>>` 标记；
3. `git add` 标记已解决；
4. `git commit` 完成合并，或 `git rebase --continue` 继续变基；
5. 想放弃时 `git merge --abort` 或 `git rebase --abort`。

## 协作习惯

- 每天开始工作前先 fetch，了解远端变化；
- 提交前先 pull --rebase（未推送的本地提交）；
- 推送前跑测试，避免把坏代码送上共享分支；
- 分支名与提交信息保持一致，方便他人理解；
- 强推前在群里说明，或改用新分支。

## 小结

- fetch 只更新远程跟踪分支，pull 等于 fetch 加合并，push 上传本地提交；
- 远程跟踪分支是本地快照，不是远端本身；
- 未推送的本地提交适合 rebase，已共享的历史适合 merge；
- 强推用 `--force-with-lease`，并在团队内提前说明；
- 冲突解决后要 add 标记，放弃时用 abort。