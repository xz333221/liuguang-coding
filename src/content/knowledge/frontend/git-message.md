---
title: 提交信息与 Change log 规范
summary: '提交信息是给未来的人看的变更说明。采用 Conventional Commits 格式：type(scope): subject 写清类型与一句话摘要，正文解释动机与影响，footer 标注破坏性变更与关联 issue。规范化的提交可以直接生成 Change log。'
category: frontend
node: frontend-git-message
order: 207
level: 入门
tags: [Git, Commit Message, Conventional Commits, Change log]
updated: 2026-12-08
mindmap: git-message.mindmap.json
terms: []
sources:
  - title: Conventional Commits
    url: https://www.conventionalcommits.org/zh-hans/
    note: 提交信息格式、类型与破坏性变更标注。
  - title: Keep a Changelog
    url: https://keepachangelog.com/zh-CN/1.1.0/
    note: 变更日志的组织方式与面向用户的写法。
  - title: Pro Git · 提交规范
    url: https://git-scm.com/book/zh/v2/Git-工具-使用-Git-调试
    note: 提交信息的组织与追溯用途。
---

「update」「fix bug」「改了一下」这类提交信息，三个月后连作者自己都看不懂。提交信息是代码变更的说明文档，写得好，排查、评审、发布都会省时间。

## 一条规范的提交长什么样

Conventional Commits 约定：

```text
type(scope): subject

body

footer
```

- **type**：变更类型，常用 feat、fix、docs、style、refactor、test、chore；
- **scope**：影响范围，可选，如 `auth`、`api`、`button`；
- **subject**：一句话摘要，祈使句、不超过 50 字、结尾不加句号；
- **body**：为什么改、改了什么、有什么影响；
- **footer**：破坏性变更 `BREAKING CHANGE:`、关联 issue `Closes #123`。

示例：

```text
feat(auth): 增加登录态过期自动刷新

原实现只在页面加载时校验一次登录态，长时间停留会突然退登录。
现在每 10 分钟检查一次，过期前静默刷新 token。

Closes #421
```

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="提交信息的结构：类型与摘要、正文、页脚三部分，类型决定语义与 Change log 分组">
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">一条提交信息分三段：摘要、正文、页脚</text>
    <rect x="52" y="66" width="656" height="48" rx="7" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" />
    <text x="68" y="96" font-size="12.5" fill="var(--ink)">feat(auth): 增加登录态过期自动刷新</text>
    <text x="600" y="96" font-size="10" fill="var(--muted)" text-anchor="end">type(scope): subject</text>
    <rect x="52" y="132" width="656" height="74" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="68" y="158" font-size="11.5" fill="var(--ink)">正文：为什么改、改了什么、影响范围</text>
    <text x="68" y="180" font-size="10.5" fill="var(--muted)">原实现只在页面加载时校验一次，长时间停留会突然退登录。</text>
    <text x="68" y="198" font-size="10.5" fill="var(--muted)">现在每 10 分钟检查一次，过期前静默刷新 token。</text>
    <rect x="52" y="224" width="656" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="68" y="244" font-size="11" fill="var(--ink)">页脚：BREAKING CHANGE / Closes #421 / 关联评审</text>
    <text x="68" y="262" font-size="10" fill="var(--muted)">破坏性变更必须单独标注，发布时据此升级主版本号。</text>
    <text x="32" y="290" font-size="10.5" fill="var(--muted)">type 决定 Change log 分组：feat 进「新功能」，fix 进「修复」，docs/chore 通常不展示。</text>
  </svg>
  <figcaption>摘要负责让人一眼看懂，正文负责解释动机，页脚负责关联 issue 与破坏性变更。</figcaption>
</figure>

## 常用 type

| type | 含义 | 是否进 Change log |
|---|---|---|
| feat | 新功能 | 是 |
| fix | 修复缺陷 | 是 |
| perf | 性能优化 | 是 |
| refactor | 重构，行为不变 | 可选 |
| docs | 文档 | 否 |
| test | 测试 | 否 |
| build / ci | 构建与 CI | 否 |
| chore | 杂项维护 | 否 |

类型不在多，关键是团队统一。提交前用 `commitlint` 校验，格式不对直接拒绝。

## 原子提交

一个提交只做一件事。好处：

- 回滚时只回滚目标改动；
- 评审时更容易理解；
- 出问题时用 `git bisect` 能精确定位。

把「改功能 + 升级依赖 + 格式化整个文件」混在一个提交里，排查成本会成倍增加。用 `git add -p` 把同一文件的不同改动拆开暂存。

## 提交信息与 Change log

规范化的提交可以自动生成 Change log：

```bash
npx standard-version        # 根据提交生成 CHANGELOG 与版本号
npx changeset version       # Changesets 工作流
```

Change log 面向用户，按版本分组，写清新功能、修复、破坏性变更与升级步骤。内部琐碎提交不必展示。

## 常见错误

- 摘要写「update」，没有信息量；
- 一个提交包含多个主题；
- 正文只描述「改了什么」，不写「为什么」；
- 破坏性变更没有标注，升级时踩坑；
- 提交信息用中文与英文混写且无统一规范。

## 小结

- 提交信息按 type(scope): subject 写摘要，正文解释动机，footer 关联 issue；
- type 决定 Change log 分组，团队要统一并用工具校验；
- 一个提交只做一件事，用 add -p 拆分；
- 破坏性变更必须标注 BREAKING CHANGE；
- 规范提交可以自动生成 Change log，减少手工维护。