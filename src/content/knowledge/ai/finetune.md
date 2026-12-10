---
title: 微调与 LoRA
summary: '微调改变模型的行为与输出风格，RAG 负责补充外部知识，两者解决的问题不同。全量微调成本高，LoRA 只训练低秩增量矩阵；数据质量比数量重要，训练后要在验证集与真实任务上评估，防止过拟合与灾难性遗忘。'
category: ai
node: ai-finetune
order: 12
level: 深入
tags: [微调, LoRA, QLoRA, 训练数据, 过拟合]
quiz: [ft-1, ft-2, ft-3]
updated: 2026-12-08
mindmap: finetune.mindmap.json
terms: []
sources:
  - title: Hugging Face · PEFT
    url: https://huggingface.co/docs/peft
    note: LoRA、QLoRA 等参数高效微调方法的实现与参数。
  - title: LoRA · Paper
    url: https://arxiv.org/abs/2106.09685
    note: 低秩适配的原始论文与实验结果。
  - title: OpenAI · Fine-tuning
    url: https://platform.openai.com/docs/guides/fine-tuning
    note: 托管微调的数据格式、训练与评估流程。
---

模型答错时先问一句：缺的是知识，还是行为？缺知识用 RAG 补，缺行为才考虑微调。微调适合固定输出格式、特定语气、领域术语、工具调用习惯这类「怎么做」的问题；把公司文档写入权重既贵又难更新。

## 全量微调与参数高效微调

全量微调更新模型所有参数，需要保存完整副本，显存与存储成本高，小数据集上容易过拟合。参数高效微调（PEFT）只训练少量新增参数，基座模型保持不变。

LoRA（Low-Rank Adaptation）是常用方案：在 Transformer 的线性层旁挂两个小矩阵 A 与 B，把权重更新表示为低秩乘积：

```text
W' = W + ΔW = W + B × A
A: d × r，B: r × d，r 远小于 d
```

训练时冻结原权重 W，只更新 A 与 B。推理时可以把 B×A 合并回 W，不增加推理延迟。秩 r 常见 8、16、32、64，越大表达能力越强、参数越多。

QLoRA 在 LoRA 基础上把基座模型量化到 4bit，进一步降低显存需求，适合单卡训练较大的模型。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="全量微调与 LoRA 的对比：全量更新整个权重矩阵，LoRA 冻结原权重只训练两个低秩矩阵">
    <defs>
      <marker id="loraArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">全量微调更新整个矩阵；LoRA 冻结原矩阵，只训练低秩增量</text>
    <text x="32" y="66" font-size="12" fill="var(--ink)">全量微调</text>
    <rect x="32" y="80" width="220" height="150" rx="8" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" />
    <text x="142" y="150" font-size="12" fill="var(--ink)" text-anchor="middle">W（全部参数更新）</text>
    <text x="142" y="172" font-size="10.5" fill="var(--muted)" text-anchor="middle">显存大、副本大</text>
    <text x="142" y="194" font-size="10.5" fill="var(--muted)" text-anchor="middle">小数据易过拟合</text>
    <text x="300" y="66" font-size="12" fill="var(--ink)">LoRA</text>
    <rect x="300" y="80" width="220" height="150" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" stroke-dasharray="6 4" />
    <text x="410" y="146" font-size="12" fill="var(--muted)" text-anchor="middle">W（冻结，不更新）</text>
    <rect x="556" y="80" width="70" height="70" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="591" y="112" font-size="11" fill="var(--ink)" text-anchor="middle">A</text>
    <text x="591" y="130" font-size="9.5" fill="var(--muted)" text-anchor="middle">d × r</text>
    <text x="591" y="168" font-size="16" fill="var(--accent)" text-anchor="middle">×</text>
    <rect x="646" y="140" width="70" height="70" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="681" y="172" font-size="11" fill="var(--ink)" text-anchor="middle">B</text>
    <text x="681" y="190" font-size="9.5" fill="var(--muted)" text-anchor="middle">r × d</text>
    <line x1="526" y1="115" x2="550" y2="115" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#loraArrow)" />
    <line x1="591" y1="146" x2="591" y2="136" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#loraArrow)" />
    <line x1="628" y1="175" x2="640" y2="175" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#loraArrow)" />
    <text x="32" y="266" font-size="11.5" fill="var(--muted)">LoRA 只保存 A 与 B 两个小矩阵，一个任务几 MB 到几百 MB，便于切换与版本管理。</text>
    <text x="32" y="290" font-size="11.5" fill="var(--muted)">推理前可把 B×A 合并回 W，保持原模型速度；QLoRA 再把基座量化到 4bit 降低显存。</text>
  </svg>
  <figcaption>LoRA 用低秩增量替代全量更新，训练成本与存储成本都大幅下降；秩 r 决定增量表达能力。</figcaption>
</figure>

## 训练数据怎么准备

微调的效果上限由数据决定。数据准备四个原则：

1. **质量优先**：几百条高质量样本往往胜过几万条噪声数据；
2. **格式统一**：对话用 `messages` 数组，或指令-输入-输出三元组，字段保持一致；
3. **覆盖真实分布**：从线上日志抽样，包含常见问法与失败案例；
4. **留出验证集**：按 8:1:1 划分训练、验证、测试，避免用训练样本评估。

单条样本示例：

```json
{"messages": [
  {"role": "system", "content": "你是客服助手，只回答退订相关问题。"},
  {"role": "user", "content": "怎么取消自动续费？"},
  {"role": "assistant", "content": "请在「账户设置 → 订阅管理」里关闭自动续费，当前周期结束后不再扣费。"}
]}
```

数据要去重、脱敏，剔除相互矛盾的标注。模型会把数据里的错误当正确答案学进去。

## 训练参数

| 参数 | 常用范围 | 说明 |
|---|---|---|
| 学习率 | 1e-5 到 1e-4 | 太大不收敛，太小训不动 |
| epoch | 1 到 3 | 小数据集 1 到 2 轮即可 |
| batch size | 按显存调 | 可用梯度累积模拟大 batch |
| max length | 覆盖样本长度 | 截断会丢关键信息 |
| LoRA r | 8 到 64 | 任务越复杂适当增大 |
| LoRA alpha | 常取 2r | 控制增量缩放 |
| dropout | 0.05 到 0.1 | 缓解过拟合 |

训练过程中监控训练损失与验证损失。验证损失持续上升、训练损失持续下降，说明开始过拟合，应早停或减少 epoch。

## 评估与上线

微调模型要过三关：

1. **离线评测**：在留出测试集上对比基座模型，看任务指标是否提升；
2. **回归评测**：跑通用能力测试，确认没有明显退化（灾难性遗忘）；
3. **线上灰度**：小流量对比，观察真实任务完成率与用户反馈。

上线时保留基座模型作为回退。模型文件、训练配置与数据版本一起打 tag，出现问题时能回滚到上一版。

## 常见误区

- **用微调灌知识**：知识更新频繁，微调成本高且难追溯，优先 RAG；
- **数据越多越好**：低质量数据会教坏模型，先清洗再加量；
- **只测训练集**：必须留独立测试集，否则指标虚高；
- **忽略灾难性遗忘**：通用能力下降往往在真实使用中才暴露；
- **一次训到底**：先小数据试跑，确认流程与指标再扩大。

## 小结

- 微调解决行为与风格，RAG 解决外部知识，先判断缺什么；
- LoRA 只训练低秩增量，成本低、易切换，QLoRA 进一步省显存；
- 数据质量决定上限，格式统一、覆盖真实分布、留出验证集；
- 训练监控验证损失，防止过拟合与灾难性遗忘；
- 上线前离线评测、回归评测、灰度三步走，并保留基座回退。