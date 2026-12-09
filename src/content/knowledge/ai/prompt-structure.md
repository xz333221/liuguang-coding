---
title: 提示结构与约束
summary: '提示是一份写给模型的需求说明：角色、任务、背景、约束、输出格式、示例六部分各司其职。把动词写具体、把禁止项列出来、把输出定义成可验收的格式，提示才能从偶尔好用变成稳定可用。'
category: ai
node: ai-prompt-structure
order: 4
level: 入门
tags: [Prompt, 提示工程, 约束, 输出格式, 结构化]
updated: 2026-12-08
mindmap: prompt-structure.mindmap.json
terms: []
sources:
  - title: OpenAI · Prompt engineering
    url: https://platform.openai.com/docs/guides/prompt-engineering
    note: 提示结构、分隔符、角色与示例的官方建议。
  - title: Anthropic · Prompt engineering overview
    url: https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview
    note: 清晰指令、分节与预填充等提示技巧。
  - title: Google · Prompting strategies
    url: https://ai.google.dev/gemini-api/docs/prompting-strategies
    note: 任务描述、约束与示例的组织方式。
---

提示写得含糊，模型只能猜；猜错一次，后面的输出全偏。把提示当成一份需求说明来写，结构清楚、约束明确、输出可验收，效果会比堆「请你作为一个资深专家」这类话稳定得多。

## 提示的六个组成部分

一条完整提示通常包含六块内容，按重要性排列：

| 部分 | 作用 | 示例 |
|---|---|---|
| 角色 | 限定视角与语气，可选 | 「你是一名后端工程师」 |
| 任务 | 要模型完成什么 | 「把下面的 SQL 改成参数化查询」 |
| 背景 | 完成任务所需的上下文 | 表结构、业务规则、已有代码 |
| 约束 | 边界与禁止项 | 不改变返回字段、不引入新依赖 |
| 输出格式 | 结果长什么样 | JSON Schema、Markdown 表格 |
| 示例 | 展示期望的输入输出 | 一组正例与一个反例 |

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="提示的六个组成部分：角色、任务、背景、约束、输出格式与示例，从上到下依次组织">
    <defs>
      <marker id="promptArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">一条稳定可用的提示，按这六块组织</text>
    <rect x="120" y="50" width="520" height="36" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="140" y="73" font-size="12" fill="var(--ink)">① 角色：限定视角与语气（可选）</text>
    <rect x="120" y="94" width="520" height="36" rx="8" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <text x="140" y="117" font-size="12" fill="var(--ink)">② 任务：动词明确，一句话说清要做什么</text>
    <rect x="120" y="138" width="520" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="140" y="161" font-size="12" fill="var(--ink)">③ 背景：表结构、业务规则、已有代码</text>
    <rect x="120" y="182" width="520" height="36" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="140" y="205" font-size="12" fill="var(--ink)">④ 约束：必须保留什么、禁止出现什么、长度上限</text>
    <rect x="120" y="226" width="520" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="140" y="249" font-size="12" fill="var(--ink)">⑤ 输出格式：字段、类型、枚举、排序</text>
    <rect x="120" y="270" width="520" height="36" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="140" y="293" font-size="12" fill="var(--ink)">⑥ 示例：一组正例 + 一个边界或反例</text>
    <text x="664" y="73" font-size="10.5" fill="var(--muted)">可省</text>
    <text x="664" y="117" font-size="10.5" fill="var(--accent)">核心</text>
    <text x="664" y="161" font-size="10.5" fill="var(--muted)">按需</text>
    <text x="664" y="205" font-size="10.5" fill="var(--accent)">降方差</text>
    <text x="664" y="249" font-size="10.5" fill="var(--accent)">可验收</text>
    <text x="664" y="293" font-size="10.5" fill="var(--muted)">提稳定</text>
  </svg>
  <figcaption>提示的结构化程度决定输出的稳定性；任务与约束写清楚，示例与格式负责把结果收窄到可验收的范围。</figcaption>
</figure>

## 把动词写具体

模糊动词是提示失效的头号原因。「优化一下这段代码」「处理一下这份数据」「写得专业一点」，模型不知道优化什么、处理成什么、专业到什么程度。

把动词换成可观察的动作：

| 模糊写法 | 具体写法 |
|---|---|
| 优化代码 | 把这段循环改成使用 Map 查找，保持函数签名不变 |
| 处理数据 | 删除空行、把日期统一成 YYYY-MM-DD、金额保留两位小数 |
| 写专业一点 | 用正式书面语，避免口语词，每段不超过三句 |
| 总结一下 | 用 5 条要点总结，每条不超过 30 字，按重要性排序 |

## 用分隔符组织上下文

把指令和资料分开，模型更容易分辨哪部分是要执行的命令、哪部分是被处理的材料。常用 XML 标签或 Markdown 分节：

```text
请根据 <rules> 里的规则检查 <code> 中的问题。

<rules>
1. 所有外部输入必须校验
2. 数据库查询必须参数化
</rules>

<code>
...
</code>
```

标签名用有语义的英文单词即可，保持前后一致。资料很长时，把最相关的片段放在开头和结尾，中间部分容易被忽略。

## 输出格式要可验收

如果下游要解析结果，输出格式必须提前定义。常用的三种：

1. **JSON**：适合程序处理，要给出完整字段、类型、枚举值与嵌套结构；
2. **Markdown 表格**：适合人读，要固定列名与顺序；
3. **固定模板**：适合报告、邮件、文案，给出骨架并标注可替换部分。

```json
{
  "category": "billing | technical | other",
  "priority": 1,
  "summary": "不超过 40 字",
  "need_human": true
}
```

字段名、枚举值、必填项写清楚，模型才有明确的落点。要求「输出 JSON」但没给 Schema，得到的结果经常缺字段或类型不对。

## 约束要写禁止项

只写「要做什么」不够，还要写「不能做什么」：

- 不能修改函数签名与对外接口；
- 不能引入新的第三方依赖；
- 不能编造原文没有的数字；
- 回答里不要出现内部代号；
- 超过 200 字就截断。

禁止项能显著降低越界行为，尤其是代码修改、合同审阅、数据分析这类不容许自由发挥的任务。

## 迭代：从能跑到稳定

提示很少一次写到位，按下面的节奏迭代：

1. 先写最小可用版本，确认任务能完成；
2. 收集 20 到 50 条真实输入，观察失败模式；
3. 针对失败样本补约束、补示例、补格式说明；
4. 用同一批样本回归，确认修好的问题没有引入新问题；
5. 把稳定版本固化成模板，参数用占位符替换。

提示模板建议放进版本管理，每次修改记录原因与评测结果。靠记忆维护几十条提示，很快就会失控。

## 常见问题

- **多重任务写进一条提示**：拆成多次调用，每步只做一件事；
- **提示过长**：把稳定背景放 system 或缓存前缀，动态部分放用户消息；
- **缺少反例**：只给正例时，模型容易把边界情况也按正例处理；
- **依赖「请仔细思考」**：这类话效果有限，把推理步骤和检查项写出来更可靠；
- **忽略模型差异**：同一提示在不同模型上表现不同，换模型要重新回归。

## 小结

- 提示按角色、任务、背景、约束、输出格式、示例六块组织；
- 动词要具体到可观察的动作，约束要包含禁止项；
- 输出格式提前定义成 JSON、表格或模板，才能验收；
- 用真实失败样本迭代提示，并纳入版本管理；
- 一条提示只做一件事，复杂任务拆开调用。