---
title: 示例、格式与结构化输出
summary: '少样本示例用输入输出对把任务边界演示给模型，选择示例要看相似性、覆盖度与数量。结构化输出靠 JSON Schema、枚举与校验重试保证字段合法，适合抽取、分类与工具调用等下游要解析的场景。'
category: ai
node: ai-prompt-few-shot
order: 5
level: 进阶
tags: [Few-shot, 结构化输出, JSON Schema, 输出校验, 提示工程]
quiz: [pe-1, pe-6]
updated: 2026-12-08
mindmap: prompt-few-shot.mindmap.json
terms: ['json']
sources:
  - title: OpenAI · Structured outputs
    url: https://platform.openai.com/docs/guides/structured-outputs
    note: JSON Schema 约束输出与拒绝采样机制。
  - title: Anthropic · Use examples (multishot prompting)
    url: https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/multishot-prompting
    note: 少样本示例的选择与组织建议。
  - title: Google · Gemini API · Structured output
    url: https://ai.google.dev/gemini-api/docs/structured-output
    note: 使用 Schema 约束模型返回 JSON 的方式。
---

让模型稳定地按格式返回结果，靠两句关键动作：用示例把「什么样算对」演示出来，用 Schema 把「必须长什么样」约束住。这一篇分别讲示例与结构化输出，并给出校验与重试的工程做法。

## 少样本示例解决什么

零样本（zero-shot）只给任务描述，模型靠预训练知识理解要求。少样本（few-shot）在提示里放几组「输入 → 期望输出」，让模型从示例中归纳格式、口径与边界。

示例最擅长传递三类信息：

1. **格式**：字段顺序、标点、大小写、单位；
2. **口径**：什么算「高优先级」、什么情况归到「其他」；
3. **边界**：空输入、超长文本、无法判断时怎么处理。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="零样本、少样本与结构化输出校验的对比：示例约束输出形态，Schema 校验保证字段合法">
    <defs>
      <marker id="shotArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">从「能答」到「稳定可解析」，靠示例与 Schema 两道约束</text>
    <rect x="32" y="58" width="330" height="104" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="84" font-size="12.5" fill="var(--ink)">零样本：只给任务</text>
    <text x="48" y="108" font-size="11" fill="var(--muted)">模型自行理解格式与口径</text>
    <text x="48" y="130" font-size="11" fill="var(--muted)">输出可能缺字段、类型不稳</text>
    <rect x="398" y="58" width="330" height="104" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="414" y="84" font-size="12.5" fill="var(--ink)">少样本：任务 + 3 组示例</text>
    <text x="414" y="108" font-size="11" fill="var(--muted)">格式、口径与边界由示例演示</text>
    <text x="414" y="130" font-size="11" fill="var(--muted)">输出形态明显更稳定</text>
    <line x1="362" y1="110" x2="392" y2="110" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#shotArrow)" />
    <rect x="32" y="186" width="696" height="96" rx="10" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="48" y="210" font-size="12.5" fill="var(--ink)">结构化输出管线：模型生成 → Schema 校验 → 失败带错误信息重试 → 成功入库</text>
    <rect x="60" y="226" width="128" height="40" rx="6" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="124" y="250" font-size="11" fill="var(--ink)" text-anchor="middle">JSON 输出</text>
    <rect x="224" y="226" width="128" height="40" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="288" y="250" font-size="11" fill="var(--ink)" text-anchor="middle">Schema 校验</text>
    <rect x="388" y="226" width="128" height="40" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="452" y="250" font-size="11" fill="var(--ink)" text-anchor="middle">失败重试</text>
    <rect x="552" y="226" width="128" height="40" rx="6" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="616" y="250" font-size="11" fill="var(--ink)" text-anchor="middle">写入业务表</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="188" y1="246" x2="218" y2="246" marker-end="url(#shotArrow)" />
      <line x1="352" y1="246" x2="382" y2="246" marker-end="url(#shotArrow)" />
      <line x1="516" y1="246" x2="546" y2="246" marker-end="url(#shotArrow)" />
    </g>
    <text x="32" y="304" font-size="11" fill="var(--muted)">示例负责「像不像」，Schema 负责「对不对」；前者靠选例，后者靠约束解码加程序校验。</text>
  </svg>
  <figcaption>少样本示例降低输出形态的方差，JSON Schema 把字段与类型固定下来，校验失败时把错误信息喂回模型重试。</figcaption>
</figure>

## 选示例的三条标准

1. **与当前输入相似**：做客服意图分类，就选真实工单；做代码审查，就选同语言的片段。示例与任务差异过大，模型学到的格式也用不上。
2. **覆盖边界**：除典型正例，至少放一个「无法判断」「空输入」「多意图混合」的示例，提前告诉模型这类情况怎么处理。
3. **数量适中**：3 到 8 组通常够用。示例继续增加，收益递减，token 成本线性上升。分类任务可以先从每类 1 到 2 组开始。

示例的顺序也有影响。把最接近当前输入的示例放在最后，模型更容易照最近的模式生成。示例之间用清晰的分隔线或 XML 标签隔开，避免模型把示例当成待处理内容。

## 结构化输出的三种做法

| 做法 | 机制 | 适用 |
|---|---|---|
| JSON 模式 | 要求模型输出合法 JSON，但不保证符合具体字段 | 简单结构、探索阶段 |
| JSON Schema | 用 Schema 约束字段、类型、枚举、必填项 | 业务抽取、分类、入库 |
| 函数调用 / 工具调用 | 把参数定义成工具 Schema，由模型填参数 | 需要触发外部动作 |

Schema 越具体，输出越稳定。枚举值要穷举，必填项要标明，嵌套层级控制在两层以内。字段名用英文短词，避免模型把中文键名写错。

```json
{
  "type": "object",
  "required": ["category", "priority", "summary"],
  "properties": {
    "category": { "type": "string", "enum": ["billing", "technical", "other"] },
    "priority": { "type": "integer", "minimum": 1, "maximum": 3 },
    "summary": { "type": "string", "maxLength": 80 }
  },
  "additionalProperties": false
}
```

`additionalProperties: false` 能阻止模型自作主张加字段，方便下游严格解析。

## 校验与重试

再好的 Schema 也可能遇到截断、转义错误或模型不支持的字段。工程上要做三层保护：

1. **解析层**：`JSON.parse` 失败时记录原始输出，不要直接抛给用户；
2. **Schema 校验**：用 JSON Schema 校验库检查字段、类型、枚举与长度；
3. **带错误重试**：把校验错误信息拼进下一条消息，让模型只修对应字段。重试最多两到三次，仍失败就走兜底逻辑或人工处理。

```js
const result = await callModel(prompt);
try {
  const data = JSON.parse(result);
  if (!validate(data, schema)) throw new Error('schema mismatch');
  return data;
} catch (err) {
  return retryWithError(prompt, result, err.message, { maxRetries: 2 });
}
```

重试时温度调低、输出长度给足，能显著提高修复成功率。

## 结构化输出的边界

- **长文本抽取**：一次塞入超长文档容易漏字段，先分段抽取再合并；
- **枚举扩展**：业务新增分类时，先更新 Schema 与示例，再上线；
- **多语言**：字段值语言要在提示里指定，否则中英混排；
- **数字精度**：金额、比例用字符串承载，避免浮点误差；
- **安全**：模型输出进入 SQL、Shell、HTML 前必须转义，Schema 合法不代表内容安全。

## 小结

- 少样本示例负责演示格式、口径与边界，选例看相似性、覆盖度与数量；
- 示例 3 到 8 组通常够用，最相关的放最后；
- 结构化输出优先用 JSON Schema，把字段、类型、枚举与必填项固定下来；
- 解析失败要带错误信息重试，最多两三次，并准备兜底；
- Schema 合法不等于内容安全，进入下游前仍要做转义与权限检查。