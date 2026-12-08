---
title: 幻觉与事实性
summary: '幻觉分事实错误、编造引用、逻辑不一致与过时信息四类，根源在生成目标、知识截止、上下文缺失与提示误导。缓解靠检索增强、引用约束、工具校验与拒答策略，产品上要展示来源并保留人工兜底。'
category: ai
node: ai-hallucination
order: 16
level: 进阶
tags: [幻觉, 事实性, 引用, RAG, 拒答]
updated: 2026-12-08
mindmap: hallucination.mindmap.json
terms: []
sources:
  - title: OpenAI · Why language models hallucinate
    url: https://openai.com/index/why-language-models-hallucinate/
    note: 语言模型幻觉的成因与评测分析。
  - title: Anthropic · Reduce hallucinations
    url: https://docs.anthropic.com/en/docs/test-and-evaluate/strengthen-guardrails/reduce-hallucinations
    note: 引用约束、拒答与检索增强的做法。
  - title: Google · Grounding with Google Search
    url: https://ai.google.dev/gemini-api/docs/grounding
    note: 用检索与来源标注提升事实性。
---

模型编造一个不存在的 API、引用一篇查不到的论文、把 2023 年的价格说成当前价格，这些都属于幻觉。它来自生成机制本身，属于固有产物：模型被训练成给出流畅的下一 token，正确与流畅并不总是一致。

## 四类幻觉

| 类型 | 表现 | 例子 |
|---|---|---|
| 事实错误 | 人物、时间、数字说错 | 把作者写成另一个人 |
| 编造引用 | 虚构论文、链接、法条 | 给出不存在的 DOI |
| 逻辑不一致 | 前后矛盾、推导跳步 | 同一段里两种结论 |
| 过时信息 | 用旧知识回答新问题 | 报价、版本号、政策 |

不同类型要用不同手段处理。事实错误靠检索与校验，编造引用靠强制引用原文，逻辑不一致靠结构化推理与复核。

## 为什么会发生

1. **生成目标**：模型优化的是「下一个 token 的概率」，流畅合理的句子会得到奖励，即使内容是编的；
2. **知识截止**：训练数据有时间边界，之后的变化模型不知道；
3. **上下文缺失**：没有相关资料时，模型倾向用参数里的模糊记忆补全；
4. **提示诱导**：问题里暗示「一定有答案」，模型会顺着编；
5. **采样随机性**：高温采样增加多样性，也增加偏离事实的概率。

理解这些原因，就能理解为什么「让模型再想想」治不了幻觉，而检索、约束与校验可以。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="幻觉的四道防线：检索提供依据、生成约束引用、输出校验事实、产品展示来源并保留人工兜底">
    <defs>
      <marker id="hallArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">幻觉防线：输入有依据、生成有约束、输出有校验、产品有兜底</text>
    <rect x="32" y="64" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="107" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">① 检索</text>
    <text x="107" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">RAG 提供原文</text>
    <text x="107" y="132" font-size="10" fill="var(--muted)" text-anchor="middle">工具查实时数据</text>
    <text x="107" y="152" font-size="10" fill="var(--muted)" text-anchor="middle">知识库带时间戳</text>
    <rect x="212" y="64" width="150" height="150" rx="9" fill="var(--accent)" fill-opacity="0.24" stroke="var(--accent)" />
    <text x="287" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">② 生成约束</text>
    <text x="287" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">只依据片段回答</text>
    <text x="287" y="132" font-size="10" fill="var(--muted)" text-anchor="middle">强制标注引用编号</text>
    <text x="287" y="152" font-size="10" fill="var(--muted)" text-anchor="middle">不知道就说不知道</text>
    <rect x="392" y="64" width="150" height="150" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="467" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">③ 输出校验</text>
    <text x="467" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">引用与原文比对</text>
    <text x="467" y="132" font-size="10" fill="var(--muted)" text-anchor="middle">数字与规则校验</text>
    <text x="467" y="152" font-size="10" fill="var(--muted)" text-anchor="middle">第二模型交叉检查</text>
    <rect x="572" y="64" width="156" height="150" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="650" y="90" font-size="12" fill="var(--ink)" text-anchor="middle">④ 产品兜底</text>
    <text x="650" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">展示来源链接</text>
    <text x="650" y="132" font-size="10" fill="var(--muted)" text-anchor="middle">标注不确定性</text>
    <text x="650" y="152" font-size="10" fill="var(--muted)" text-anchor="middle">关键操作转人工</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="182" y1="139" x2="206" y2="139" marker-end="url(#hallArrow)" />
      <line x1="362" y1="139" x2="386" y2="139" marker-end="url(#hallArrow)" />
      <line x1="542" y1="139" x2="566" y2="139" marker-end="url(#hallArrow)" />
    </g>
    <text x="32" y="250" font-size="11.5" fill="var(--muted)">降温只能减少随机性，减少不了「不知道却要编」；真正的解法是给依据、给约束、做校验。</text>
    <text x="32" y="274" font-size="11.5" fill="var(--muted)">高代价场景（医疗、法律、金融）要默认人工复核，模型输出只作为草稿。</text>
    <text x="32" y="298" font-size="11.5" fill="var(--muted)">幻觉率要作为线上指标持续监控，按场景分开统计，不能只看整体。</text>
  </svg>
  <figcaption>幻觉无法归零，只能分层降低：检索给依据，提示约束回答边界，程序校验引用，产品保留人工兜底。</figcaption>
</figure>

## 缓解手段

**检索增强**：回答前先检索相关原文，把片段放进上下文，并要求模型只依据片段。片段里没有的内容，模型要明确说无法回答。

**引用约束**：要求每个结论标注来源编号，输出后用程序核对编号与原文是否对应。编造引用的成本会显著上升。

**工具校验**：数字计算、日期换算、汇率查询交给工具，模型只负责组织语言。对可验证的事实，先查再答。

**降低随机性**：事实型任务用低温度、限制输出长度、固定参数。低温减少发散，但不能替代依据。

**结构化输出**：字段化回答便于逐项校验，比自由文本更容易发现遗漏与编造。

**拒答策略**：在系统提示里明确「资料不足时回答不知道」，并给正确拒答的示例。很多团队只惩罚答错，不奖励拒答，模型就会倾向硬编。

## 怎么检测

- **引用核对**：把回答里的引用编号映射回片段，检查原文是否支持该结论；
- **交叉验证**：同一问题用不同提示或不同模型各答一次，对比关键事实；
- **规则校验**：数字范围、日期格式、枚举值、链接可达性；
- **外部知识库**：与权威数据源比对；
- **人工抽检**：高风险场景按比例抽检，记录幻觉类型与频率。

## 产品设计

- 回答里直接展示来源与原文片段，用户可自行核对；
- 对不确定的结论标注「待确认」，避免伪装成确定事实；
- 关键操作（转账、下单、删除）必须人工确认；
- 提供反馈入口，把用户纠正的样本回流到评测集；
- 对时效性内容标注知识截止时间。

## 小结

- 幻觉分事实错误、编造引用、逻辑不一致与过时信息；
- 根源在生成目标、知识截止、上下文缺失与提示诱导；
- 缓解靠检索、引用约束、工具校验、结构化输出与拒答策略；
- 检测用引用核对、交叉验证、规则校验与人工抽检；
- 产品要展示来源、标注不确定性，高风险场景保留人工兜底。