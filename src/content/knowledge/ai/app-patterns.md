---
title: 客服、知识库问答与代码助手
summary: '客服、知识库问答与代码助手是三类最常见的 AI 应用：客服重意图识别与转人工，知识库问答重文档接入与引用，代码助手重代码检索、补全与审查。三者共用 RAG、工具调用、评测、护栏与可观测这套底座。'
category: ai
node: ai-app-patterns
order: 20
level: 进阶
tags: [应用形态, 客服, 知识库问答, 代码助手, 护栏]
updated: 2026-12-08
mindmap: app-patterns.mindmap.json
terms: []
sources:
  - title: OpenAI · Cookbook
    url: https://cookbook.openai.com/
    note: 客服、RAG、代码助手等应用模式的实现示例。
  - title: Anthropic · Customer support
    url: https://www.anthropic.com/solutions/customer-support
    note: 客服场景的 AI 应用与人工协作方式。
  - title: GitHub · Copilot docs
    url: https://docs.github.com/en/copilot
    note: 代码补全、对话与审查的产品形态与安全边界。
---

AI 应用落地最多的三个方向是客服、知识库问答与代码助手。它们的业务目标不同，但底层能力高度重合：检索、工具调用、提示编排、评测、护栏与可观测。理解共性后，换场景只需要替换数据与工具。

## 三种形态对比

| 维度 | 客服 | 知识库问答 | 代码助手 |
|---|---|---|---|
| 核心目标 | 解决问题、降低转人工 | 找到答案、给出引用 | 写对代码、改对代码 |
| 主要数据 | 工单、订单、产品文档 | 内部文档、制度、手册 | 代码库、issue、文档 |
| 关键能力 | 意图识别、工具查询、转人工 | 检索、重排、引用 | 代码检索、补全、审查 |
| 风险 | 答错承诺、越权操作 | 引用错、权限泄露 | 引入漏洞、改坏代码 |
| 评估 | 解决率、满意度、转人工率 | 答案正确率、引用一致率 | 通过率、缺陷率、采纳率 |

## 客服

典型链路：意图识别 → 检索知识库 → 查询订单或账户 → 生成回复 → 判断是否转人工。

要点：

- **工具查询**：订单状态、物流、退款进度必须实时查，不能靠模型记忆；
- **权限边界**：只能查当前用户的数据，退款、改地址等操作要人工确认；
- **转人工策略**：情绪激动、连续两轮未解决、涉及投诉时自动转人工；
- **话术约束**：不承诺赔偿、不评价竞品、不泄露内部规则；
- **满意度闭环**：每次会话结束收集评价，bad case 回流评测。

客服的 KPI 是解决率与成本，不是回复速度。答得快但答错，反而增加转人工。

## 知识库问答

典型链路：文档解析 → 切分入库 → 问题改写 → 检索 → 重排 → 生成带引用的答案。

要点：

- **文档治理**：过期文档要下线，版本与权限随文档走；
- **权限过滤**：检索前按用户角色过滤，避免越权看到敏感内容；
- **引用可查**：答案附原文链接与片段，用户能核对；
- **无答案拒答**：资料里没有就明确说不知道，附上可求助的入口；
- **多轮追问**：把上一轮问题与答案作为上下文改写查询。

知识库问答的质量上限由文档质量决定。文档本身过时、矛盾，检索再准也答不对。

## 代码助手

典型链路：读取代码上下文 → 检索相关文件与 API → 生成补全或修改 → 静态检查与测试 → 返回建议。

要点：

- **上下文选择**：当前文件、相邻文件、调用方、类型定义、项目规范；
- **补全与对话分离**：行内补全追求低延迟，对话与重构可以慢一些；
- **审查模式**：对 diff 做审查，标出空指针、注入、越权、资源泄漏；
- **测试生成**：根据函数签名与分支生成用例，跑通才算完成；
- **安全边界**：不执行未审核的代码，不把密钥写进生成结果。

代码助手的评估要看编译通过率、测试通过率、人工采纳率与引入缺陷率。只统计生成行数没有意义。

## 共用底座

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="三类 AI 应用共用同一套底座：数据接入、检索与工具、提示编排、评测、护栏与可观测">
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">业务形态不同，底座相同：换数据与工具即可复用</text>
    <rect x="32" y="58" width="210" height="70" rx="9" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="137" y="86" font-size="12" fill="var(--ink)" text-anchor="middle">客服</text>
    <text x="137" y="108" font-size="10" fill="var(--muted)" text-anchor="middle">工单 / 订单 / 转人工</text>
    <rect x="274" y="58" width="210" height="70" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="379" y="86" font-size="12" fill="var(--ink)" text-anchor="middle">知识库问答</text>
    <text x="379" y="108" font-size="10" fill="var(--muted)" text-anchor="middle">文档 / 检索 / 引用</text>
    <rect x="516" y="58" width="212" height="70" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="622" y="86" font-size="12" fill="var(--ink)" text-anchor="middle">代码助手</text>
    <text x="622" y="108" font-size="10" fill="var(--muted)" text-anchor="middle">代码 / 审查 / 测试</text>
    <rect x="32" y="164" width="696" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="188" font-size="11.5" fill="var(--ink)">数据接入：文档解析、代码索引、业务库连接、权限同步</text>
    <text x="48" y="208" font-size="10.5" fill="var(--muted)">检索与工具：向量 + 全文、重排、函数调用、MCP</text>
    <rect x="32" y="236" width="220" height="76" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="48" y="260" font-size="11.5" fill="var(--ink)">提示编排</text>
    <text x="48" y="282" font-size="10.5" fill="var(--muted)">模板、版本、变量注入</text>
    <rect x="270" y="236" width="220" height="76" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="286" y="260" font-size="11.5" fill="var(--ink)">评测</text>
    <text x="286" y="282" font-size="10.5" fill="var(--muted)">评测集、bad case 回流</text>
    <rect x="508" y="236" width="220" height="76" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="524" y="260" font-size="11.5" fill="var(--ink)">护栏与可观测</text>
    <text x="524" y="282" font-size="10.5" fill="var(--muted)">注入防护、脱敏、灰度、trace</text>
  </svg>
  <figcaption>三类应用的差异在业务数据与工具，共性在检索、提示、评测、护栏与可观测这套底座。</figcaption>
</figure>

## 共同的成功要素

1. **场景收窄**：先做一个高频、边界清晰的场景，跑通再扩展；
2. **数据先行**：文档、工单、代码的质量决定上限；
3. **人工兜底**：高风险与低置信度请求转人工，别追求全自动；
4. **评测驱动**：每次改动都跑回归，指标不降才上线；
5. **成本可控**：按场景选模型，缓存与限流常备；
6. **安全护栏**：权限、脱敏、注入防护、操作确认缺一不可。

## 小结

- 客服重意图识别、实时查询与转人工，KPI 是解决率；
- 知识库问答重文档治理、权限过滤与引用可查；
- 代码助手重上下文选择、审查与测试，评估看通过率与采纳率；
- 三类应用共用检索、工具、提示、评测、护栏与可观测底座；
- 落地顺序是先收窄场景，再补数据与评测，最后扩模型与工具。