---
title: PR、Issue 与代码评审流程
summary: 'Pull Request 把分支改动变成可讨论、可检查、可回滚的合并单元。PR 要写清背景、改动与测试，关联 Issue；评审关注正确性、可读性、测试与安全；合并方式按团队规范选择 merge、squash 或 rebase。'
category: frontend
node: frontend-git-pr
order: 209
level: 进阶
tags: [Git, Pull Request, Issue, 代码评审, 协作]
updated: 2026-12-08
mindmap: git-pr.mindmap.json
terms: []
sources:
  - title: GitHub Docs · Pull requests
    url: https://docs.github.com/en/pull-requests
    note: PR 创建、评审、合并与分支清理流程。
  - title: GitHub Docs · Issues
    url: https://docs.github.com/en/issues
    note: Issue 的标签、里程碑与任务管理。
  - title: Google · Code Review Guidelines
    url: https://google.github.io/eng-practices/review/
    note: 代码评审的标准、关注点与沟通方式。
---

分支上的改动只有进入主干才算交付。PR（Pull Request）是交付的闸门：把改动摊开给团队看，跑自动化检查，讨论清楚再合并。

## PR 的完整流程

1. 从 `main` 拉出特性分支；
2. 小步提交并推送到远端；
3. 创建 PR，写清背景、改动与测试方式；
4. 触发 CI，检查 lint、测试与构建；
5. 至少一人评审，按意见修改；
6. 合并到 `main`，删除特性分支；
7. 自动部署或进入发布流程。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="PR 生命周期：特性分支提交、创建 PR、CI 检查、代码评审、合并主干、删除分支">
    <defs>
      <marker id="prArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">PR 把「写完了」变成「可合并」：检查、评审、合并三步不能省</text>
    <rect x="32" y="70" width="110" height="54" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="87" y="94" font-size="10.5" fill="var(--ink)" text-anchor="middle">特性分支</text>
    <text x="87" y="112" font-size="9.5" fill="var(--muted)" text-anchor="middle">小步提交</text>
    <rect x="166" y="70" width="110" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="221" y="94" font-size="10.5" fill="var(--ink)" text-anchor="middle">创建 PR</text>
    <text x="221" y="112" font-size="9.5" fill="var(--muted)" text-anchor="middle">描述 + 关联 issue</text>
    <rect x="300" y="70" width="110" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="355" y="94" font-size="10.5" fill="var(--ink)" text-anchor="middle">CI 检查</text>
    <text x="355" y="112" font-size="9.5" fill="var(--muted)" text-anchor="middle">lint / test / build</text>
    <rect x="434" y="70" width="110" height="54" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="489" y="94" font-size="10.5" fill="var(--ink)" text-anchor="middle">代码评审</text>
    <text x="489" y="112" font-size="9.5" fill="var(--muted)" text-anchor="middle">至少一人通过</text>
    <rect x="568" y="70" width="160" height="54" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="648" y="94" font-size="10.5" fill="var(--ink)" text-anchor="middle">合并 + 删除分支</text>
    <text x="648" y="112" font-size="9.5" fill="var(--muted)" text-anchor="middle">触发部署 / 发布</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="142" y1="97" x2="160" y2="97" marker-end="url(#prArrow)" />
      <line x1="276" y1="97" x2="294" y2="97" marker-end="url(#prArrow)" />
      <line x1="410" y1="97" x2="428" y2="97" marker-end="url(#prArrow)" />
      <line x1="544" y1="97" x2="562" y2="97" marker-end="url(#prArrow)" />
    </g>
    <rect x="32" y="160" width="336" height="112" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="184" font-size="11.5" fill="var(--ink)">PR 描述模板</text>
    <text x="48" y="208" font-size="10.5" fill="var(--muted)">背景：为什么做这个改动</text>
    <text x="48" y="230" font-size="10.5" fill="var(--muted)">改动：主要修改点与影响范围</text>
    <text x="48" y="252" font-size="10.5" fill="var(--muted)">验证：怎么测、截图、风险与回滚</text>
    <rect x="392" y="160" width="336" height="112" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="408" y="184" font-size="11.5" fill="var(--ink)">评审关注点</text>
    <text x="408" y="208" font-size="10.5" fill="var(--muted)">正确性：边界、异常、并发</text>
    <text x="408" y="230" font-size="10.5" fill="var(--muted)">可读性：命名、拆分、注释</text>
    <text x="408" y="252" font-size="10.5" fill="var(--muted)">测试与安全：覆盖、注入、权限</text>
  </svg>
  <figcaption>PR 的价值在于留下决策记录：为什么改、怎么验证、谁评审过，日后回溯都有依据。</figcaption>
</figure>

## 写清 PR 描述

模板至少包含：

- **背景**：关联的 Issue、用户问题、为什么要做；
- **改动**：主要修改点、影响范围、不做什么；
- **验证**：本地怎么测、自动化测试结果、截图或录屏；
- **风险**：兼容性、数据迁移、回滚方式。

描述写得清楚，评审者不用猜，沟通成本大幅下降。

## 代码评审关注什么

按优先级：

1. **正确性**：逻辑是否正确、边界与异常是否处理、并发是否安全；
2. **可维护性**：命名是否清晰、函数是否过长、重复代码能否抽取；
3. **测试**：新增行为是否有测试、测试是否覆盖边界；
4. **安全**：输入校验、权限检查、注入与敏感信息；
5. **性能**：明显的 N+1、无谓渲染、内存泄漏。

评审意见要具体：指出问题、说明原因、给出建议；对事不对人。作者按意见修改后回复，未采纳的意见要说明理由。

## 合并方式

| 方式 | 效果 | 适用 |
|---|---|---|
| Merge commit | 保留全部分支历史，生成合并提交 | 需要保留开发过程 |
| Squash merge | 把 PR 所有提交压成一个 | 提交较碎、希望主干整洁 |
| Rebase merge | 把提交逐个接到主干末尾 | 要求线性历史、提交质量高 |

团队选定一种默认方式并写进规范，避免主干历史风格混乱。

## Issue 管理

Issue 不只是「问题」，也可以承载需求、任务与讨论：

- 用标签区分 bug / feature / docs / question；
- 用里程碑归入版本；
- 用优先级标记紧急程度；
- 用 `Closes #123` 在 PR 合并时自动关闭；
- 定期整理过期 Issue，避免列表失控。

## 评审文化与效率

- 小 PR 更容易评审：控制在几百行以内；
- 先看描述与测试，再看实现；
- 自动化能检查的（格式、lint、类型）交给 CI，评审聚焦设计；
- 评审有时间预期，避免 PR 挂几天；
- 紧急修复可以走简化流程，但事后补评审记录。

## 小结

- PR 是交付闸门：描述、CI、评审、合并、删除分支；
- PR 描述写清背景、改动、验证与风险；
- 评审关注正确性、可维护性、测试、安全与性能；
- 合并方式按团队规范统一：merge、squash 或 rebase；
- Issue 用标签、里程碑与关联关闭管理，小 PR 提升评审效率。