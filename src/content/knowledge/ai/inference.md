---
title: 推理服务与吞吐
summary: '推理服务的关键指标是首 token 延迟与每秒输出 token 数，瓶颈通常在显存与 KV Cache。连续批处理、PagedAttention、量化与多卡并行决定吞吐上限；选 vLLM、TensorRT-LLM、SGLang 或 llama.cpp 之前，先算清模型大小、并发与延迟目标。'
category: ai
node: ai-inference
order: 13
level: 深入
tags: [推理服务, vLLM, KV Cache, 连续批处理, 量化]
updated: 2026-12-08
mindmap: inference.mindmap.json
terms: ['ttft']
sources:
  - title: vLLM · Docs
    url: https://docs.vllm.ai/
    note: PagedAttention、连续批处理与推理服务部署。
  - title: Hugging Face · TGI
    url: https://huggingface.co/docs/text-generation-inference
    note: 文本生成推理服务的批处理、量化与监控。
  - title: NVIDIA · TensorRT-LLM
    url: https://github.com/NVIDIA/TensorRT-LLM
    note: GPU 推理优化、内核融合与多卡并行。
---

模型上线后，用户感知的是两个数字：第一句话多久出来，后续每秒生成多少字。推理服务要做的，就是在给定显卡与并发下，把这两个数字压到可接受范围，同时不让成本失控。

## 四个核心指标

| 指标 | 含义 | 影响 |
|---|---|---|
| TTFT | 首 token 延迟 | 用户等待感，对话类最关键 |
| TPS | 每秒输出 token 数 | 阅读流畅度 |
| 吞吐 | 每秒处理的 token 总量 | 单位成本与并发能力 |
| 并发 | 同时处理的请求数 | 容量规划 |

TTFT 与吞吐经常互相拉扯：批处理越大吞吐越高，但排队会让首 token 变慢。服务配置要围绕业务目标取舍。

## 显存都被谁占了

推理时显存主要分三块：

1. **模型权重**：参数量 × 每参数字节数。FP16 下 7B 模型约 14GB，INT8 约 7GB，INT4 约 3.5GB；
2. **KV Cache**：每个请求的注意力键值缓存，随上下文长度与并发线性增长，长上下文场景往往比权重更占显存；
3. **激活与临时缓冲**：推理过程中的中间结果，批处理越大占用越高。

估算显存时先算权重，再按「最大并发 × 平均上下文长度」预留 KV Cache。显存不够时，先降并发或量化，再考虑换卡。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="推理显存构成与连续批处理：权重、KV Cache、激活三部分占满显存，连续批处理让新请求填补已完成的槽位">
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">显存先被权重占住，剩余空间决定 KV Cache 与并发</text>
    <rect x="32" y="60" width="300" height="72" rx="8" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" />
    <text x="48" y="88" font-size="12" fill="var(--ink)">模型权重</text>
    <text x="48" y="110" font-size="10.5" fill="var(--muted)">7B FP16 ≈ 14GB / INT4 ≈ 3.5GB</text>
    <rect x="32" y="140" width="300" height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="48" y="168" font-size="12" fill="var(--ink)">KV Cache</text>
    <text x="48" y="190" font-size="10.5" fill="var(--muted)">并发 × 上下文长度，长文本最吃显存</text>
    <rect x="32" y="220" width="300" height="60" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="246" font-size="12" fill="var(--ink)">激活与临时缓冲</text>
    <text x="48" y="266" font-size="10.5" fill="var(--muted)">批越大占用越高</text>
    <text x="392" y="60" font-size="12" fill="var(--ink)">连续批处理（continuous batching）</text>
    <rect x="392" y="76" width="70" height="200" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="472" y="76" width="70" height="200" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="552" y="76" width="70" height="200" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="632" y="76" width="70" height="200" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="392" y="76" width="70" height="120" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <rect x="472" y="76" width="70" height="70" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <rect x="552" y="76" width="70" height="160" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <rect x="632" y="76" width="70" height="40" rx="6" fill="var(--accent)" fill-opacity="0.3" stroke="var(--accent)" />
    <rect x="472" y="156" width="70" height="60" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="632" y="126" width="70" height="80" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="392" y="296" font-size="10.5" fill="var(--muted)">请求完成一个补一个，槽位不空转</text>
    <text x="32" y="304" font-size="11" fill="var(--muted)">静态批处理要等整批最长请求结束；连续批处理逐 token 调度，吞吐提升明显。</text>
  </svg>
  <figcaption>推理优化围绕显存做文章：权重是固定成本，KV Cache 是并发成本；连续批处理减少槽位空转，提高吞吐。</figcaption>
</figure>

## 批处理与调度

静态批处理把一批请求攒齐后一起算，必须等最慢的请求结束，槽位空置严重。连续批处理（continuous batching）按 token 逐步调度：某个请求生成完就立刻释放槽位，新请求随时插入。

vLLM 的 PagedAttention 把 KV Cache 按页管理，像操作系统虚拟内存一样按需分配，减少碎片与重复拷贝。这两项技术是当前主流推理框架吞吐提升的关键。

## 量化怎么选

| 精度 | 显存（7B 参考） | 质量影响 | 适用 |
|---|---|---|---|
| FP16 | 约 14GB | 基准 | 质量优先 |
| INT8 | 约 7GB | 轻微下降 | 通用 |
| INT4（GPTQ / AWQ） | 约 3.5GB | 有下降，任务相关 | 成本敏感 |
| GGUF（llama.cpp） | 2 到 4GB | 视量化等级 | 本地与边缘 |

量化要拿自己的评测集验证，通用能力下降不明显不代表你的任务不受影响。对数值敏感的任务建议保留 FP16 或 INT8。

## 推理框架

- **vLLM**：连续批处理与 PagedAttention，生态成熟，适合在线服务；
- **TensorRT-LLM**：NVIDIA 深度优化，延迟与吞吐表现好，编译与适配成本高；
- **SGLang**：面向复杂生成与结构化输出的调度优化；
- **llama.cpp**：CPU 与消费级显卡友好，GGUF 量化，适合本地部署；
- **TGI**：Hugging Face 的推理服务，部署简单，支持量化与流式。

选型看硬件、模型格式与团队运维能力，别只看 benchmark 峰值。

## 容量规划

按下面的步骤估算：

1. 单请求平均输入与输出 token；
2. 目标并发与到达率（QPS）；
3. 单卡在目标延迟下的吞吐；
4. 预留 30% 余量应对峰值；
5. 用压测验证 TTFT 与 TPS 是否达标。

监控要采集 TTFT、TPS、队列长度、GPU 利用率、显存占用与请求失败率。队列持续增长说明容量不足，显存接近上限要提前扩容或限流。

## 小结

- 推理服务看 TTFT、TPS、吞吐与并发，四项指标互相制约；
- 显存由权重、KV Cache 与激活构成，长上下文与高并发先卡在 KV Cache；
- 连续批处理与 PagedAttention 是提升吞吐的关键机制；
- 量化按任务验证质量，FP16 与 INT4 之间要按场景取舍；
- 容量规划从 token 与 QPS 出发，压测验证并保留余量。