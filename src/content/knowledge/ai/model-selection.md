---
title: 模型选型与能力边界
summary: '选模型先看任务，再看能力、上下文、延迟、成本、工具调用与合规六个维度。旗舰、均衡、轻量、开源各有位置，用自建评测集与线上数据决策，并清楚知识截止、实时性、算术与隐私这些边界。'
category: ai
node: ai-model-selection
order: 3
level: 入门
tags: [模型选型, 评测, 成本, 延迟, 能力边界]
updated: 2026-12-08
mindmap: model-selection.mindmap.json
terms: []
sources:
  - title: OpenAI · Models
    url: https://platform.openai.com/docs/models
    note: 各模型的能力定位、上下文窗口与价格对比。
  - title: Anthropic · Models overview
    url: https://docs.anthropic.com/en/docs/about-claude/models
    note: Claude 系列模型的能力分层与选型建议。
  - title: Google · Gemini models
    url: https://ai.google.dev/gemini-api/docs/models
    note: Gemini 各版本的输入类型、上下文与适用场景。
---

模型选型最容易犯的错，是拿公开榜单的第一名直接上线。榜单测的是平均能力，你的任务只关心其中一小块；榜单也不告诉你延迟、成本与格式稳定性。这一篇给一套可执行的选型方法。

## 先看任务，再看模型

把任务按「输入是什么、输出要什么、错了会怎样」三个问题拆开：

| 任务类型 | 主要要求 | 典型模型档位 |
|---|---|---|
| 分类、打标、路由 | 便宜、快、稳定 | 轻量模型 |
| 信息抽取、结构化输出 | JSON 合法率高、字段齐全 | 均衡模型 |
| 长文总结、文档问答 | 上下文长、检索配合 | 均衡或旗舰 |
| 复杂推理、代码生成 | 推理与代码能力强 | 旗舰模型 |
| 高并发、低延迟 | 吞吐与首 token 延迟 | 轻量或自建小模型 |
| 私有数据、合规 | 可私有化部署、数据不出域 | 开源模型 |

先定档位，再在同一档位里比较具体型号，能省掉大量无效对比。

## 六个选型维度

1. **能力**：推理、代码、中文表达、多模态（图片、音频、PDF）。用你自己的任务集测，不看通用榜单。
2. **上下文窗口**：能放多少 token，长文场景还要看有效利用率。
3. **延迟**：首 token 延迟（TTFT）与每秒输出 token 数（TPS）。对话类应用对首 token 延迟敏感。
4. **成本**：输入与输出单价、缓存折扣、批处理折扣，折算成每千次请求成本。
5. **接口能力**：工具调用（function calling）、结构化输出（JSON Schema）、流式输出、系统提示支持程度。
6. **合规与部署**：数据是否用于训练、区域可用性、能否私有化、审计要求。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="模型选型四象限：纵轴为能力，横轴为成本与延迟，旗舰、均衡、轻量、自建模型分别落在不同位置">
    <defs>
      <marker id="modelAxis" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--muted)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">能力与成本/延迟的取舍：先定档位，再选具体型号</text>
    <line x1="90" y1="278" x2="700" y2="278" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#modelAxis)" />
    <line x1="90" y1="278" x2="90" y2="62" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#modelAxis)" />
    <text x="700" y="300" font-size="11" fill="var(--muted)" text-anchor="end">成本 / 延迟高 →</text>
    <text x="76" y="62" font-size="11" fill="var(--muted)" text-anchor="end">能力高 ↑</text>
    <line x1="90" y1="170" x2="700" y2="170" stroke="var(--line)" stroke-width="1" stroke-dasharray="5 4" />
    <line x1="395" y1="62" x2="395" y2="278" stroke="var(--line)" stroke-width="1" stroke-dasharray="5 4" />
    <circle cx="620" cy="112" r="42" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="620" y="108" font-size="12" fill="var(--ink)" text-anchor="middle">旗舰</text>
    <text x="620" y="128" font-size="10.5" fill="var(--muted)" text-anchor="middle">复杂推理 / 代码</text>
    <circle cx="455" cy="190" r="40" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="455" y="186" font-size="12" fill="var(--ink)" text-anchor="middle">均衡</text>
    <text x="455" y="206" font-size="10.5" fill="var(--muted)" text-anchor="middle">通用业务主力</text>
    <circle cx="205" cy="238" r="38" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="205" y="234" font-size="12" fill="var(--ink)" text-anchor="middle">轻量</text>
    <text x="205" y="254" font-size="10.5" fill="var(--muted)" text-anchor="middle">分类 / 抽取 / 高并发</text>
    <circle cx="300" cy="118" r="40" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="300" y="114" font-size="12" fill="var(--ink)" text-anchor="middle">自建开源</text>
    <text x="300" y="134" font-size="10.5" fill="var(--muted)" text-anchor="middle">私有化 / 可控成本</text>
    <text x="120" y="248" font-size="10.5" fill="var(--muted)">低能力</text>
    <text x="120" y="96" font-size="10.5" fill="var(--muted)">高能力</text>
    <text x="32" y="306" font-size="11.5" fill="var(--muted)">没有全能冠军：常见做法是路由（轻量先分流）、级联（失败升级旗舰）与 fallback（主模型不可用时切换）。</text>
  </svg>
  <figcaption>选型是能力、成本、延迟的三角取舍；同一业务里不同环节可以用不同档位的模型。</figcaption>
</figure>

## 模型分层

- **旗舰模型**：复杂推理、代码生成、多步任务。单价高、延迟大，适合调用量小但错误代价高的环节。
- **均衡模型**：大多数业务的主力，能力与成本折中，适合有质量要求的中等并发。
- **轻量模型**：分类、意图识别、字段抽取、内容审核。便宜、快，适合高并发。
- **开源模型**：需要私有化、数据不出域或成本可控时自建。要自己承担推理服务、显存与运维成本。

## 用评测集选型

公开榜单只能做初筛，最终要靠自己的评测集：

1. 从真实业务里抽 50 到 200 条样本，覆盖常见与边角情况；
2. 为每条样本定义判定标准：答案正确性、字段完整率、JSON 合法率、格式合规；
3. 用同一套提示与参数跑候选模型，记录准确率、平均延迟、单次成本；
4. 人工盲评一部分样本，避免只看自动指标；
5. 小流量上线做 A/B，观察真实任务完成率与用户反馈。

评测集要版本化，模型升级或提示调整后重跑，避免「感觉变好了」这种无法验证的判断。

## 必须知道的能力边界

- **知识截止**：模型参数里的知识停在训练数据截止时间，之后的事需要检索或工具。
- **实时数据**：天气、股价、库存这种高频变化的信息不能靠模型记忆。
- **精确计算**：大数乘法、日期差、金额汇总容易出错，交给代码或计算工具。
- **长链推理**：步骤越多，中间错误累积的概率越高，要拆分任务并逐步校验。
- **隐私**：发送给第三方的数据可能被记录，敏感信息要先脱敏或走私有化部署。
- **一致性**：同一输入不同采样可能得到不同输出，对确定性要求高的场景要固定参数并做校验。

## 组合策略

单一模型很难同时满足所有环节。常见组合：

| 策略 | 做法 | 收益 |
|---|---|---|
| 路由 | 先由轻量模型判断意图与难度，再分发给不同模型 | 降低平均成本 |
| 级联 | 轻量模型失败或置信度低时升级旗舰模型 | 兼顾成本与质量 |
| 兜底 | 主模型超时或报错时切换备用模型 | 提高可用性 |
| 校验 | 生成后用规则或第二个模型检查格式与事实 | 降低错误率 |

## 选型清单

- [ ] 明确任务类型与错误代价
- [ ] 列出能力、上下文、延迟、成本、接口、合规六项要求
- [ ] 选 2 到 3 个候选模型，同一提示同一参数对比
- [ ] 用自建评测集量化准确率、格式合规、延迟与成本
- [ ] 设计路由、级联或 fallback
- [ ] 上线后持续记录 token、费用、失败率与用户反馈

## 小结

- 选型从任务出发，先定档位再看具体型号；
- 六个维度里，能力要用自己的评测集验证，成本要折算成每千次请求；
- 旗舰、均衡、轻量、开源各有适用位置，组合使用优于单押一个；
- 知识截止、实时性、精确计算与隐私是硬边界，要靠检索、工具与部署方式补；
- 模型会升级、价格会变，选型结论要能随评测重跑而更新。