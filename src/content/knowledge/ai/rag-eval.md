---
title: 召回评估与失败排查
summary: 'RAG 评估先分清检索问题与生成问题：用 Recall@k、Precision@k、MRR、NDCG 衡量召回，用答案正确性与引用一致性衡量生成。按解析、切分、索引、检索、重排、拼装、生成逐层排查，才能定位到底坏在哪一步。'
category: ai
node: ai-rag-eval
order: 8
level: 进阶
tags: [RAG, 评估, Recall@k, NDCG, 故障排查]
updated: 2026-12-08
mindmap: rag-eval.mindmap.json
terms: []
sources:
  - title: RAGAS · Docs
    url: https://docs.ragas.io/
    note: RAG 评估的忠实度、答案相关性、上下文召回等指标。
  - title: Anthropic · Contextual Retrieval
    url: https://www.anthropic.com/news/contextual-retrieval
    note: 召回率对比与重排对 RAG 效果的影响。
  - title: Pinecone · Evaluation guide
    url: https://www.pinecone.io/learn/series/rag/rag-evaluation/
    note: 检索质量与生成质量的评估方法。
---

RAG 系统答错时，第一反应往往是换更大模型，结果花更多钱还是错。原因很简单：检索没找到正确片段，模型再强也只能编。评估 RAG 的第一步，是把「检索」与「生成」拆开分别度量。

## 先建评估集

准备 50 到 200 条真实问题，每条包含：

- 问题原文；
- 标准答案或关键要点；
- 应该命中的文档 id 或片段 id（用于算召回）；
- 难度标签：单跳、多跳、否定、时间敏感。

评估集要从真实用户提问里抽样，覆盖常见问法与边界问法。只拿文档标题改写成问题，会高估系统能力。

## 检索指标

| 指标 | 含义 | 用途 |
|---|---|---|
| Recall@k | 正确片段是否出现在前 k 条里 | 衡量「找没找到」 |
| Precision@k | 前 k 条里相关片段的比例 | 衡量「噪声多不多」 |
| MRR | 第一个正确结果的排名倒数 | 衡量「排得靠不靠前」 |
| NDCG@k | 考虑排序位置的相关性得分 | 综合衡量排序质量 |

RAG 最关心 Recall@k：正确片段没进候选，后面重排与生成都无从谈起。一般先看 Recall@20，再看重排后的 Precision@5。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="RAG 评估的漏斗：问题集经检索产生候选，再经重排留下少量片段，分别用召回率与精确率衡量">
    <defs>
      <marker id="evalArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">检索评估是一条漏斗：先保证召回，再优化排序，最后才看生成</text>
    <rect x="60" y="60" width="260" height="52" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="190" y="84" font-size="11.5" fill="var(--ink)" text-anchor="middle">评估集 100 条问题</text>
    <text x="190" y="102" font-size="10" fill="var(--muted)" text-anchor="middle">每条标注应命中的片段</text>
    <rect x="120" y="132" width="200" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="220" y="156" font-size="11.5" fill="var(--ink)" text-anchor="middle">召回候选 Top 20</text>
    <text x="220" y="174" font-size="10" fill="var(--accent)" text-anchor="middle">Recall@20</text>
    <rect x="160" y="204" width="160" height="52" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="240" y="228" font-size="11.5" fill="var(--ink)" text-anchor="middle">重排后 Top 5</text>
    <text x="240" y="246" font-size="10" fill="var(--accent)" text-anchor="middle">Precision@5 / NDCG</text>
    <rect x="200" y="276" width="120" height="34" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="260" y="298" font-size="11.5" fill="var(--ink)" text-anchor="middle">生成答案</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="190" y1="112" x2="210" y2="128" marker-end="url(#evalArrow)" />
      <line x1="220" y1="184" x2="235" y2="200" marker-end="url(#evalArrow)" />
      <line x1="240" y1="256" x2="255" y2="272" marker-end="url(#evalArrow)" />
    </g>
    <rect x="440" y="60" width="288" height="250" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <text x="458" y="86" font-size="12" fill="var(--ink)">生成侧指标</text>
    <text x="458" y="112" font-size="10.5" fill="var(--muted)">• 答案正确性：与标准要点比对</text>
    <text x="458" y="136" font-size="10.5" fill="var(--muted)">• 忠实度：答案是否只依据片段</text>
    <text x="458" y="160" font-size="10.5" fill="var(--muted)">• 引用一致：编号与来源对得上</text>
    <text x="458" y="184" font-size="10.5" fill="var(--muted)">• 拒答率：无答案时是否说不知道</text>
    <text x="458" y="216" font-size="11" fill="var(--ink)">自动指标之外，抽 20% 人工盲评：</text>
    <text x="458" y="240" font-size="10.5" fill="var(--muted)">看回答是否有用、语气是否合适、</text>
    <text x="458" y="262" font-size="10.5" fill="var(--muted)">引用是否方便核对。</text>
    <text x="458" y="292" font-size="10.5" fill="var(--accent)">生成差先回头看检索，别急着换模型。</text>
  </svg>
  <figcaption>检索指标决定 RAG 的上限；生成指标只反映模型有没有用好给定片段。排查顺序应从漏斗上游往下游走。</figcaption>
</figure>

## 分层排查

RAG 出错时按链路逐层定位：

| 层 | 检查项 | 典型问题 |
|---|---|---|
| 解析 | PDF 是否乱码、表格是否丢失、HTML 正文是否提取完整 | 扫描件没有 OCR，表格被拆散 |
| 切分 | 块大小、重叠、标题路径、关键词是否被切断 | 答案跨块被切掉 |
| 索引 | embedding 模型版本、维度、索引参数、是否全量重建 | 换模型后旧向量没重建 |
| 检索 | Top-k、阈值、过滤条件、混合检索权重 | 过滤太严导致候选为空 |
| 重排 | 重排模型输入长度、候选数量、分数阈值 | 正确片段被重排挤出 |
| 拼装 | 片段顺序、引用编号、总长度 | 超长被截断，引用错位 |
| 生成 | 系统提示、输出格式、温度 | 模型忽略片段自行发挥 |

排查时把中间结果打印出来：用户问题、改写后的问题、Top 20 候选及分数、重排后 Top 5、最终拼装的上下文。多数问题通过检查候选列表即可定位。

## 常见失败与处理

- **召回为空**：检查是否过度过滤、embedding 是否归一化、查询与文档是否同语言；
- **正确片段排在第 30 名**：扩大召回 top-k，加入 BM25 或调整混合权重；
- **块内容不完整**：增大块或改用父子块，返回父块给模型；
- **答案答非所问**：检查拼装顺序与系统提示，要求模型只依据片段；
- **引用错乱**：用稳定的片段 id 映射，别依赖模型自己编编号；
- **多跳问题答不出**：一次检索不够，改成多轮检索或查询分解。

## 调优顺序

1. 先修解析与切分，保证内容进得去；
2. 再调检索召回（top-k、混合检索、查询改写）；
3. 然后加重排，提高前几条的精度；
4. 最后才调生成提示与模型；
5. 每改一步用同一评估集回归，记录指标变化。

## 小结

- RAG 评估先建带标注的评估集，再分检索与生成两层度量；
- 检索看 Recall@k 与 Precision@k，生成看正确性、忠实度与引用一致性；
- 排查按解析、切分、索引、检索、重排、拼装、生成逐层走；
- 多数 RAG 错误出在检索上游，换模型之前先看候选列表；
- 每次调优只动一个变量，并用同一评估集回归。