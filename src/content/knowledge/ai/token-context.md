---
title: Token、上下文与成本
summary: 'token 是模型读写与计费的基本单位，上下文窗口是输入与输出的总预算。system 提示、示例、历史消息都会占用窗口，超出后要截断、摘要或检索；成本由输入、输出与缓存命中共同决定。'
category: ai
node: ai-token-context
order: 2
level: 入门
tags: [Token, 上下文窗口, 成本, Prompt Cache, 计费]
updated: 2026-12-08
mindmap: token-context.mindmap.json
terms: []
sources:
  - title: OpenAI · Pricing
    url: https://openai.com/api/pricing/
    note: 输入、输出、缓存输入与批处理的价格结构。
  - title: Anthropic · Pricing
    url: https://www.anthropic.com/pricing
    note: 各模型的上下文窗口与 token 计费方式。
  - title: Google · Gemini API · Tokens
    url: https://ai.google.dev/gemini-api/docs/tokens
    note: token 计数、上下文窗口与长文本处理说明。
---

同样一句需求，有人一次调用花几分钱，有人花几块钱，差别往往在 token 预算管理。这一篇把 token、上下文窗口和成本三件事拆开讲，给出可以落地的估算与优化方法。

## token 不等于字

token 是 tokenizer 切出来的最小单位。英文里一个 token 大约是 4 个字符，中文里一个汉字大约占 1 到 2 个 token，代码和符号的密度更高。不同模型的词表不同，同一段文本的 token 数会有差异。

估算公式可以记成：

```text
输入 token ≈ 文本字符数 ÷ 3.5（英文）或 ÷ 1.8（中文）
输出 token ≈ 预期字符数 ÷ 1.8（中文）或 ÷ 3.5（英文）
```

这些数字只用于容量规划。正式计费以服务商返回的 usage 字段为准，工程里要把每次调用的 prompt_tokens、completion_tokens、cached_tokens 记录下来。

## 上下文窗口是一份总预算

上下文窗口（context window）指模型一次能处理的最大 token 数，输入与输出共用这份预算：

```text
system 提示 + few-shot 示例 + 对话历史 + 当前问题 + 输出预留 ≤ 窗口上限
```

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 270" role="img" aria-label="上下文窗口的预算分配：system 提示、示例、对话历史、当前问题与输出预留共同占用窗口上限">
    <rect x="6" y="6" width="748" height="258" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">上下文窗口 = 输入 token + 输出 token 的总预算</text>
    <rect x="32" y="76" width="168" height="76" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <rect x="200" y="76" width="126" height="76" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="326" y="76" width="196" height="76" rx="6" fill="var(--canvas)" stroke="var(--line-strong)" />
    <rect x="522" y="76" width="104" height="76" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="626" y="76" width="102" height="76" rx="6" fill="var(--wrong)" fill-opacity="0.16" stroke="var(--wrong)" stroke-dasharray="5 4" />
    <g font-size="11.5" fill="var(--ink)" text-anchor="middle">
      <text x="116" y="108">System</text>
      <text x="116" y="128">角色与规则</text>
      <text x="263" y="108">Few-shot</text>
      <text x="263" y="128">示例</text>
      <text x="424" y="108">对话历史</text>
      <text x="424" y="128">越聊越长</text>
      <text x="574" y="108">当前问题</text>
      <text x="574" y="128">本轮输入</text>
      <text x="677" y="108">输出预留</text>
      <text x="677" y="128">max_tokens</text>
    </g>
    <line x1="32" y1="166" x2="728" y2="166" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 4" />
    <text x="32" y="190" font-size="11.5" fill="var(--muted)">窗口上限固定；system 与示例是固定开销，历史越长，留给当前问题与输出的空间越小。</text>
    <text x="32" y="216" font-size="11.5" fill="var(--muted)">超出预算时：保留 system + 最近 N 轮 + 检索到的相关片段，其余摘要或丢弃。</text>
    <text x="32" y="242" font-size="11.5" fill="var(--muted)">输出预留要给足，否则回答会被截断；max_tokens 同时也是成本上限。</text>
  </svg>
  <figcaption>把上下文当成一份固定预算来分配：system 和示例不能省，历史和输出要动态取舍。</figcaption>
</figure>

把历史或文档调大，看预算条怎么被撑破、超出的部分从哪里开始算；窗口上限一改，能放下的量立刻不同。

```sim context-window
{ "window": 8192, "system": 900, "history": 2600, "doc": 1800, "output": 1024 }
```

下面那句当前问题按 1.8 字符一个 token 估算，和文章里的口径一致；其余各项由滑杆直接给。

很多「模型忘了前面说的话」的问题，根源在历史被截断或摘要丢失。工程上要在每次调用前显式构造消息列表，控制保留轮数与摘要策略，不要将整段聊天记录直接拼接。

## 超出窗口的四种处理

| 方法 | 做法 | 适用 |
|---|---|---|
| 截断 | 只保留 system 与最近 N 轮 | 闲聊、短任务 |
| 摘要 | 把旧历史压缩成一段摘要 | 长对话、客服 |
| 检索 | 按当前问题检索相关文档片段再放入 | 知识库问答、文档分析 |
| 分段 | 把长文档切成多段分别处理，再汇总 | 长文总结、批量抽取 |

四种方法可以组合：检索命中片段 + 最近对话摘要 + system 规则，通常比单纯放大窗口更省钱也更稳。

## 成本由三部分构成

1. **输入 token**：system、示例、历史、检索片段都算。单价通常低于输出，但量大。
2. **输出 token**：逐 token 生成，单价通常显著高于输入，长回答成本增长快。
3. **缓存与批处理**：部分服务商支持 prompt caching（相同前缀命中缓存时按折扣计费）与 batch API（离线批量任务折扣）。固定不变的 system 与示例适合放在缓存前缀里。

不同模型、不同服务商的价格差异很大，且会调整。工程里应把价格做成配置，按「每千次请求成本」核算，不要把单价硬编码在代码里。

## 成本优化清单

- **精简 system 与示例**：删掉重复说明，示例从 10 条减到 3 条往往不降效果；
- **限制输出长度**：给 max_tokens，要求结构化短输出；
- **模型分级**：简单分类、抽取用轻量模型，复杂推理再用旗舰模型；
- **利用缓存**：把稳定前缀（系统规则、知识背景）放在前面，命中 prompt cache；
- **压缩历史**：超过 N 轮做摘要，避免聊天记录无限增长；
- **批处理**：离线任务走 batch 接口，避开实时价格；
- **观测**：记录每次调用的 token 与费用，按功能维度出报表。

## 上下文越大越好吗

窗口变大解决的是「能不能放进去」，并没有解决「模型会不会用」。长上下文中段的信息容易被忽略（常说的 lost in the middle），同时注意力计算与费用都会上升，首 token 延迟也会变长。

实践中的顺序是：先做检索与摘要，把真正相关的信息放在前面和结尾；确实需要全量长文时再使用大窗口模型，并做分段核对。

## 小结

- token 是模型读写与计费的单位，中文估算可按 1.8 字符一个 token 粗算；
- 上下文窗口是输入加输出的总预算，system、示例、历史、当前问题、输出预留都要算；
- 超出窗口用截断、摘要、检索、分段四种手段组合处理；
- 成本由输入、输出、缓存与批处理共同决定，优化从精简提示、限制输出、模型分级开始；
- 大窗口不等于好效果，信息的位置与相关性更重要。