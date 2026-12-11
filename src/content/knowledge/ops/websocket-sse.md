---
title: WebSocket 与 SSE：双向与单向推送
summary: 'WebSocket 通过 HTTP Upgrade 建立全双工长连接，适合聊天、协同与实时游戏；SSE 用 text/event-stream 单向推送，实现简单、自动重连，适合通知、日志与 AI 流式输出。选型看通信方向、基础设施与断线恢复需求。'
category: ops
node: ops-websocket-sse
order: 303
level: 进阶
tags: [WebSocket, SSE, 长连接, 推送, 实时]
updated: 2026-12-08
mindmap: websocket-sse.mindmap.json
terms: [sse, event-source, websocket]
sources:
  - title: MDN · WebSocket
    url: https://developer.mozilla.org/zh-CN/docs/Web/API/WebSockets_API
    note: WebSocket 握手、消息与连接管理。
  - title: MDN · Server-sent events
    url: https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events
    note: SSE 协议、EventSource 与自动重连。
  - title: RFC 6455 · WebSocket
    url: https://www.rfc-editor.org/rfc/rfc6455
    note: WebSocket 协议规范与帧格式。
---

轮询让客户端反复问「有新消息吗」，浪费请求也增加延迟。实时推送有两条主流路线：WebSocket 的全双工长连接，与 SSE 的单向事件流。

## WebSocket

### 建立连接

客户端发起 HTTP 请求，带 `Upgrade: websocket` 与 `Sec-WebSocket-Key`，服务端返回 `101 Switching Protocols`，之后这条 TCP 连接升级为 WebSocket，双方可以随时互发消息。

```text
GET /ws/chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
```

### 特点

- **全双工**：客户端与服务端都能主动发消息；
- **低开销**：帧头小，适合高频消息；
- **长连接**：需要心跳保活、断线重连与连接数管理；
- **跨域与鉴权**：握手时带 Cookie 或 token，服务端要校验 Origin。

### 适用

聊天、协同编辑、多人游戏、实时行情、需要双向交互的场景。

## SSE

### 协议

服务端返回 `Content-Type: text/event-stream`，持续推送事件：

```text
data: {"type":"progress","value":30}

event: done
data: {"url":"/files/1"}

```

EventSource 是浏览器内置的 SSE 客户端，连上后由服务端逐条推送事件。

浏览器用 `EventSource` 自动重连，也可以像 AI 流式输出那样用 `fetch` 读取流。

### 特点

- **单向**：只能服务端推客户端；
- **简单**：就是普通 HTTP 响应，无需协议升级；
- **自动重连**：EventSource 内置重连与 Last-Event-ID；
- **文本协议**：只支持 UTF-8 文本，二进制需 base64。

### 适用

通知、进度、日志、行情、AI 流式输出等单向推送场景。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 310" role="img" aria-label="WebSocket 全双工与 SSE 单向推送的对比，以及选择依据">
    <defs>
      <marker id="wsArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="298" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">WebSocket 双向，SSE 单向；先看业务需要哪种通信方向</text>
    <text x="32" y="68" font-size="12" fill="var(--ink)">WebSocket</text>
    <text x="120" y="88" font-size="11" fill="var(--muted)" text-anchor="middle">客户端</text>
    <text x="620" y="88" font-size="11" fill="var(--muted)" text-anchor="middle">服务端</text>
    <line x1="120" y1="100" x2="120" y2="180" stroke="var(--line-strong)" stroke-width="1.2" />
    <line x1="620" y1="100" x2="620" y2="180" stroke="var(--line-strong)" stroke-width="1.2" />
    <line x1="126" y1="116" x2="614" y2="116" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#wsArrow)" />
    <line x1="614" y1="144" x2="126" y2="144" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#wsArrow)" />
    <line x1="126" y1="168" x2="614" y2="168" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#wsArrow)" />
    <text x="370" y="110" font-size="10" fill="var(--muted)" text-anchor="middle">双向随时发消息</text>
    <text x="370" y="190" font-size="10" fill="var(--muted)" text-anchor="middle">需要心跳与重连</text>
    <text x="32" y="226" font-size="12" fill="var(--ink)">SSE</text>
    <line x1="126" y1="240" x2="614" y2="240" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#wsArrow)" />
    <text x="370" y="234" font-size="10" fill="var(--muted)" text-anchor="middle">只支持服务端 → 客户端</text>
    <text x="370" y="260" font-size="10" fill="var(--muted)" text-anchor="middle">EventSource 自动重连，普通 HTTP 即可</text>
    <text x="32" y="292" font-size="10.5" fill="var(--muted)">选型：需要双向、高频、二进制选 WebSocket；只需服务端推送、想简单部署选 SSE。</text>
  </svg>
  <figcaption>双向交互用 WebSocket，单向推送用 SSE；SSE 的部署与重连成本更低，WebSocket 的能力更强。</figcaption>
</figure>

## 对比与选型

| 维度 | WebSocket | SSE |
|---|---|---|
| 方向 | 全双工 | 服务端 → 客户端 |
| 协议 | HTTP Upgrade 后独立协议 | 普通 HTTP |
| 数据 | 文本与二进制 | UTF-8 文本 |
| 重连 | 自己实现 | EventSource 内置 |
| 代理兼容 | 需要支持 Upgrade | 普通 HTTP，易穿透 |
| 适用 | 聊天、协同、游戏 | 通知、进度、AI 流式 |

需要客户端频繁上行（聊天、协同）选 WebSocket；只需服务端推送（通知、日志、AI 输出）选 SSE，实现与运维成本都更低。

## 工程要点

- **心跳**：WebSocket 定时 ping/pong，SSE 定时发注释行，防止代理断连；
- **鉴权**：握手时校验 Cookie / token 与 Origin，别只依赖 URL 参数；
- **重连**：指数退避，避免服务端重启时被瞬间打满；
- **连接数**：单机连接数有上限，多实例要按连接做负载均衡或使用消息总线广播；
- **消息顺序**：WebSocket 帧有序，但重连后要按业务 id 去重；
- **背压**：客户端消费慢时服务端要限速，防止内存堆积。

## 小结

- WebSocket 通过 HTTP Upgrade 建立全双工连接，适合双向高频场景；
- SSE 是普通 HTTP 的单向事件流，自动重连、部署简单；
- 选型先看通信方向与数据形态，再看代理兼容与重连成本；
- 长连接必须做心跳、鉴权、重连与连接数管理；
- 重连后的消息去重要靠业务 id，不能依赖连接本身。