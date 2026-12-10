---
title: RAG 链路与切分策略
summary: 'RAG 把文档解析、切分、向量化、检索、重排与生成串成一条链路。切分决定检索上限：按标题与语义分块、保留重叠与元数据，检索时多路召回再重排，最后把带引用的片段拼进上下文交给模型。'
category: ai
node: ai-rag-pipeline
order: 7
level: 进阶
tags: [RAG, 文档切分, 重排, 检索增强, 引用]
quiz: [rag-2, rag-3, rag-5]
updated: 2026-12-08
mindmap: rag-pipeline.mindmap.json
terms: []
sources:
  - title: Anthropic · Contextual Retrieval
    url: https://www.anthropic.com/news/contextual-retrieval
    note: 上下文增强切分、混合检索与重排的工程方法。
  - title: OpenAI · File search
    url: https://platform.openai.com/docs/guides/tools-file-search
    note: 托管文件检索的切分、向量化与引用机制。
  - title: LlamaIndex · RAG guide
    url: https://docs.llamaindex.ai/en/stable/understanding/rag/
    note: RAG 各阶段与切分、索引、检索的实践说明。
---

RAG（Retrieval-Augmented Generation）解决模型不知道你私有资料的问题：先从文档里检索相关片段，再把片段连同问题一起交给模型生成回答。链路看起来简单，真正决定效果的是切分、检索与拼装这三步。

## 整体链路

RAG 分离线索引与在线查询两条链路：

**离线索引**：文档解析 → 清洗 → 切分 → embedding → 写入向量库（同时保留原文与元数据）。

**在线查询**：问题改写 → embedding → 多路检索 → 重排 → 拼上下文 → 模型生成 → 附引用返回。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="RAG 的离线索引与在线查询两条链路：文档切分入库，问题检索重排后拼接上下文生成答案">
    <defs>
      <marker id="ragArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">离线索引一次，在线查询每次都要走完</text>
    <text x="32" y="62" font-size="12" fill="var(--accent)">离线索引</text>
    <rect x="32" y="72" width="110" height="48" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="87" y="101" font-size="11" fill="var(--ink)" text-anchor="middle">文档</text>
    <rect x="166" y="72" width="110" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="221" y="95" font-size="11" fill="var(--ink)" text-anchor="middle">解析</text>
    <text x="221" y="110" font-size="9.5" fill="var(--muted)" text-anchor="middle">PDF / HTML</text>
    <rect x="300" y="72" width="110" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="355" y="95" font-size="11" fill="var(--ink)" text-anchor="middle">切分</text>
    <text x="355" y="110" font-size="9.5" fill="var(--muted)" text-anchor="middle">标题 / 语义</text>
    <rect x="434" y="72" width="110" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="489" y="95" font-size="11" fill="var(--ink)" text-anchor="middle">Embedding</text>
    <text x="489" y="110" font-size="9.5" fill="var(--muted)" text-anchor="middle">向量化</text>
    <rect x="568" y="72" width="160" height="48" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="648" y="95" font-size="11" fill="var(--ink)" text-anchor="middle">向量库 + 原文</text>
    <text x="648" y="110" font-size="9.5" fill="var(--muted)" text-anchor="middle">含元数据与权限</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="142" y1="96" x2="162" y2="96" marker-end="url(#ragArrow)" />
      <line x1="276" y1="96" x2="296" y2="96" marker-end="url(#ragArrow)" />
      <line x1="410" y1="96" x2="430" y2="96" marker-end="url(#ragArrow)" />
      <line x1="544" y1="96" x2="564" y2="96" marker-end="url(#ragArrow)" />
    </g>
    <text x="32" y="164" font-size="12" fill="var(--accent)">在线查询</text>
    <rect x="32" y="174" width="100" height="48" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="82" y="203" font-size="11" fill="var(--ink)" text-anchor="middle">用户问题</text>
    <rect x="156" y="174" width="100" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="206" y="197" font-size="11" fill="var(--ink)" text-anchor="middle">问题改写</text>
    <text x="206" y="212" font-size="9.5" fill="var(--muted)" text-anchor="middle">可选</text>
    <rect x="280" y="174" width="120" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="340" y="197" font-size="11" fill="var(--ink)" text-anchor="middle">多路检索</text>
    <text x="340" y="212" font-size="9.5" fill="var(--muted)" text-anchor="middle">向量 + 全文</text>
    <rect x="424" y="174" width="100" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="474" y="197" font-size="11" fill="var(--ink)" text-anchor="middle">重排</text>
    <text x="474" y="212" font-size="9.5" fill="var(--muted)" text-anchor="middle">Top N</text>
    <rect x="548" y="174" width="100" height="48" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="598" y="197" font-size="11" fill="var(--ink)" text-anchor="middle">拼上下文</text>
    <text x="598" y="212" font-size="9.5" fill="var(--muted)" text-anchor="middle">带引用编号</text>
    <rect x="672" y="174" width="56" height="48" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="700" y="203" font-size="11" fill="var(--ink)" text-anchor="middle">LLM</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="132" y1="198" x2="152" y2="198" marker-end="url(#ragArrow)" />
      <line x1="256" y1="198" x2="276" y2="198" marker-end="url(#ragArrow)" />
      <line x1="400" y1="198" x2="420" y2="198" marker-end="url(#ragArrow)" />
      <line x1="524" y1="198" x2="544" y2="198" marker-end="url(#ragArrow)" />
      <line x1="648" y1="198" x2="668" y2="198" marker-end="url(#ragArrow)" />
    </g>
    <line x1="648" y1="126" x2="648" y2="168" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ragArrow)" />
    <text x="32" y="262" font-size="11.5" fill="var(--muted)">离线索引关注「资料怎么进库」：解析质量、切分粒度、元数据与权限。</text>
    <text x="32" y="286" font-size="11.5" fill="var(--muted)">在线查询关注「答案怎么找到」：召回是否够、噪声是否多、引用是否对得上。</text>
    <text x="32" y="310" font-size="11.5" fill="var(--muted)">两条链路共用同一个切分与 embedding 版本，升级时要一起重建。</text>
  </svg>
  <figcaption>RAG 的效果由两段共同决定：离线切分决定能不能召回，在线重排决定答案会不会被噪声带偏。</figcaption>
</figure>

## 切分策略

切分是 RAG 里最容易被低估的一步。切得太碎，块里没有完整语义；切得太大，检索命中后噪声过多。常见策略：

| 策略 | 做法 | 适用 |
|---|---|---|
| 固定长度 | 按 token 数切，块间留重叠 | 结构不明显的纯文本 |
| 按标题 | 用 Markdown / HTML 标题层级切 | 文档、手册、Wiki |
| 按语义 | 用句子边界或语义相似度找断点 | 长文章、报告 |
| 父子块 | 子块用于检索，返回时带父块 | 需要上下文完整性的问答 |
| 滑动窗口 | 固定窗口步进，保留重叠 | 日志、对话记录 |

实操建议：优先按标题切，再在标题块内按段落切，单块控制在 300 到 800 字，重叠 10% 到 20%。每个块保留元数据：文档 id、标题路径、发布时间、租户与权限、原始链接。元数据既用于过滤，也用于生成引用。

## 上下文增强切分

同一个块脱离标题后可能看不懂。比如「配置项 timeout 默认 30 秒」，不知道是哪个产品的配置。做法是把标题路径或文档摘要拼到块前面再 embedding：

```text
[产品手册 / 网关配置 / 超时设置]
配置项 timeout 默认 30 秒，超过后请求返回 504。
```

这类上下文前缀能明显提高召回率，代价是 embedding 的 token 变多。Anthropic 的 Contextual Retrieval 给出了类似思路，并配合 BM25 与重排使用。

## 检索与重排

检索阶段做三件事：

1. **多路召回**：向量检索与 BM25 各取 top 20 到 50，合并去重；
2. **元数据过滤**：按租户、权限、时间范围先过滤，避免越权与过期内容；
3. **重排**：用 cross-encoder 或 rerank 模型对候选逐条打分，取 top 3 到 8 交给模型。

重排模型比向量检索慢，但能显著提升相关性排序。候选数量控制在几十条，既能提升质量，又不至于拖垮延迟。

## 拼装上下文

拼上下文时注意：

- 每个片段带上引用编号与来源，模型回答里要求标注编号；
- 按相关性排序，最相关的放前面与结尾；
- 去掉重复片段，避免同一段话占满预算；
- 给模型明确指令：「只依据片段回答，片段里没有就说不知道」；
- 控制总长度，留足输出预算。

## 常见失败模式

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 完全检索不到 | 切分丢关键词、embedding 模型不匹配 | 检查切分与召回率 |
| 检索到但答非所问 | 块太大、噪声多 | 缩小块、加重排 |
| 答案引用错 | 片段编号与内容错位 | 拼装时保留来源映射 |
| 旧文档被引用 | 元数据缺失、未按时间过滤 | 补时间字段与过滤条件 |
| 多租户串数据 | 过滤条件没生效 | 在检索层强制租户隔离 |

## 小结

- RAG 分离线索引与在线查询两条链路，切分与 embedding 版本要一致；
- 切分优先按标题，再按段落，块大小 300 到 800 字，保留重叠与元数据；
- 给块加标题路径等上下文前缀，能明显提升召回；
- 检索用向量加 BM25 多路召回，再经重排取少量高质量片段；
- 拼上下文要带引用编号并限制模型只依据片段回答。