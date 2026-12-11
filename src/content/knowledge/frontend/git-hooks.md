---
title: Git 钩子与 GitHub Actions 持续集成
summary: 'Git 钩子在关键动作前后自动执行脚本：pre-commit 做格式化与 lint，commit-msg 校验提交信息，pre-push 跑测试。GitHub Actions 在远端执行完整 CI：安装依赖、lint、测试、构建与部署，两者配合把质量问题挡在合并之前。'
category: collab
node: collab-git-hooks
order: 208
level: 进阶
tags: [Git, Hooks, Husky, GitHub Actions, CI]
updated: 2026-12-08
mindmap: git-hooks.mindmap.json
terms: ['ci']
sources:
  - title: Git · Customizing Git Hooks
    url: https://git-scm.com/book/zh/v2/Git-自定义-Git-Git-钩子
    note: pre-commit、commit-msg、pre-push 等钩子的执行时机。
  - title: GitHub Docs · Actions
    url: https://docs.github.com/en/actions
    note: workflow 语法、触发条件、缓存与矩阵构建。
  - title: Husky · Docs
    url: https://typicode.github.io/husky/
    note: 在项目中管理 Git 钩子的工具。
---

本地靠自觉执行 lint 与测试并不可靠。钩子把检查自动化：提交前格式化，提交信息不合规直接拒绝，推送前跑测试；远端再由 CI 做完整验证。两层配合，坏代码很难进主干。

## 常用钩子

| 钩子 | 触发时机 | 典型用途 |
|---|---|---|
| pre-commit | 执行 git commit 前 | 格式化、lint、检查调试代码 |
| commit-msg | 编辑完提交信息后 | 校验 Conventional Commits 格式 |
| pre-push | 推送前 | 跑单元测试、类型检查 |
| post-merge | 合并完成后 | 自动安装依赖、更新子模块 |
| post-checkout | 切换分支后 | 清理构建缓存 |

钩子存放在 `.git/hooks/`，默认不随仓库分发。团队协作要用 Husky 之类工具把钩子纳入版本管理。

## 用 Husky 管理钩子

```bash
npm install -D husky lint-staged
npx husky init
```

`.husky/pre-commit`：

```bash
npx lint-staged
```

`package.json` 配置 lint-staged，只检查暂存文件：

```json
{
  "lint-staged": {
    "*.{js,ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{css,md}": ["prettier --write"]
  }
}
```

只处理暂存文件，速度快，也不会把无关文件的格式改动带进提交。

commit-msg 钩子配合 commitlint：

```bash
echo 'npx commitlint --edit "$1"' > .husky/commit-msg
```

## GitHub Actions

远端 CI 用 workflow 文件描述，放在 `.github/workflows/ci.yml`：

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

要点：

- `on` 决定触发事件，PR 与主干推送都要跑；
- `cache: npm` 缓存依赖，缩短构建时间；
- 步骤失败即中止，PR 显示红叉；
- 生产部署单独 workflow，用环境与审批控制。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="本地钩子与远端 CI 的分工：pre-commit 格式化、commit-msg 校验、pre-push 测试，推送后 GitHub Actions 执行完整流水线">
    <defs>
      <marker id="hookArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">本地钩子挡第一道，远端 CI 做完整验证</text>
    <text x="32" y="64" font-size="12" fill="var(--ink)">本地</text>
    <rect x="32" y="76" width="150" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="107" y="100" font-size="11" fill="var(--ink)" text-anchor="middle">pre-commit</text>
    <text x="107" y="118" font-size="9.5" fill="var(--muted)" text-anchor="middle">format + lint</text>
    <rect x="212" y="76" width="150" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="287" y="100" font-size="11" fill="var(--ink)" text-anchor="middle">commit-msg</text>
    <text x="287" y="118" font-size="9.5" fill="var(--muted)" text-anchor="middle">校验提交信息</text>
    <rect x="392" y="76" width="150" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="467" y="100" font-size="11" fill="var(--ink)" text-anchor="middle">pre-push</text>
    <text x="467" y="118" font-size="9.5" fill="var(--muted)" text-anchor="middle">单元测试 / 类型检查</text>
    <text x="32" y="180" font-size="12" fill="var(--ink)">远端</text>
    <rect x="392" y="164" width="150" height="56" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="467" y="188" font-size="11" fill="var(--ink)" text-anchor="middle">GitHub Actions</text>
    <text x="467" y="206" font-size="9.5" fill="var(--muted)" text-anchor="middle">lint + test + build</text>
    <rect x="582" y="164" width="146" height="56" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="655" y="188" font-size="11" fill="var(--ink)" text-anchor="middle">部署 / 发布</text>
    <text x="655" y="206" font-size="9.5" fill="var(--muted)" text-anchor="middle">按环境审批</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="182" y1="104" x2="206" y2="104" marker-end="url(#hookArrow)" />
      <line x1="362" y1="104" x2="386" y2="104" marker-end="url(#hookArrow)" />
      <line x1="467" y1="132" x2="467" y2="158" marker-end="url(#hookArrow)" />
      <line x1="542" y1="192" x2="576" y2="192" marker-end="url(#hookArrow)" />
    </g>
    <text x="32" y="256" font-size="11" fill="var(--muted)">钩子能被 --no-verify 跳过，因此远端 CI 才是必须通过的关口。</text>
    <text x="32" y="280" font-size="11" fill="var(--muted)">主干保护规则要求 CI 通过且有人评审，才能合并 PR。</text>
  </svg>
  <figcaption>本地钩子追求快，只检查暂存文件；远端 CI 追求全，覆盖测试、构建与部署前检查。</figcaption>
</figure>

## 常见问题

- **钩子没生效**：确认已执行 husky init、`.husky` 目录已提交、Git 版本支持 core.hooksPath；
- **pre-commit 太慢**：只对暂存文件跑 lint-staged，重型测试放 pre-push 或 CI；
- **CI 与本地结果不一致**：统一 Node 版本与锁文件，使用 `npm ci` 而非 `npm install`；
- **密钥泄露**：workflow 中用 Secrets，不把密钥写进仓库；
- **缓存失效**：锁文件变化时缓存 key 要更新。

## 小结

- 钩子把格式化、提交信息校验与测试自动化到本地流程；
- Husky + lint-staged 只处理暂存文件，速度快；
- GitHub Actions 在远端执行 lint、测试、构建与部署；
- 本地钩子可以被跳过，主干保护与 CI 才是最终关口；
- 统一版本与锁文件，避免本地与 CI 结果不一致。
