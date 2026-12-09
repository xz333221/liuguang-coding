---
title: Agent 循环与停止条件
summary: 'Agent 是模型加工具加循环：观察、计划、调用工具、读取结果，再判断下一步。可靠的 Agent 必须有明确的停止条件——任务完成、步数上限、时间与预算上限、人工确认与错误阈值，配合状态记录与可回放日志。'
category: ai
node: ai-agent-loop
order: 11
level: 进阶
tags: [Agent, 工具调用, 停止条件, ReAct, 状态机]
updated: 2026-12-08
mindmap: agent-loop.mindmap.json
terms: []
sources:
  - title: Anthropic · Building effective agents
    url: https://www.anthropic.com/research/building-effective-agents
    note: Agent 循环、工具使用与工作流模式的工程建议。
  - title: OpenAI · Agents guide
    url: https://platform.openai.com/docs/guides/agents
    note: Agent 的编排、工具与运行循环。
  - title: ReAct · Paper
    url: https://arxiv.org/abs/2210.03629
    note: 推理与行动交替的 Agent 基础方法。
---

单次问答是「输入 → 输出」，Agent 是「输入 → 多步行动 → 结果」。多出来的部分既是能力，也是风险：步骤越多，越容易偏离目标、无限循环、成本快速上升。设计 Agent 的重点不在让它更聪明，而在让它在该停的时候停下来。

## Agent 的循环

一个典型 Agent 循环包含四步：

1. **观察**：读取当前对话、工具结果与任务状态；
2. **计划**：判断下一步做什么，选择工具与参数；
3. **行动**：调用工具，执行外部操作；
4. **评估**：检查结果是否推进目标，决定继续、换路还是结束。

这个循环持续到满足停止条件。模型负责计划与判断，应用负责执行、记录与熔断。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 350" role="img" aria-label="Agent 循环：观察、计划、行动、评估四步循环，旁边列出任务完成、步数、时间、预算、人工确认与错误阈值六类停止条件">
    <defs>
      <marker id="agentArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="338" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">Agent 的每一步都要能被观察、记录和叫停</text>
    <rect x="60" y="66" width="160" height="60" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="140" y="92" font-size="12" fill="var(--ink)" text-anchor="middle">观察</text>
    <text x="140" y="112" font-size="10.5" fill="var(--muted)" text-anchor="middle">对话 / 工具结果 / 状态</text>
    <rect x="60" y="166" width="160" height="60" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="140" y="192" font-size="12" fill="var(--ink)" text-anchor="middle">计划</text>
    <text x="140" y="212" font-size="10.5" fill="var(--muted)" text-anchor="middle">选下一步与工具</text>
    <rect x="60" y="266" width="160" height="60" rx="9" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="140" y="292" font-size="12" fill="var(--ink)" text-anchor="middle">行动</text>
    <text x="140" y="312" font-size="10.5" fill="var(--muted)" text-anchor="middle">调用工具执行</text>
    <rect x="300" y="166" width="150" height="60" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="375" y="192" font-size="12" fill="var(--ink)" text-anchor="middle">评估</text>
    <text x="375" y="212" font-size="10.5" fill="var(--muted)" text-anchor="middle">是否推进目标</text>
    <g stroke="var(--accent)" stroke-width="1.5">
      <line x1="140" y1="126" x2="140" y2="160" marker-end="url(#agentArrow)" />
      <line x1="140" y1="226" x2="140" y2="260" marker-end="url(#agentArrow)" />
      <line x1="220" y1="296" x2="294" y2="226" marker-end="url(#agentArrow)" />
      <line x1="300" y1="196" x2="226" y2="196" marker-end="url(#agentArrow)" />
      <line x1="140" y1="166" x2="140" y2="130" stroke-dasharray="4 3" marker-end="url(#agentArrow)" />
    </g>
    <text x="250" y="188" font-size="10" fill="var(--muted)" text-anchor="middle">继续</text>
    <rect x="490" y="66" width="236" height="260" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <text x="508" y="92" font-size="12" fill="var(--ink)">停止条件</text>
    <text x="508" y="118" font-size="10.5" fill="var(--muted)">① 任务完成：拿到可验收结果</text>
    <text x="508" y="142" font-size="10.5" fill="var(--muted)">② 步数上限：最多 10 到 20 步</text>
    <text x="508" y="166" font-size="10.5" fill="var(--muted)">③ 时间上限：整轮 60 到 120 秒</text>
    <text x="508" y="190" font-size="10.5" fill="var(--muted)">④ 预算上限：token 与工具调用次数</text>
    <text x="508" y="214" font-size="10.5" fill="var(--muted)">⑤ 人工确认：高危操作前暂停</text>
    <text x="508" y="238" font-size="10.5" fill="var(--muted)">⑥ 错误阈值：连续失败就退出</text>
    <text x="508" y="272" font-size="11" fill="var(--accent)">任一条件触发立即停止，</text>
    <text x="508" y="294" font-size="11" fill="var(--accent)">把当前状态与原因返回给用户。</text>
    <text x="32" y="330" font-size="11" fill="var(--muted)">没有停止条件的 Agent 等于一个可以无限调用外部接口的循环。</text>
  </svg>
  <figcaption>Agent 的可靠性来自边界：循环负责推进任务，停止条件负责兜底，两者必须同时设计。</figcaption>
</figure>

## 常见运行模式

| 模式 | 说明 | 适用 |
|---|---|---|
| ReAct | 推理与行动交替，边想边做 | 工具多样、路径不确定的任务 |
| Plan-and-Execute | 先列计划，再逐步执行 | 步骤清晰、可分解的任务 |
| 工作流 | 固定节点与分支，模型只在节点内决策 | 业务流程稳定、需要审计 |
| 多 Agent | 多个角色分工协作 | 复杂任务，但协调成本高 |

多数生产场景用工作流加局部 Agent 更稳：固定流程负责可控性，Agent 处理流程内的开放环节。全自主 Agent 适合探索性任务，不宜直接接生产写操作。

## 停止条件怎么设计

停止条件是 Agent 设计的核心，至少包含六类：

1. **任务完成**：定义可验收的成功标准，例如「订单已创建并返回订单号」；
2. **步数上限**：按任务复杂度设置，常见 10 到 20 步；
3. **时间上限**：整轮请求的超时，避免用户长时间等待；
4. **预算上限**：token 总量、工具调用次数、外部 API 费用；
5. **人工确认**：转账、删除、发送消息前必须暂停，等待用户确认；
6. **错误阈值**：同一工具连续失败两次、或总失败次数达到上限就退出。

停止后要把「为什么停」告诉用户：完成了、超时了、预算用完了，还是需要确认。含糊的结束会让用户误以为任务成功。

## 状态与可观测

Agent 的每一步都要留下记录：

- 当前目标与已完成步骤；
- 每次工具调用的名称、参数、结果摘要、耗时；
- token 消耗与累计费用；
- 决策理由（模型输出的计划文本）；
- 停止原因与最终状态。

这些记录既用于排障，也用于回放与评测。长任务要支持断点续跑，把状态存到数据库或文件，进程重启后能恢复。

## 失败模式

| 现象 | 原因 | 处理 |
|---|---|---|
| 原地打转 | 工具结果没有推进目标 | 检测重复调用，强制换策略或停止 |
| 目标漂移 | 中间结果把注意力带偏 | 每步重述目标，限制子任务范围 |
| 工具误用 | 描述不清或参数填错 | 改进工具描述与 Schema，加示例 |
| 成本失控 | 无预算上限、上下文膨胀 | 限制步数、裁剪结果、压缩历史 |
| 误执行高危操作 | 缺少确认与权限 | 高危工具强制人工确认与白名单 |
| 假完成 | 模型自称完成但结果不满足 | 用程序校验结果，定义验收条件 |

## 工程实现建议

- 用状态机管理流程，状态与迁移显式定义；
- 每一步落库，支持重试与断点恢复；
- 工具调用加超时、幂等与熔断；
- 对重复调用做哈希检测，避免无限循环；
- 提供人工介入入口，允许暂停、修改、终止；
- 上线前用固定任务集回归，统计成功率、平均步数与成本。

## 小结

- Agent 是模型加工具加循环，能力来自多步执行，风险也来自多步执行；
- 循环按观察、计划、行动、评估推进，每一步都要可记录；
- 停止条件至少覆盖任务完成、步数、时间、预算、人工确认与错误阈值；
- 生产优先用工作流加局部 Agent，全自主模式谨慎接写操作；
- 用状态记录、回放与评测持续校准 Agent 的成功率与成本。