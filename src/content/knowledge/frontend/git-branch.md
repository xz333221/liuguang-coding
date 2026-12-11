---
title: 分支策略：主干开发与特性分支
summary: '分支是指向提交的可移动指针，创建与切换的成本极低。团队要选一套分支模型：Git Flow 适合版本化发布，GitHub Flow 适合持续部署，trunk-based 适合高频集成。核心是短分支、小提交、保护主干与清晰的合并规则。'
category: collab
node: collab-git-branch
order: 203
level: 进阶
tags: [Git, 分支策略, Git Flow, GitHub Flow, trunk-based]
updated: 2026-12-08
mindmap: git-branch.mindmap.json
terms: []
sources:
  - title: Pro Git · 分支
    url: https://git-scm.com/book/zh/v2/Git-分支-分支简介
    note: 分支指针、合并与快进合并的原理。
  - title: GitHub Docs · GitHub flow
    url: https://docs.github.com/en/get-started/using-github/github-flow
    note: 基于分支与 PR 的轻量协作流程。
  - title: Trunk Based Development
    url: https://trunkbaseddevelopment.com/
    note: 主干开发、短生命周期分支与发布策略。
---

分支用错，团队每天都在解冲突；分支用对，发布节奏会顺很多。Git 的分支成本很低，但「低成本」不等于「随便建」，团队需要一套明确的分支模型。

## 分支与合并的机制

创建分支就是新建一个指向当前提交的指针，切换分支就是移动 HEAD。两种合并方式：

- **快进合并（fast-forward）**：目标分支没有新提交，直接把指针前移，不产生合并提交；
- **三方合并（three-way merge）**：两个分支各有新提交，找到共同祖先，合并双方改动并生成一个合并提交。

冲突发生在同一文件的同一区域被两边修改时。解决冲突后 `git add` 标记已解决，再 `git commit` 完成合并。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="特性分支从 main 分叉，提交若干次后合并回 main，生成合并提交">
    <defs>
      <marker id="branchArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">特性分支从 main 拉出，完成后合并回 main</text>
    <rect x="40" y="80" width="100" height="54" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="90" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">C1</text>
    <rect x="190" y="80" width="100" height="54" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="240" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">C2</text>
    <rect x="340" y="80" width="100" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="390" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">C4</text>
    <rect x="490" y="80" width="100" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="540" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">C5</text>
    <rect x="340" y="206" width="100" height="54" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="390" y="238" font-size="11" fill="var(--ink)" text-anchor="middle">C3</text>
    <rect x="640" y="80" width="100" height="54" rx="7" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="690" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">M</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="140" y1="107" x2="184" y2="107" marker-end="url(#branchArrow)" />
      <line x1="290" y1="107" x2="334" y2="107" marker-end="url(#branchArrow)" />
      <line x1="440" y1="107" x2="484" y2="107" marker-end="url(#branchArrow)" />
      <line x1="240" y1="134" x2="334" y2="220" marker-end="url(#branchArrow)" />
      <line x1="440" y1="234" x2="634" y2="120" marker-end="url(#branchArrow)" />
      <line x1="590" y1="107" x2="634" y2="107" marker-end="url(#branchArrow)" />
    </g>
    <text x="90" y="62" font-size="10.5" fill="var(--muted)" text-anchor="middle">main</text>
    <text x="390" y="286" font-size="10.5" fill="var(--muted)" text-anchor="middle">feature/login</text>
    <text x="540" y="62" font-size="10.5" fill="var(--muted)" text-anchor="middle">main 继续前进</text>
    <text x="690" y="62" font-size="10.5" fill="var(--muted)" text-anchor="middle">合并提交</text>
    <text x="32" y="312" font-size="11" fill="var(--muted)">合并提交 M 有两个父提交：main 的 C5 与 feature 的 C3。</text>
  </svg>
  <figcaption>特性分支隔离开发，合并时把两条历史汇到一起；合并提交记录两个父提交。</figcaption>
</figure>

## 三种常见模型

切到三种模型，播放一遍看分支怎么长、在哪合并。

```sim git-flows
{ "model": "git-flow" }
```

### Git Flow

分支角色多：

- `main`：已发布版本；
- `develop`：集成分支；
- `feature/*`：功能开发；
- `release/*`：发布准备；
- `hotfix/*`：线上紧急修复。

适合有明确版本号、需要同时维护多个发布版本的产品。缺点是分支多、合并路径长，持续部署团队会觉得很重。

```mermaid
gitGraph
  commit id: "init"
  branch develop
  commit id: "D1"
  branch feature/login
  commit id: "F1"
  commit id: "F2"
  checkout develop
  merge feature/login id: "M1"
  branch release/1.0
  commit id: "R1"
  checkout main
  merge release/1.0 id: "M2" tag: "v1.0"
  checkout develop
  merge release/1.0 id: "M3"
  checkout main
  branch hotfix/1.0.1
  commit id: "H1"
  checkout main
  merge hotfix/1.0.1 id: "M4" tag: "v1.0.1"
  checkout develop
  merge hotfix/1.0.1 id: "M5"
```

### GitHub Flow

只保留 `main` 与短生命周期的特性分支：

1. 从 `main` 拉出 `feature/xxx`；
2. 提交并推送；
3. 开 Pull Request 评审；
4. 合并回 `main` 并部署。

流程简单，适合 Web 产品与持续部署。要求主干始终可发布，特性分支尽量在几天内合并。

```mermaid
gitGraph
  commit id: "init"
  branch feature/search
  commit id: "S1"
  commit id: "S2"
  checkout main
  merge feature/search id: "M1"
  commit id: "D1"
  branch feature/cart
  commit id: "C1"
  checkout main
  merge feature/cart id: "M2"
  commit id: "D2"
```

### Trunk-based

所有人直接向 `main`（或极短分支）提交，靠特性开关控制未完成功能是否对外可见。要求自动化测试与 CI 足够强，否则主干容易被破坏。

```mermaid
gitGraph
  commit id: "C1"
  commit id: "C2" tag: "v1.0"
  commit id: "C3"
  commit id: "C4" tag: "v1.1"
  commit id: "C5"
```

| 模型 | 分支数量 | 发布节奏 | 适用 |
|---|---|---|---|
| Git Flow | 多 | 版本化发布 | 客户端、SDK、多版本维护 |
| GitHub Flow | 少 | 持续部署 | Web 产品、SaaS |
| Trunk-based | 极少 | 高频集成 | 成熟工程团队 |

## 分支命名与生命周期

- `feature/订单导出`、`fix/登录过期`、`chore/升级依赖`；
- 分支名用小写英文与连字符，避免中文与空格；
- 特性分支一般不超过几天，长期分支要定期同步主干；
- 合并后删除远程分支，避免列表膨胀。

## 保护主干

无论选哪种模型，`main` 都要保护：

- 主干只接受 PR，不接受直接 push；
- CI（测试、构建、lint）是合入前提；
- 至少一人评审；
- 合并后自动部署或触发发布流程。

保护规则让「主干始终可用」成为团队共识，而不是靠个人自觉。

## 冲突处理

冲突并不可怕，可怕的是拖到最后一刻。减少冲突的做法：

- 小步提交、频繁同步主干；
- 一个分支只做一件事，减少与其他分支的重叠；
- 改动公共文件前先在群里同步；
- 合并前先 rebase 或 merge 主干，在本地解决冲突。

## 小结

- 分支是指针，创建与切换成本低；合并分快进与三方合并；
- Git Flow 适合版本化发布，GitHub Flow 适合持续部署，trunk-based 适合高频集成；
- 特性分支要短命、单一主题，命名清晰；
- 主干必须保护：PR、CI、评审、自动部署；
- 小步提交与频繁同步是减少冲突的根本办法。
