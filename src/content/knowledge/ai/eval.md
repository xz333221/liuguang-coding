---
title: 评测集与指标
summary: '评测先定义任务与验收标准，再从真实数据抽样建集并版本化。分类任务看精确率、召回率与 F1，生成任务看正确性、忠实度与格式合规，LLM-as-judge 只能辅助。离线评测、灰度与线上指标形成闭环，bad case 持续回流。'
category: ai
node: ai-eval
order: 15
level: 进阶
tags: [评测, 指标, 评测集, LLM-as-judge, 回归]
updated: 2026-12-08
mindmap: eval.mindmap.json
terms: []
sources:
  - title: OpenAI · Evals
    url: https://platform.openai.com/docs/guides/evals
    note: 评测集设计、运行与结果分析的官方指南。
  - title: Anthropic · Create strong empirical evaluations
    url: https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests
    note: 评测标准、样本量与自动评分方法。
  - title: Google · Gemini evaluation
    url: https://ai.google.dev/gemini-api/docs/evaluation
    note: 模型输出的自动与人工评估方式。
---

「感觉这个模型更好」无法指导上线。评测要回答三个问题：好在哪、好多少、换模型后有没有退化。没有评测集的团队，每次改提示、换模型都在赌。

## 先定义任务与验收标准

评测之前先写清楚：

- 输入是什么，来自哪里，长度范围；
- 输出要满足哪些条件：正确、完整、格式合法、引用可查；
- 什么情况算失败：答错、漏答、编造、越权、拒答不当；
- 失败代价是否对称：客服答错和医疗答错完全不是一个量级。

验收标准要能落到可判定的规则上。写不出判定规则，说明任务本身还没定义清楚。

## 评测集怎么建

1. **从真实数据抽样**：线上日志、客服工单、用户提问，覆盖高频与边角；
2. **控制样本量**：50 到 200 条能看出明显差异，精细对比可到 500 条；
3. **分层覆盖**：按任务类型、难度、语言、长度分层，避免简单样本占比过高；
4. **标注规范**：每条给标准答案或关键要点，多人标注要有一致性检查；
5. **版本管理**：数据集打版本，改动记录原因，评测结果可追溯。

评测集要防污染：不能拿训练数据或提示里的示例充当测试集，否则指标虚高。

## 指标怎么选

| 任务 | 主要指标 | 辅助指标 |
|---|---|---|
| 分类 | 准确率、精确率、召回率、F1 | 混淆矩阵 |
| 抽取 | 字段完整率、字段正确率 | JSON 合法率 |
| 生成问答 | 答案正确性、忠实度 | 引用一致率、可读性 |
| 代码 | 通过率、编译率 | 测试覆盖率 |
| 对话 | 任务完成率、人工评分 | 平均轮数、满意度 |

分类任务别只看准确率：类别不平衡时，全判多数类也能有高准确率。要看每一类的精确率与召回率。

生成任务的自动指标（BLEU、ROUGE）与人的判断相关性有限，更适合做趋势参考。关键场景要用人工评分或结构化判定。

## LLM-as-judge 的边界

用模型给模型打分可以降低人工成本，但要注意：

- 评审模型与被评模型同源时会有偏好；
- 长答案容易得高分（长度偏差）；
- 评分标准要写成明确的 rubric，给出分档描述；
- 抽样人工复核，校准评审模型的偏差；
- 敏感场景不要完全依赖自动评分。

## 评测闭环

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="评测闭环：定义任务、建评测集、跑评测、归因分析、改进、回归验证六个环节循环">
    <defs>
      <marker id="evalLoopArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">评测是持续循环，不是上线前跑一次</text>
    <rect x="32" y="70" width="130" height="58" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="97" y="96" font-size="11.5" fill="var(--ink)" text-anchor="middle">定义任务</text>
    <text x="97" y="114" font-size="9.5" fill="var(--muted)" text-anchor="middle">验收标准</text>
    <rect x="192" y="70" width="130" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="257" y="96" font-size="11.5" fill="var(--ink)" text-anchor="middle">建评测集</text>
    <text x="257" y="114" font-size="9.5" fill="var(--muted)" text-anchor="middle">真实样本 + 标注</text>
    <rect x="352" y="70" width="130" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="417" y="96" font-size="11.5" fill="var(--ink)" text-anchor="middle">跑评测</text>
    <text x="417" y="114" font-size="9.5" fill="var(--muted)" text-anchor="middle">多模型同条件对比</text>
    <rect x="512" y="70" width="130" height="58" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="577" y="96" font-size="11.5" fill="var(--ink)" text-anchor="middle">归因分析</text>
    <text x="577" y="114" font-size="9.5" fill="var(--muted)" text-anchor="middle">看 bad case</text>
    <rect x="512" y="196" width="130" height="58" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="577" y="222" font-size="11.5" fill="var(--ink)" text-anchor="middle">改进</text>
    <text x="577" y="240" font-size="9.5" fill="var(--muted)" text-anchor="middle">提示 / 检索 / 模型</text>
    <rect x="352" y="196" width="130" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="417" y="222" font-size="11.5" fill="var(--ink)" text-anchor="middle">回归验证</text>
    <text x="417" y="240" font-size="9.5" fill="var(--muted)" text-anchor="middle">同一集合重跑</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="162" y1="99" x2="186" y2="99" marker-end="url(#evalLoopArrow)" />
      <line x1="322" y1="99" x2="346" y2="99" marker-end="url(#evalLoopArrow)" />
      <line x1="482" y1="99" x2="506" y2="99" marker-end="url(#evalLoopArrow)" />
      <line x1="577" y1="128" x2="577" y2="190" marker-end="url(#evalLoopArrow)" />
      <line x1="512" y1="225" x2="488" y2="225" marker-end="url(#evalLoopArrow)" />
      <line x1="352" y1="225" x2="300" y2="225" stroke-dasharray="4 3" marker-end="url(#evalLoopArrow)" />
      <line x1="300" y1="225" x2="97" y2="132" stroke-dasharray="4 3" marker-end="url(#evalLoopArrow)" />
    </g>
    <text x="300" y="212" font-size="10" fill="var(--muted)" text-anchor="middle">bad case 回流到评测集</text>
    <text x="32" y="284" font-size="11" fill="var(--muted)">每次只改一个变量：换提示、换模型、改检索分别评测，才能知道收益来自哪里。</text>
  </svg>
  <figcaption>评测闭环的关键是 bad case 回流：每次线上失败都变成新的测试样本，评测集随时间变强。</figcaption>
</figure>

## 灰度与线上指标

离线评测通过后，还要看线上：

- 小流量灰度，对比旧版本与新版本；
- 观察任务完成率、转人工率、用户满意度、平均耗时与成本；
- 设置止损线：失败率或成本超过阈值自动回滚；
- 保留人工抽检，发现自动指标覆盖不到的体验问题。

## 统计与样本

小样本的指标波动很大。比较两个版本时：

- 同一批样本、同一参数、同一解码设置；
- 报告置信区间，别只看小数点后一位；
- 差异小于 3 到 5 个百分点时，先扩大样本再下结论；
- 分场景看结果，整体提升可能掩盖某个场景的退化。

## 小结

- 评测先定义任务与可判定的验收标准；
- 评测集从真实数据抽样，分层覆盖、标注规范、版本管理、防止污染；
- 分类看精确率、召回率与 F1，生成看正确性、忠实度与格式合规；
- LLM-as-judge 只能辅助，关键场景要人工复核；
- 离线、灰度、线上形成闭环，bad case 持续回流。