---
title: 流式输出与中断
summary: '流式输出用 SSE 把 token 增量推给前端，首字更早出现，长回答体验更好。服务端要正确 flush、发送心跳并处理超时，前端用流式读取增量渲染；中断要能取消上游请求、保留已生成内容，并处理断线重连与幂等。'
category: ai
node: ai-streaming
order: 18
level: 进阶
tags: [流式输出, SSE, 中断, AbortController, 增量渲染]
updated: 2026-12-08
mindmap: streaming.mindmap.json
terms: [sse, event-source]
sources:
  - title: MDN · Server-sent events
    url: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events
    note: SSE 协议、EventSource 与事件格式。
  - title: OpenAI · Streaming responses
    url: https://platform.openai.com/docs/api-reference/streaming
    note: 流式响应的数据格式与结束标记。
  - title: Anthropic · Streaming Messages
    url: https://docs.anthropic.com/en/api/streaming
    note: 流式事件类型与增量内容处理。
---

对话类产品里，用户最怕盯着空白等十秒。流式输出把模型生成的 token 逐个推给前端，首字几百毫秒就能出现，长回答也不会让人以为页面失去响应。

## 为什么用流式

- **首 token 更早**：不用等整段生成完，TTFT 直接变成用户感知；
- **长回答可读**：边生成边阅读，等待感降低；
- **可中断**：用户看到方向不对可以立刻停止，节省 token；
- **可渐进渲染**：Markdown、代码块、表格可以边接收边渲染。

代价是实现复杂度上升：连接管理、增量解析、错误恢复都要处理。

## SSE 的数据格式

流式输出通常用 Server-Sent Events（SSE），响应头为 `text/event-stream`，每条消息以 `data:` 开头，空行分隔：

```text
data: {"id":"cmpl-1","delta":"你"}

data: {"id":"cmpl-1","delta":"好"}

data: {"id":"cmpl-1","delta":"，有什么可以帮你？"}

data: [DONE]
```

EventSource 是浏览器内置的 SSE 客户端，服务端每推一条消息它就触发一次事件。

浏览器端可以用 `EventSource`，但 POST 请求与自定义头支持有限；工程里更常用 `fetch` + `ReadableStream` 读取响应体，再按行解析。

```js
const res = await fetch('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ messages }),
  signal: controller.signal,
});
const reader = res.body.getReader();
const decoder = new TextDecoder();
let buffer = '';
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  // 按 \n\n 切分事件，解析 data 字段
}
```

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="流式输出链路：模型逐 token 生成，服务端通过 SSE 推送，前端增量渲染，用户可随时中断并保留已生成内容">
    <defs>
      <marker id="streamArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">一次流式请求：生成、推送、渲染、中断四条链路要一起设计</text>
    <rect x="32" y="64" width="150" height="64" rx="8" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="107" y="92" font-size="11.5" fill="var(--ink)" text-anchor="middle">模型</text>
    <text x="107" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">逐 token 生成</text>
    <rect x="212" y="64" width="150" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="287" y="92" font-size="11.5" fill="var(--ink)" text-anchor="middle">服务端</text>
    <text x="287" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">SSE / flush / 心跳</text>
    <rect x="392" y="64" width="150" height="64" rx="8" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="467" y="92" font-size="11.5" fill="var(--ink)" text-anchor="middle">网络</text>
    <text x="467" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">分块传输 / 断线</text>
    <rect x="572" y="64" width="156" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="650" y="92" font-size="11.5" fill="var(--ink)" text-anchor="middle">前端</text>
    <text x="650" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">增量渲染 Markdown</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="182" y1="96" x2="206" y2="96" marker-end="url(#streamArrow)" />
      <line x1="362" y1="96" x2="386" y2="96" marker-end="url(#streamArrow)" />
      <line x1="542" y1="96" x2="566" y2="96" marker-end="url(#streamArrow)" />
    </g>
    <rect x="32" y="176" width="336" height="110" rx="9" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="202" font-size="12" fill="var(--ink)">中断</text>
    <text x="48" y="226" font-size="10.5" fill="var(--muted)">用户点停止 → AbortController 取消 fetch</text>
    <text x="48" y="248" font-size="10.5" fill="var(--muted)">服务端收到断连 → 取消上游模型请求</text>
    <text x="48" y="270" font-size="10.5" fill="var(--muted)">已生成内容保留，标注「已停止」</text>
    <rect x="392" y="176" width="336" height="110" rx="9" fill="var(--canvas)" stroke="var(--line)" />
    <text x="408" y="202" font-size="12" fill="var(--ink)">错误与重连</text>
    <text x="408" y="226" font-size="10.5" fill="var(--muted)">心跳保活，代理超时要调大</text>
    <text x="408" y="248" font-size="10.5" fill="var(--muted)">断线重连带最后 message id</text>
    <text x="408" y="270" font-size="10.5" fill="var(--muted)">服务端按 id 去重，避免重复计费</text>
    <text x="32" y="310" font-size="11" fill="var(--muted)">首字延迟看 TTFT；流式不改变总成本，但中断能省下未生成部分。</text>
  </svg>
  <figcaption>流式输出把一次长等待拆成许多小反馈；中断与重连必须做，否则用户只能刷新页面重来。</figcaption>
</figure>

## 服务端要点

- **及时 flush**：很多框架默认缓冲，要显式 flush 或关闭压缩缓冲，否则前端仍然一次收到整段；
- **心跳**：长时间无数据时发送注释行（`: ping`）保活，防止代理或网关断开；
- **超时**：反向代理的读超时、模型请求超时都要设置，超时后发送错误事件并关闭；
- **结束标记**：统一用 `[DONE]` 或自定义 event，让前端知道流结束；
- **背压**：客户端读取慢时，服务端要能感知并暂停，避免内存堆积。

## 前端要点

- 按 `\n\n` 切分 SSE 事件，处理跨 chunk 的半条消息；
- 增量文本先追加到缓冲区，再用节流渲染 Markdown，避免每个 token 都触发重排；
- 代码块、表格在流式过程中可能不完整，渲染库要能容错；
- 用户滚动查看历史时暂停自动滚动，避免被强行拉回底部；
- 显示光标或加载状态，让用户知道还在生成。

## 中断与取消

用户点「停止」时，前端调用 `AbortController.abort()`，请求被取消。服务端要检测连接关闭，取消上游模型请求，避免继续消耗 token。已生成的内容保留在页面上，标注「已停止」，允许用户重新生成。

注意：取消不是事务，已经产生的 token 仍然计费。对长回答，中断能省下后续部分，但前面已经花掉的钱收不回来。

## 断线重连与幂等

移动网络切换、代理超时都会断流。重连策略：

1. 每条消息带唯一 id；
2. 前端记录最后收到的 id；
3. 重连时带上 id，服务端从该位置续传或返回已完成结果；
4. 服务端按请求 id 去重，避免重复调用模型。

没有幂等设计时，重连可能触发第二次完整生成，成本翻倍。

## 常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 前端一次收到整段 | 服务端缓冲或压缩 | 关闭缓冲、设置 `X-Accel-Buffering: no` |
| 中途停滞无输出 | 网关读超时 | 心跳 + 调大超时 |
| 中文切半 | 按字节切分 | 按 UTF-8 字符流解码 |
| 重复内容 | 重连未去重 | 消息 id + 幂等 |
| 停止后仍计费 | 未取消上游请求 | 监听断连并取消 |

## 小结

- 流式输出用 SSE 推送增量 token，降低首字等待；
- 服务端要 flush、心跳、超时与结束标记齐全；
- 前端按事件切分、节流渲染，并处理不完整 Markdown；
- 中断通过 AbortController 取消，服务端同步取消上游；
- 断线重连要带消息 id 并做幂等，避免重复生成与重复计费。