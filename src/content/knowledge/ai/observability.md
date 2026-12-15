---
title: 日志、追踪与灰度
summary: 'AI 应用的可观测要覆盖日志、指标与追踪：每次调用记录模型、参数、token、延迟、成本与工具链路，用 trace 串起检索、模型与工具，用灰度控制发布风险。隐私数据要脱敏，采样与保留期要提前设计。'
category: ai
node: ai-observability
order: 19
level: 进阶
tags: [可观测性, 日志, 追踪, 灰度, Token 成本]
updated: 2026-12-08
mindmap: observability.mindmap.json
terms: ['qps', 'ttft']
sources:
  - title: OpenTelemetry · GenAI semantic conventions
    url: https://opentelemetry.io/docs/specs/semconv/gen-ai/
    note: 生成式 AI 调用的 span、属性与指标约定。
  - title: OpenAI · Production best practices
    url: https://platform.openai.com/docs/guides/production-best-practices
    note: 线上调用的监控、限流与故障处理建议。
  - title: Anthropic · Usage and cost
    url: https://docs.anthropic.com/en/docs/about-claude/pricing
    note: token 用量、成本与用量监控。
---

AI 应用的故障往往「看起来正常」：接口 200、延迟不高，但答案变差、成本翻倍、工具调错。传统监控只看可用性，AI 还要看质量、成本与行为。可观测性要能回答：这次请求模型看到了什么、调用了什么、花了多少钱、为什么这么答。

## 三根支柱

| 类型 | 回答的问题 | 典型数据 |
|---|---|---|
| 日志 | 发生了什么 | 请求参数、模型输出、错误信息、工具结果 |
| 指标 | 整体趋势如何 | QPS、TTFT、TPS、错误率、token 成本、缓存命中 |
| 追踪 | 一次请求经过哪些环节 | trace id、span、检索耗时、模型耗时、工具耗时 |

三者用同一个 request id 串起来，排障时才能从告警下钻到具体请求。

## 每次调用记录什么

- request id、用户 id（脱敏）、会话 id；
- 模型名称与版本、温度、max_tokens、是否流式；
- prompt 模板版本与渲染后的 token 数；
- 输入 token、输出 token、缓存命中 token；
- TTFT、总耗时、每秒输出 token；
- 工具调用名称、参数摘要、结果状态与耗时；
- 检索命中的文档 id 与分数；
- 输出状态：成功、拒答、格式错误、被拦截；
- 估算费用。

这些字段是成本分析、质量排查与容量规划的共同基础。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="一次 AI 请求的追踪链路：从网关到检索、模型、工具与输出审核，各阶段都有 span 与耗时记录">
    <defs>
      <marker id="traceArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">一条 trace 串起整条链路，每个环节都有耗时与状态</text>
    <rect x="32" y="64" width="110" height="54" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="87" y="88" font-size="11" fill="var(--ink)" text-anchor="middle">网关</text>
    <text x="87" y="106" font-size="9.5" fill="var(--muted)" text-anchor="middle">request id</text>
    <rect x="166" y="64" width="110" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="221" y="88" font-size="11" fill="var(--ink)" text-anchor="middle">检索</text>
    <text x="221" y="106" font-size="9.5" fill="var(--muted)" text-anchor="middle">文档与分数</text>
    <rect x="300" y="64" width="110" height="54" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="355" y="88" font-size="11" fill="var(--ink)" text-anchor="middle">模型</text>
    <text x="355" y="106" font-size="9.5" fill="var(--muted)" text-anchor="middle">token / TTFT</text>
    <rect x="434" y="64" width="110" height="54" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="489" y="88" font-size="11" fill="var(--ink)" text-anchor="middle">工具</text>
    <text x="489" y="106" font-size="9.5" fill="var(--muted)" text-anchor="middle">参数与结果</text>
    <rect x="568" y="64" width="160" height="54" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="648" y="88" font-size="11" fill="var(--ink)" text-anchor="middle">输出审核</text>
    <text x="648" y="106" font-size="9.5" fill="var(--muted)" text-anchor="middle">拦截 / 重试 / 返回</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="142" y1="91" x2="160" y2="91" marker-end="url(#traceArrow)" />
      <line x1="276" y1="91" x2="294" y2="91" marker-end="url(#traceArrow)" />
      <line x1="410" y1="91" x2="428" y2="91" marker-end="url(#traceArrow)" />
      <line x1="544" y1="91" x2="562" y2="91" marker-end="url(#traceArrow)" />
    </g>
    <rect x="32" y="150" width="696" height="70" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="176" font-size="11.5" fill="var(--ink)">日志：prompt 版本、输入输出、工具参数、错误堆栈（脱敏后保留）</text>
    <text x="48" y="200" font-size="11.5" fill="var(--muted)">指标：QPS、TTFT、TPS、错误率、token 成本、缓存命中率</text>
    <rect x="32" y="236" width="338" height="76" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="48" y="260" font-size="11.5" fill="var(--ink)">灰度：按用户或流量比例放量</text>
    <text x="48" y="282" font-size="10.5" fill="var(--muted)">对比新旧版本的完成率、成本与投诉</text>
    <text x="48" y="302" font-size="10.5" fill="var(--muted)">超过止损线自动回滚</text>
    <rect x="390" y="236" width="338" height="76" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="406" y="260" font-size="11.5" fill="var(--ink)">隐私：脱敏、采样与保留期</text>
    <text x="406" y="282" font-size="10.5" fill="var(--muted)">手机号、身份证、密钥一律脱敏</text>
    <text x="406" y="302" font-size="10.5" fill="var(--muted)">日志按天分区，到期删除</text>
  </svg>
  <figcaption>可观测的目标是能下钻：从一条告警定位到具体 trace，再看到每一步的输入、耗时与费用。</figcaption>
</figure>

## 指标与告警

核心指标分四组：

- **流量**：QPS、并发请求数、队列长度；
- **延迟**：TTFT、总耗时、P95 / P99；
- **质量**：格式合规率、拒答率、错误率、用户负反馈率；
- **成本**：每千次请求 token 数、缓存命中率、单次平均费用。

告警要按业务设阈值：TTFT 超时、错误率突增、成本日环比异常、缓存命中率骤降。只告警不归因没有意义，告警信息里要带 trace id 与模型版本。

## 灰度发布

模型升级、提示调整、检索策略变更都要灰度：

1. 按用户 id 哈希分桶，先放 5% 流量；
2. 新旧版本并行，记录同一批指标；
3. 观察质量、延迟、成本与投诉；
4. 无异常再逐步放量到 25%、50%、100%；
5. 预设回滚开关，异常时一键切回。

灰度期间要保持提示与模型版本可追溯，否则出了问题不知道是哪次变更。

## 隐私与合规

- 日志里的手机号、身份证、银行卡号、密钥必须脱敏；
- 原始 prompt 与输出按需采样保存，不要全量长期留存；
- 明确保留期与访问权限，定期清理；
- 跨区域调用要确认数据出境合规；
- 用户要求删除数据时，日志与缓存都要覆盖。

## 常见问题

| 现象 | 排查入口 |
|---|---|
| 答案质量下降 | 按 prompt 版本、模型版本分组看指标 |
| 成本突然上涨 | 看 token 分布、缓存命中、重试次数 |
| 延迟变高 | 看 TTFT、检索耗时、工具耗时、队列长度 |
| 工具调错 | 看 trace 里的参数与工具返回 |
| 投诉集中在某类用户 | 按租户、场景、语言分维度对比 |

## 小结

- AI 可观测要同时看日志、指标与追踪，用 request id 串联；
- 每次调用记录模型、参数、token、延迟、成本、工具链路与输出状态；
- 指标分流量、延迟、质量、成本四组，告警要带 trace id；
- 灰度按用户分桶逐步放量，预设回滚开关；
- 隐私数据脱敏、采样保存、明确保留期。