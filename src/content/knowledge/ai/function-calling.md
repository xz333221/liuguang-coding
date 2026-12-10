---
title: 工具调用与参数约束
summary: '工具调用让模型输出结构化的函数名与参数，由应用执行后把结果回填给模型继续推理。工具描述要写清用途与边界，参数用 JSON Schema 约束类型、枚举与必填项；执行侧必须做权限、校验、超时与幂等保护。'
category: ai
node: ai-function-calling
order: 9
level: 进阶
tags: [Function Calling, 工具调用, JSON Schema, 参数校验, 安全]
quiz: [tc-1, tc-4, tc-5]
updated: 2026-12-08
mindmap: function-calling.mindmap.json
terms: []
sources:
  - title: OpenAI · Function calling
    url: https://platform.openai.com/docs/guides/function-calling
    note: 工具定义、调用返回与并行调用的官方说明。
  - title: Anthropic · Tool use
    url: https://docs.anthropic.com/en/docs/build-with-claude/tool-use
    note: 工具 Schema、调用循环与错误处理。
  - title: Google · Function calling
    url: https://ai.google.dev/gemini-api/docs/function-calling
    note: 函数声明与多轮工具调用流程。
---

模型自己查不了库存、发不了邮件、改不了数据库。工具调用（function calling / tool use）给它一双「手」：模型输出一个结构化的调用请求，应用负责执行，再把结果回填给模型继续推理。

## 调用是怎么发生的

一次完整的工具调用包含四步：

1. 应用把工具清单（名称、用途、参数 Schema）随请求发给模型；
2. 模型判断需要调用某个工具，返回 `name` 与 `arguments`；
3. 应用校验参数、执行函数，把结果作为 tool 消息回填；
4. 模型基于结果继续生成，或再次调用其他工具。

模型只负责「决定调什么、填什么参数」，真正的执行与权限控制都在应用侧。这个边界必须清楚，否则会把系统安全交给一个概率模型。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="工具调用循环：应用把工具清单交给模型，模型返回调用请求，应用校验并执行后回填结果，模型继续生成或再次调用">
    <defs>
      <marker id="toolArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">模型决定调用与参数，应用负责校验、执行与回填</text>
    <rect x="32" y="64" width="170" height="70" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="117" y="92" font-size="12" fill="var(--ink)" text-anchor="middle">应用</text>
    <text x="117" y="114" font-size="10.5" fill="var(--muted)" text-anchor="middle">工具清单 + 用户问题</text>
    <rect x="294" y="64" width="170" height="70" rx="9" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="379" y="92" font-size="12" fill="var(--ink)" text-anchor="middle">模型</text>
    <text x="379" y="114" font-size="10.5" fill="var(--muted)" text-anchor="middle">判断是否调用工具</text>
    <rect x="556" y="64" width="170" height="70" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="641" y="92" font-size="12" fill="var(--ink)" text-anchor="middle">调用请求</text>
    <text x="641" y="114" font-size="10.5" fill="var(--muted)" text-anchor="middle">name + arguments</text>
    <line x1="206" y1="99" x2="288" y2="99" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#toolArrow)" />
    <line x1="468" y1="99" x2="550" y2="99" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#toolArrow)" />
    <rect x="556" y="186" width="170" height="70" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="641" y="214" font-size="12" fill="var(--ink)" text-anchor="middle">参数校验 + 执行</text>
    <text x="641" y="236" font-size="10.5" fill="var(--muted)" text-anchor="middle">权限 / 超时 / 幂等</text>
    <rect x="294" y="186" width="170" height="70" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="379" y="214" font-size="12" fill="var(--ink)" text-anchor="middle">结果回填</text>
    <text x="379" y="236" font-size="10.5" fill="var(--muted)" text-anchor="middle">tool 消息</text>
    <rect x="32" y="186" width="170" height="70" rx="9" fill="var(--canvas)" stroke="var(--line)" />
    <text x="117" y="214" font-size="12" fill="var(--ink)" text-anchor="middle">继续生成</text>
    <text x="117" y="236" font-size="10.5" fill="var(--muted)" text-anchor="middle">或再调下一个工具</text>
    <g stroke="var(--accent)" stroke-width="1.5">
      <line x1="641" y1="138" x2="641" y2="180" marker-end="url(#toolArrow)" />
      <line x1="552" y1="221" x2="470" y2="221" marker-end="url(#toolArrow)" />
      <line x1="290" y1="221" x2="208" y2="221" marker-end="url(#toolArrow)" />
      <line x1="117" y1="186" x2="117" y2="140" stroke-dasharray="4 3" marker-end="url(#toolArrow)" />
    </g>
    <text x="32" y="296" font-size="11.5" fill="var(--muted)">并行调用：模型可在一次回复里给出多个互不依赖的调用，应用并发执行后再统一回填。</text>
    <text x="32" y="318" font-size="11.5" fill="var(--muted)">工具返回内容不可信，执行结果要当外部输入处理，防止提示注入。</text>
  </svg>
  <figcaption>工具调用是一个受控循环：模型只提议，应用做校验与执行，结果再回到模型；任何一步都不能省略权限与参数检查。</figcaption>
</figure>

## 工具描述怎么写

模型靠名称与描述判断「什么时候用哪个工具」。描述写不好，工具再强也调不对。

| 字段 | 写法 | 常见错误 |
|---|---|---|
| name | 动词加名词，`search_orders` | `doIt`、`tool1` |
| description | 一句话说明用途、适用与不适用场景 | 只写「查询订单」 |
| parameters | JSON Schema，标注类型、枚举、必填、边界 | 全是 string，没有限制 |

示例：

```json
{
  "name": "search_orders",
  "description": "按用户 id 与时间范围查询订单列表。仅在需要订单记录时使用；不用于退款操作。",
  "parameters": {
    "type": "object",
    "required": ["user_id", "start_date", "end_date"],
    "properties": {
      "user_id": { "type": "string", "description": "用户唯一 id" },
      "start_date": { "type": "string", "description": "YYYY-MM-DD" },
      "end_date": { "type": "string", "description": "YYYY-MM-DD" },
      "status": { "type": "string", "enum": ["paid", "refunded", "all"] }
    },
    "additionalProperties": false
  }
}
```

枚举把可选值收窄，`additionalProperties: false` 阻止模型添加不存在的字段。参数描述要说明格式，日期、金额、单位都写清楚。

## 参数约束的四个层面

1. **Schema 层面**：类型、枚举、必填、长度、数值范围；
2. **业务层面**：用户 id 必须属于当前登录用户，日期范围不超过一年；
3. **安全层面**：字符串参数转义，禁止拼接 SQL 与 Shell；
4. **资源层面**：超时、最大返回条数、频率限制。

Schema 只能挡住格式错误，业务与安全校验必须在代码里做。

## 执行侧的保护

- **白名单**：只允许注册过的工具执行，禁止模型构造任意函数名；
- **参数校验**：服务端重新校验一遍，不信任模型给的参数；
- **权限**：工具执行时带上当前用户身份，按最小权限访问数据；
- **超时与重试**：外部接口设置超时，重试要保证幂等；
- **返回裁剪**：工具结果限制条数与长度，避免撑爆上下文；
- **审计日志**：记录调用者、参数、结果与耗时，便于追溯。

## 多工具与错误处理

模型一次可以返回多个调用。互不依赖的调用并行执行；有依赖的调用串行，后一个的参数来自前一个的结果。

错误处理要区分三类：

| 错误类型 | 例子 | 处理 |
|---|---|---|
| 参数错误 | 日期格式不对、枚举值不存在 | 把校验错误回填，让模型修正参数 |
| 业务错误 | 订单不存在、权限不足 | 回填明确错误码与说明，模型据此告知用户 |
| 系统错误 | 超时、服务不可用 | 重试或降级，别把堆栈直接暴露给用户 |

## 安全边界

工具调用扩大了攻击面：网页内容、邮件正文、文件文本都可能包含诱导模型调用危险工具的指令。防护要点：

- 工具分权限等级，高危操作必须用户确认；
- 工具返回值标注来源，提醒模型把外部内容当数据而非指令；
- 禁止把密钥、内部地址放进工具描述；
- 对删除、转账、发送消息这类不可逆操作做二次确认与审计。

## 小结

- 工具调用是「模型提议、应用执行、结果回填」的受控循环；
- 工具名称与描述决定模型能否选对工具，参数用 JSON Schema 收窄；
- Schema 之外还要做业务、安全与资源三层校验；
- 执行侧要有白名单、权限、超时、幂等与裁剪；
- 高危工具必须人工确认，工具返回值要按不可信输入处理。