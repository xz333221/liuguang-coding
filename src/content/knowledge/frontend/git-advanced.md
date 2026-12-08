---
title: 进阶操作：cherry-pick、rebase 与 bisect
summary: 'cherry-pick 把指定提交复制到当前分支，适合挑拣修复；交互式 rebase 可以合并、重排、改写提交，适合整理本地历史；bisect 用二分法定位引入问题的提交，适合排查回归。三者都会改写或检查历史，使用前要明确边界。'
category: frontend
node: frontend-git-advanced
order: 206
level: 深入
tags: [Git, cherry-pick, rebase, bisect, 提交整理]
updated: 2026-12-08
mindmap: git-advanced.mindmap.json
terms: []
sources:
  - title: Pro Git · 重写历史
    url: https://git-scm.com/book/zh/v2/Git-工具-重写历史
    note: 交互式 rebase 与提交整理。
  - title: Git · git-cherry-pick
    url: https://git-scm.com/docs/git-cherry-pick
    note: 挑选提交到当前分支的行为与冲突处理。
  - title: Git · git-bisect
    url: https://git-scm.com/docs/git-bisect
    note: 二分查找引入问题的提交。
---

日常提交之外，Git 还有几件「精确手术」的工具：挑一个提交、整理一串提交、定位是哪次提交引入的 bug。用对了能省大量时间，用错了会制造重复提交与历史混乱。

## cherry-pick：挑一个提交

把某个分支上的指定提交复制到当前分支：

```bash
git switch main
git cherry-pick a1b2c3d          # 复制单个提交
git cherry-pick a1b2c3d..f4e5d6c # 复制一段提交（左开右闭）
git cherry-pick -x a1b2c3d       # 在提交信息里记录来源
```

适合把修复提交从发布分支挑回主干，或从主干挑到维护分支。cherry-pick 会生成新的提交哈希，原提交仍在原分支，同一改动可能出现两次。

冲突处理与 merge 类似：解决后用 `git add` 标记，`git cherry-pick --continue` 继续；放弃用 `--abort`。

## 交互式 rebase：整理本地提交

```bash
git rebase -i HEAD~5
```

编辑器会列出最近 5 个提交，每行前的命令决定如何处理：

| 命令 | 作用 |
|---|---|
| pick | 保留提交 |
| reword | 修改提交信息 |
| edit | 暂停修改该提交内容 |
| squash | 合并到上一个提交，保留信息 |
| fixup | 合并到上一个提交，丢弃信息 |
| drop | 删除提交 |
| 调整行顺序 | 重排提交 |

常见用途：把「调试日志」「修正拼写」几个碎提交合并成一个有意义的提交；把提交顺序调整成逻辑顺序；删除误提交。

rebase 会改写提交哈希。已经推送到共享分支的提交不要交互式 rebase，除非团队明确同意并统一强推。

## rebase 的原理

rebase 找到当前分支与目标分支的共同祖先，把当前分支上的提交逐个「复制」到目标分支末尾：

```text
      A---B---C  feature
     /
D---E---F  main

rebase 到 main 后：

              A'--B'--C'  feature
             /
D---E---F  main
```

A、B、C 的内容被重新应用到 F 之后，变成 A'、B'、C' 三个新提交。原提交仍可通过 reflog 找回，但分支上看到的是新历史。

## bisect：二分定位

线上出现回归，但不知道是哪次提交引入的：

```bash
git bisect start
git bisect bad                 # 当前版本有问题
git bisect good v1.2.0         # 已知正常的版本
# Git 自动切到中间提交，运行测试后标记
git bisect good                # 该提交正常
git bisect bad                 # 该提交有问题
# 重复直到定位
git bisect reset               # 结束并回到原分支
```

提交多时，二分能把线性排查变成对数级。可以写脚本自动跑测试：

```bash
git bisect run npm test
```

`git bisect run` 会根据脚本退出码自动标记 good / bad，适合有稳定测试的项目。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="三种进阶操作：cherry-pick 复制单个提交，rebase 把提交复制到目标分支末尾，bisect 二分定位问题提交">
    <defs>
      <marker id="advArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">三种精确操作：挑提交、整理提交、定位提交</text>
    <text x="32" y="66" font-size="12" fill="var(--ink)">cherry-pick</text>
    <rect x="140" y="50" width="90" height="34" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="185" y="72" font-size="10.5" fill="var(--ink)" text-anchor="middle">C1</text>
    <rect x="250" y="50" width="90" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="295" y="72" font-size="10.5" fill="var(--ink)" text-anchor="middle">C2</text>
    <rect x="360" y="50" width="90" height="34" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="405" y="72" font-size="10.5" fill="var(--ink)" text-anchor="middle">C3</text>
    <rect x="250" y="102" width="90" height="34" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="295" y="124" font-size="10.5" fill="var(--ink)" text-anchor="middle">C2'</text>
    <line x1="295" y1="84" x2="295" y2="96" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#advArrow)" />
    <text x="470" y="122" font-size="10.5" fill="var(--muted)">把 C2 复制到当前分支</text>
    <text x="32" y="176" font-size="12" fill="var(--ink)">rebase</text>
    <rect x="140" y="160" width="80" height="30" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="180" y="180" font-size="10" fill="var(--ink)" text-anchor="middle">E</text>
    <rect x="240" y="160" width="80" height="30" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="280" y="180" font-size="10" fill="var(--ink)" text-anchor="middle">F</text>
    <rect x="340" y="160" width="80" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="380" y="180" font-size="10" fill="var(--ink)" text-anchor="middle">A'</text>
    <rect x="440" y="160" width="80" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="480" y="180" font-size="10" fill="var(--ink)" text-anchor="middle">B'</text>
    <rect x="540" y="160" width="80" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="580" y="180" font-size="10" fill="var(--ink)" text-anchor="middle">C'</text>
    <text x="32" y="234" font-size="12" fill="var(--ink)">bisect</text>
    <line x1="140" y1="226" x2="680" y2="226" stroke="var(--line-strong)" stroke-width="1.2" />
    <circle cx="140" cy="226" r="6" fill="var(--accent)" />
    <circle cx="410" cy="226" r="6" fill="var(--muted)" />
    <circle cx="680" cy="226" r="6" fill="var(--wrong)" />
    <text x="140" y="250" font-size="10" fill="var(--muted)" text-anchor="middle">good</text>
    <text x="410" y="250" font-size="10" fill="var(--muted)" text-anchor="middle">mid</text>
    <text x="680" y="250" font-size="10" fill="var(--muted)" text-anchor="middle">bad</text>
    <text x="32" y="292" font-size="11" fill="var(--muted)">三者都会改变或检查历史：cherry-pick 与 rebase 改写哈希，bisect 只读不写，结束后 reset 回原处。</text>
  </svg>
  <figcaption>cherry-pick 精确复制提交，rebase 整理本地历史，bisect 用二分法定位回归来源。</figcaption>
</figure>

## 使用边界

- cherry-pick 会让同一改动在不同分支出现多个哈希，后续合并可能重复冲突；
- 交互式 rebase 只适合本地未推送的提交；
- bisect 要求有可重复的测试，否则 good/bad 判断不可靠；
- 任何改写历史的操作前，先建备份分支或确认 reflog 可用。

## 小结

- cherry-pick 用于挑拣单个或一段提交，冲突处理与 merge 类似；
- 交互式 rebase 可以合并、重排、改写本地提交；
- rebase 把提交复制到目标分支末尾，哈希会变化；
- bisect 用二分法定位引入问题的提交，可配合 `git bisect run` 自动化；
- 改写历史前先确认是否已共享，并保留备份。