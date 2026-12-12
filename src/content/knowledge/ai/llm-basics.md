---
title: 大模型如何生成文字
summary: '大模型把输入切成 token，经嵌入与多层 Transformer 计算，在词表上给出下一个 token 的概率分布，再逐个采样生成。温度与 top-p 控制随机性，上下文窗口决定它当前能看到什么。'
category: ai
node: ai-llm-basics
order: 1
level: 入门
tags: [LLM, Transformer, Token, 自回归, 采样]
updated: 2026-12-08
mindmap: llm-basics.mindmap.json
terms: []
sources:
  - title: OpenAI · Text generation
    url: https://platform.openai.com/docs/guides/text-generation
    note: 模型按消息生成文本的机制，以及温度、top-p 等采样参数。
  - title: Hugging Face · LLM Course
    url: https://huggingface.co/learn/llm-course
    note: Transformer、tokenizer 与自回归生成的系统课程。
  - title: Google · Gemini API docs
    url: https://ai.google.dev/gemini-api/docs
    note: 上下文窗口、token 与生成参数的官方文档。
---

问「大模型怎么写出这段话」，容易得到一个笼统的回答：它学过很多文本，所以会写。这个回答跳过了真正有用的部分——模型一次只做一件事：给定前面所有 token，算出下一个 token 的概率。整段文字就是这件事重复几百次的结果。

理解这条生成链路，提示工程、上下文长度、温度参数、流式输出才有落脚点。下面按数据流走一遍。

## 第一步：把文字切成 token

模型不直接读字符。输入先经过 tokenizer，切成 token 序列。token 可能是完整单词、词的一部分、一个汉字、一个标点，具体取决于训练时使用的分词算法（BPE、WordPiece、SentencePiece 等）。

以英文为例，`unbelievable` 可能被切成 `un` + `believ` + `able` 三个 token；常见词 `the` 只占一个。中文常见一个汉字对应一到一个两个 token，生僻字可能拆成字节级片段。不同模型的词表不同，同一个句子在不同模型里的 token 数可以差出两三成。

token 是计费和上下文长度的基本单位。估算时可以用经验值：英文大约 4 个字符一个 token，中文大约 1.5 到 2 个字符一个 token。正式核算要用对应模型的 tokenizer，不要把估算值当作精确值。

## 第二步：token 变成向量

每个 token 在词表里有一个整数 id，模型通过嵌入表把它映射成一个高维向量（常见 1024 到 8192 维）。向量里编码了这个 token 的语义倾向，含义相近的 token 在向量空间里距离更近。

只有词义还不够，句子里的顺序同样重要。模型会给每个位置加上位置信息（位置编码或旋转位置编码），让「狗咬人」和「人咬狗」在计算上可以区分。

## 第三步：Transformer 读上下文

向量序列进入多层 Transformer。每一层主要做两件事：

1. **自注意力**：每个 token 计算一组 Query、Key、Value，用 Query 与所有 token 的 Key 算相关度，再按相关度加权汇总 Value。结果是每个 token 的新表示都融合了上下文里与它相关的信息。
2. **前馈网络**：对每个位置做一次非线性变换，增强表达能力。

层与层之间有残差连接和归一化，保证深层网络可以稳定训练。模型有几十层时，低层更多处理局部语法，高层逐渐形成语义与任务相关的表示。这也是「上下文里给了例子，模型就能照着做」的基础：示例通过注意力影响后续 token 的表示。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="大模型生成一个 token 的流程：输入文本经 tokenizer 切分、嵌入与多层 Transformer 计算，得到词表概率分布并采样下一个 token，再拼回输入循环">
    <defs>
      <marker id="llmArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">一次前向计算只产出下一个 token 的概率，整段文字靠循环生成</text>
    <rect x="32" y="64" width="120" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="92" y="88" font-size="12" fill="var(--ink)" text-anchor="middle">输入文本</text>
    <text x="92" y="108" font-size="10.5" fill="var(--muted)" text-anchor="middle">messages / prompt</text>
    <rect x="184" y="64" width="130" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="249" y="88" font-size="12" fill="var(--ink)" text-anchor="middle">Tokenizer</text>
    <text x="249" y="108" font-size="10.5" fill="var(--muted)" text-anchor="middle">切成 token</text>
    <rect x="346" y="64" width="150" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="421" y="88" font-size="12" fill="var(--ink)" text-anchor="middle">Token 序列</text>
    <text x="421" y="108" font-size="10.5" fill="var(--muted)" text-anchor="middle">[101, 872, 33 …]</text>
    <rect x="528" y="64" width="180" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="618" y="88" font-size="12" fill="var(--ink)" text-anchor="middle">Embedding + 位置</text>
    <text x="618" y="108" font-size="10.5" fill="var(--muted)" text-anchor="middle">每个 token 变向量</text>
    <rect x="528" y="176" width="180" height="56" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="618" y="200" font-size="12" fill="var(--ink)" text-anchor="middle">Transformer × N 层</text>
    <text x="618" y="220" font-size="10.5" fill="var(--muted)" text-anchor="middle">自注意力 + 前馈</text>
    <rect x="346" y="176" width="150" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="421" y="200" font-size="12" fill="var(--ink)" text-anchor="middle">词表概率分布</text>
    <text x="421" y="220" font-size="10.5" fill="var(--muted)" text-anchor="middle">softmax(logits)</text>
    <rect x="184" y="176" width="130" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="249" y="200" font-size="12" fill="var(--ink)" text-anchor="middle">采样</text>
    <text x="249" y="220" font-size="10.5" fill="var(--muted)" text-anchor="middle">按概率选一个</text>
    <rect x="32" y="176" width="120" height="56" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="92" y="200" font-size="12" fill="var(--ink)" text-anchor="middle">拼回输入</text>
    <text x="92" y="220" font-size="10.5" fill="var(--muted)" text-anchor="middle">生成下一个</text>
    <g stroke="var(--accent)" stroke-width="1.6">
      <line x1="152" y1="92" x2="178" y2="92" marker-end="url(#llmArrow)" />
      <line x1="314" y1="92" x2="340" y2="92" marker-end="url(#llmArrow)" />
      <line x1="496" y1="92" x2="522" y2="92" marker-end="url(#llmArrow)" />
      <line x1="618" y1="120" x2="618" y2="170" marker-end="url(#llmArrow)" />
      <line x1="528" y1="204" x2="502" y2="204" marker-end="url(#llmArrow)" />
      <line x1="346" y1="204" x2="320" y2="204" marker-end="url(#llmArrow)" />
      <line x1="184" y1="204" x2="158" y2="204" marker-end="url(#llmArrow)" />
      <line x1="92" y1="176" x2="92" y2="126" stroke-dasharray="4 3" marker-end="url(#llmArrow)" />
    </g>
    <text x="32" y="272" font-size="11.5" fill="var(--muted)">虚线表示自回归：新 token 接到输入末尾，再算一次，直到遇到结束符或达到输出上限。</text>
  </svg>
  <figcaption>模型一次只预测下一个 token；整段回答是把同样的前向计算重复多次，每次把新 token 追加到输入里。</figcaption>
</figure>

## 第四步：在词表上打分

最后一层输出的隐状态经过一个线性层（常称 LM head），映射到词表大小——几万到几十万个候选 token。每个候选得到一个分数（logit），再经 softmax 归一化成概率分布。

模型从这里选出下一个 token。注意这一步只有「下一个」：它没有在内部先写好整段话再吐出来，也没有一个独立的「计划」模块。回答的全局结构，是在逐个生成的过程中由前文逐步约束出来的。

## 第五步：采样与自回归

从概率分布里选 token 有多种策略：

| 策略 | 做法 | 效果 |
|---|---|---|
| 贪心 | 永远选概率最高的 token | 稳定但容易重复、死板 |
| 温度采样 | logits 除以温度后再 softmax | 温度低更确定，温度高更发散 |
| top-k | 只在概率最高的 k 个 token 里采样 | 限制离谱候选 |
| top-p（核采样） | 在累计概率达到 p 的最小集合里采样 | 动态控制候选范围，常用默认 |

选定 token 后，把它追加到输入序列末尾，再跑一次前向计算，得到下一个 token。这个过程叫自回归生成。流式输出之所以能一个字一个字出现，原因就在这里：每生成一个 token 就可以先推给客户端。

温度与 top-p 不改变模型「知道什么」，只改变从分布里取样的方式。事实型任务适合低温，创意写作适合适当高温。温度调到 0 仍然可能不稳定，因为不同推理框架对采样细节的实现存在差异。

调一下温度，再改 top-k / top-p，看分布怎么变尖、候选怎么变少；点「采样一次」，同一个分布里也可能抽出不同的 token。

```sim sampling
{ "temperature": 1, "topK": 6, "topP": 1 }
```

温度调低时最高概率那根条会明显变长；top-k 或 top-p 调小，候选数会减少并在剩余候选上重新归一化。

## 这些机制决定的现实

- **上下文决定上限**：模型只能基于当前窗口里的 token 推理。窗口外的内容它看不到，除非你重新放进去。
- **参数是压缩的知识，不是可检索的数据库**：模型回答知识性问题靠参数里的统计规律，细节可能记错，且无法给出可靠的「原文位置」。
- **幻觉有结构性原因**：模型的目标是生成合理的下一个 token，流畅与正确并不是同一件事。需要事实性的场景要接检索或工具校验。
- **提示词会改变概率分布**：角色、示例、输出格式都会通过注意力影响后续 token 的表示，所以同一问题换一种问法，结果可能差很多。
- **生成长度是成本**：输出 token 逐个生成，越长越慢、越贵。限制输出长度是最直接的成本控制手段之一。

## 小结

- 大模型生成文字的过程是：切 token → 嵌入 → 多层 Transformer → 词表概率 → 采样 → 拼回输入循环；
- 一次前向只产出下一个 token，整段文本是自回归重复的结果；
- 温度、top-k、top-p 控制采样随机性，不改变模型权重；
- 上下文窗口是硬边界，幻觉与知识截止都源于这套生成机制；
- 理解这条链路，才能理解提示工程、RAG、流式输出与成本优化为什么那样设计。