---
title: 缓存、限流与成本
summary: 'AI 成本由 token 用量与请求量共同决定。缓存分精确缓存、语义缓存与 prompt 前缀缓存三层，限流按 QPS、TPM 与并发控制入口，路由把简单请求分给轻量模型，再配合预算告警与降级策略，才能把成本压在可控范围。'
category: ai
node: ai-model-cost
order: 14
level: 进阶
tags: [成本, 缓存, 限流, 路由, 降级]
updated: 2026-12-08
mindmap: model-cost.mindmap.json
terms: ['rate-limiting']
sources:
  - title: OpenAI · Prompt caching
    url: https://platform.openai.com/docs/guides/prompt-caching
    note: 前缀缓存命中条件与计费折扣。
  - title: Anthropic · Prompt caching
    url: https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
    note: 缓存写入、读取与生命周期。
  - title: vLLM · Automatic prefix caching
    url: https://docs.vllm.ai/en/latest/features/prefix_caching.html
    note: 自建推理服务的前缀缓存机制。
---

AI 功能的成本曲线和传统接口不同：传统接口按请求数计费，AI 按 token 计费，而且输出 token 比输入贵。一次长回答可能抵几十次短请求。控制成本要从缓存、限流、路由三条线同时下手。

## 成本从哪里来

| 来源 | 说明 | 可控手段 |
|---|---|---|
| 输入 token | system、示例、历史、检索片段 | 精简提示、缓存前缀、压缩历史 |
| 输出 token | 回答长度 | max_tokens、结构化短输出 |
| 请求次数 | 重复问题、无效调用 | 缓存、去重、路由 |
| 自建 GPU | 显卡折旧与电费 | 提高吞吐、弹性伸缩 |

先按功能拆账：哪个功能花了多少钱、每次请求平均多少 token、哪些请求可以避免。没有分账，优化就无从下手。

```python run
# 先按功能拆账：输入与输出分开计价，单价按「每百万 token」记
PRICES = {  # (输入单价, 输出单价)，元 / 1M token
    'light':    (0.8, 2.0),
    'flagship': (15.0, 60.0),
}

def cost(tier, in_tokens, out_tokens, cached=0):
    pin, pout = PRICES[tier]
    billed_in = in_tokens - cached + cached * 0.1   # 前缀缓存命中按一折计
    return billed_in / 1e6 * pin + out_tokens / 1e6 * pout

req = dict(tier='flagship', in_tokens=12_000, out_tokens=800, cached=8_000)
print('单次请求：%.3f 元' % cost(**req))
print('一天一万次：%.1f 元' % (cost(**req) * 10_000))
print('同样的量走轻量模型：%.1f 元' % (cost(**{**req, 'tier': 'light'}) * 10_000))
```

这一小段把三条省钱路子放在一起看：把固定前缀塞进缓存、同一请求走轻量模型、按天估算总量。单价随服务商变化，改 `PRICES` 就行。

## 三层缓存

1. **精确缓存**：对「模型 + 提示 + 参数」做哈希，命中直接返回上次结果。适合同一问题反复问的场景，实现简单，注意设置 TTL 与版本号。
2. **语义缓存**：把问题向量化，相似度超过阈值就复用答案。对「怎么退款」「如何退钱」这类同义问法有效，但要设较高阈值并保留人工复核，避免答错。
3. **前缀缓存**：把固定不变的 system 与示例放在提示开头，服务商或推理框架会缓存这部分 KV，命中后按折扣计费。对长 system、长文档问答收益明显。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="AI 请求的成本控制链路：先查精确与语义缓存，再经过限流与路由，最后分发给轻量或旗舰模型">
    <defs>
      <marker id="costArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">请求进来先别急着调模型：缓存能挡掉重复，路由能选对档位</text>
    <rect x="32" y="64" width="118" height="56" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="91" y="90" font-size="11.5" fill="var(--ink)" text-anchor="middle">用户请求</text>
    <text x="91" y="108" font-size="9.5" fill="var(--muted)" text-anchor="middle">问题 + 上下文</text>
    <rect x="178" y="64" width="130" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="243" y="90" font-size="11.5" fill="var(--ink)" text-anchor="middle">精确缓存</text>
    <text x="243" y="108" font-size="9.5" fill="var(--muted)" text-anchor="middle">hash 命中直接返回</text>
    <rect x="336" y="64" width="130" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="401" y="90" font-size="11.5" fill="var(--ink)" text-anchor="middle">语义缓存</text>
    <text x="401" y="108" font-size="9.5" fill="var(--muted)" text-anchor="middle">相似问法复用</text>
    <rect x="494" y="64" width="110" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="549" y="90" font-size="11.5" fill="var(--ink)" text-anchor="middle">限流</text>
    <text x="549" y="108" font-size="9.5" fill="var(--muted)" text-anchor="middle">QPS / TPM / 并发</text>
    <rect x="632" y="64" width="96" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="680" y="90" font-size="11.5" fill="var(--ink)" text-anchor="middle">路由</text>
    <text x="680" y="108" font-size="9.5" fill="var(--muted)" text-anchor="middle">按难度分流</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="152" y1="92" x2="172" y2="92" marker-end="url(#costArrow)" />
      <line x1="310" y1="92" x2="330" y2="92" marker-end="url(#costArrow)" />
      <line x1="468" y1="92" x2="488" y2="92" marker-end="url(#costArrow)" />
      <line x1="606" y1="92" x2="626" y2="92" marker-end="url(#costArrow)" />
    </g>
    <rect x="336" y="186" width="196" height="70" rx="9" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="434" y="212" font-size="12" fill="var(--ink)" text-anchor="middle">轻量模型</text>
    <text x="434" y="234" font-size="10" fill="var(--muted)" text-anchor="middle">分类 / 抽取 / 简单问答</text>
    <rect x="556" y="186" width="172" height="70" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="642" y="212" font-size="12" fill="var(--ink)" text-anchor="middle">旗舰模型</text>
    <text x="642" y="234" font-size="10" fill="var(--muted)" text-anchor="middle">复杂推理 / 代码</text>
    <line x1="680" y1="122" x2="642" y2="180" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#costArrow)" />
    <line x1="680" y1="122" x2="470" y2="180" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#costArrow)" />
    <text x="32" y="286" font-size="11.5" fill="var(--muted)">限流保护下游：超过 QPS 或 TPM 就排队或拒绝，避免打爆服务与预算。</text>
    <text x="32" y="310" font-size="11.5" fill="var(--muted)">降级顺序：语义缓存 → 轻量模型 → 缩短上下文 → 排队 → 明确提示稍后再试。</text>
  </svg>
  <figcaption>成本控制是一条漏斗：缓存挡重复、限流保稳定、路由选档位，最后才让请求真正打到模型。</figcaption>
</figure>

## 限流怎么做

限流保护上游与预算，常用三层：

| 维度 | 做法 | 说明 |
|---|---|---|
| QPS | 令牌桶或滑动窗口 | 控制请求速率 |
| TPM | 按 token 数限流 | 更贴近真实成本 |
| 并发 | 信号量限制同时进行数 | 保护推理服务 |

限流要按用户、租户与全局三层叠加：单用户防滥用，租户防相互挤占，全局防整体过载。超限时返回明确错误与重试时间，避免客户端无限重试。

## 路由与降级

路由按任务难度分流：

- 意图分类、字段抽取、简单问答走轻量模型；
- 复杂推理、代码生成、长文分析走旗舰模型；
- 不确定时先小模型试答，置信度低再升级（级联）。

降级策略要有顺序：语义缓存 → 轻量模型 → 缩短上下文 → 排队 → 提示稍后再试。每一步都要有监控，避免降级后质量悄悄下滑。

## 预算与告警

- 给每个功能设日预算与月预算；
- 按模型、功能、租户三个维度出成本报表；
- 预算达到 80% 告警，100% 自动降级或暂停非核心功能；
- 记录每次请求的 token 与费用，便于归因；
- 定期清理低价值调用，例如重复的测试请求与无效重试。

## 常见浪费

- **超长 system 与示例**：每次都发送，前缀缓存没配对；
- **历史无限增长**：聊天记录全量拼接；
- **输出不设上限**：模型写到大段无关内容；
- **所有请求都用旗舰模型**：分类、抽取这类任务用轻量模型足够；
- **重复问题不缓存**：FAQ、帮助中心场景命中率很高；
- **失败无限重试**：错误配置触发重试风暴。

## 小结

- AI 成本由输入、输出、请求次数与自建 GPU 共同决定，先按功能分账；
- 缓存分精确、语义与前缀三层，分别解决重复、同义与固定前缀；
- 限流按 QPS、TPM、并发三层叠加，按用户与租户隔离；
- 路由把简单任务分给轻量模型，降级顺序要提前定义；
- 预算告警与成本报表让优化持续可衡量。