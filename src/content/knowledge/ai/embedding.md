---
title: Embedding 与向量检索
summary: 'Embedding 把文本映射成高维向量，语义相近的文本在向量空间里距离更近。向量检索用余弦相似度或点积找近邻，再靠 HNSW、IVF、PQ 等索引在召回率与延迟之间取舍；生产里通常配合 BM25 做混合检索。'
category: ai
node: ai-embedding
order: 6
level: 进阶
tags: [Embedding, 向量检索, HNSW, 余弦相似度, 混合检索]
updated: 2026-12-08
mindmap: embedding.mindmap.json
terms: []
sources:
  - title: OpenAI · Embeddings
    url: https://platform.openai.com/docs/guides/embeddings
    note: 文本嵌入的用途、模型选择与相似度计算。
  - title: pgvector · README
    url: https://github.com/pgvector/pgvector
    note: PostgreSQL 向量类型、距离算子与 HNSW / IVFFlat 索引。
  - title: Milvus · Docs
    url: https://milvus.io/docs
    note: 向量数据库的索引类型、度量方式与部署方式。
---

关键词检索匹配字面，用户问「怎么退订」时，文档里写的是「取消订阅」，字面不重合就搜不到。Embedding 把语义编码成向量，让「退订」和「取消订阅」在向量空间里靠近，检索按语义而不是按字面命中。

## Embedding 是什么

Embedding 模型把一段文本映射成一个固定长度的浮点向量，例如 768 维、1024 维或 1536 维。训练目标让语义相近的文本向量距离小，语义无关的文本距离大。

```
"如何取消订阅"  → [0.021, -0.113, 0.884, …]
"退订流程"      → [0.019, -0.108, 0.871, …]
"服务器重启"    → [-0.442, 0.207, -0.031, …]
```

前两个向量的余弦相似度接近 1，第三个明显偏低。检索时把查询也编码成向量，在库里找最相近的若干条。

## 相似度怎么算

| 度量 | 公式直觉 | 适用 |
|---|---|---|
| 余弦相似度 | 看两个向量的夹角，忽略长度 | 文本检索最常用 |
| 点积 | 夹角与长度都参与 | 向量已归一化时等价于余弦 |
| 欧氏距离 | 看直线距离 | 图像、聚类场景 |

文本 embedding 通常先做 L2 归一化，再用点积或余弦，两者结果一致且计算更快。选择度量方式要与建索引时保持一致，换度量往往要重建索引。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="文本经 embedding 映射到二维示意空间，查询向量在半径范围内找到语义相近的文档向量">
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">Embedding 把语义相近的文本放到相近的位置</text>
    <rect x="32" y="56" width="180" height="210" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="84" font-size="11.5" fill="var(--ink)">文本</text>
    <text x="48" y="112" font-size="11" fill="var(--muted)">如何取消订阅</text>
    <text x="48" y="140" font-size="11" fill="var(--muted)">退订流程</text>
    <text x="48" y="168" font-size="11" fill="var(--muted)">账单地址修改</text>
    <text x="48" y="196" font-size="11" fill="var(--muted)">服务器重启</text>
    <text x="48" y="224" font-size="11" fill="var(--muted)">发票抬头</text>
    <line x1="212" y1="160" x2="268" y2="160" stroke="var(--accent)" stroke-width="1.6" />
    <text x="240" y="150" font-size="10.5" fill="var(--muted)" text-anchor="middle">embedding</text>
    <rect x="272" y="56" width="456" height="210" rx="10" fill="var(--canvas)" stroke="var(--line-strong)" />
    <line x1="300" y1="240" x2="700" y2="240" stroke="var(--line)" stroke-width="1" />
    <line x1="300" y1="240" x2="300" y2="76" stroke="var(--line)" stroke-width="1" />
    <circle cx="430" cy="130" r="62" fill="var(--accent)" fill-opacity="0.08" stroke="var(--accent)" stroke-dasharray="5 4" />
    <circle cx="430" cy="130" r="7" fill="var(--accent)" />
    <text x="430" y="118" font-size="10.5" fill="var(--accent)" text-anchor="middle">查询向量</text>
    <circle cx="404" cy="108" r="6" fill="var(--ink)" />
    <text x="392" y="96" font-size="10.5" fill="var(--ink)" text-anchor="middle">取消订阅</text>
    <circle cx="452" cy="152" r="6" fill="var(--ink)" />
    <text x="466" y="170" font-size="10.5" fill="var(--ink)">退订流程</text>
    <circle cx="470" cy="116" r="6" fill="var(--ink)" />
    <text x="486" y="108" font-size="10.5" fill="var(--ink)">账单地址</text>
    <circle cx="580" cy="192" r="6" fill="var(--muted)" />
    <text x="594" y="196" font-size="10.5" fill="var(--muted)">服务器重启</text>
    <circle cx="620" cy="118" r="6" fill="var(--muted)" />
    <text x="634" y="122" font-size="10.5" fill="var(--muted)">发票抬头</text>
    <text x="32" y="290" font-size="11" fill="var(--muted)">虚线圆表示相似度阈值；半径内的候选进入排序，半径外的直接丢弃。</text>
  </svg>
  <figcaption>语义相近的文本向量聚在一起；检索就是在这个空间里找查询向量的近邻，阈值决定候选范围。</figcaption>
</figure>

## 向量索引的取舍

数据量小的时候可以暴力扫描（flat），几万条以内延迟还能接受。数据到百万、千万级，需要近似最近邻（ANN）索引：

| 索引 | 思路 | 特点 |
|---|---|---|
| HNSW | 分层可导航小世界图 | 召回高、查询快，内存占用大，构建慢 |
| IVF | 先聚类分桶，再在少数桶里搜索 | 内存友好，召回依赖聚类质量 |
| PQ | 把向量分段量化压缩 | 大幅省内存，精度有损，常与 IVF 组合 |
| Flat | 全量精确扫描 | 结果最准，规模上限低 |

索引参数（如 HNSW 的 M、efConstruction、efSearch）直接决定召回率与延迟。上线前要用真实查询集测 Recall@k，别只看构建是否成功。

## 向量库怎么选

- **pgvector**：已有 PostgreSQL 时首选，少一个组件，事务与权限复用数据库能力；千万级以内表现足够；
- **Milvus / Qdrant / Weaviate**：专门的向量数据库，支持多种索引、分区、过滤与水平扩展；
- **Elasticsearch / OpenSearch**：已有全文检索集群时可用其 kNN 能力，便于混合检索；
- **FAISS**：嵌入式库，适合离线检索与自建服务，需要自己管理持久化与扩容。

选型时重点看：数据规模、过滤条件（按租户、时间、权限）、更新频率、是否需要混合检索、运维成本。

## 分块与 embedding 模型

embedding 模型有输入长度上限，长文档必须先切块。块的粒度影响检索质量：太小丢上下文，太大主题被稀释。常见做法是按标题层级切分，再限制每块 300 到 800 字，块间留 10% 到 20% 重叠。

中文场景要选在中文语料上训练过的模型，跨语言检索则要确认模型支持多语言对齐。更换 embedding 模型后，库里的旧向量与新查询不在同一空间，必须全量重建。这个成本要在选型初期就考虑进去。

## 混合检索

向量检索擅长语义，全文检索（BM25）擅长精确词、编号、错误码。生产系统通常两路都跑，再用 RRF（倒数排名融合）或加权分数合并：

```text
最终分数 = 1 / (k + 向量排名) + 1 / (k + BM25 排名)
```

RRF 不需要两路分数在同一量纲，工程上简单可靠。对「错误码 E1024」这类查询，BM25 往往比向量更准；对「怎么退订」这类口语，向量更稳。

## 常见问题

- **维度不一致**：换模型后查询向量维度与库中不一致，直接报错或结果全错；
- **长文本截断**：超过模型输入上限的部分被静默丢弃，检索永远命中不了后半段；
- **未归一化**：用点积但向量没归一化，长文本因为模长大而占优；
- **过滤后召回不足**：先过滤再检索时候选变少，要适当放大 top-k；
- **只测样例不测规模**：小数据下 flat 很快，上量后延迟暴涨。

## 小结

- Embedding 把文本映射成向量，语义相近的文本距离更近；
- 相似度常用余弦或归一化后的点积，度量方式要与索引一致；
- HNSW 召回高但吃内存，IVF 与 PQ 省内存但精度有损，按规模选择；
- 分块粒度与 embedding 模型决定检索上限，换模型必须重建索引；
- 生产检索用向量加 BM25 混合，并用 Recall@k 持续评估。