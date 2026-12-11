---
title: HTTP/2 与 HTTP/3：多路复用与 QUIC
summary: 'HTTP/1.1 的队头阻塞、头部冗余与连接数限制催生了 HTTP/2：二进制分帧、多路复用、HPACK 头部压缩。HTTP/3 进一步改用 QUIC over UDP，解决 TCP 层队头阻塞，支持 0-RTT 与连接迁移，适合弱网与移动场景。'
category: ops
node: ops-http2-http3
order: 302
level: 进阶
tags: [HTTP/2, HTTP/3, QUIC, 多路复用, HPACK]
updated: 2026-12-08
mindmap: http2-http3.mindmap.json
terms: ['tcp', 'http-2']
sources:
  - title: MDN · HTTP/2
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/HTTP2
    note: HTTP/2 二进制分帧、多路复用与服务器推送。
  - title: RFC 9113 · HTTP/2
    url: https://www.rfc-editor.org/rfc/rfc9113
    note: HTTP/2 协议规范与帧格式。
  - title: Cloudflare · HTTP/3
    url: https://developers.cloudflare.com/http3/
    note: QUIC 与 HTTP/3 的机制、部署与兼容性。
---

HTTP/1.1 在页面资源多、移动网络差的场景下暴露出三个问题：队头阻塞、头部重复、并发连接有限。HTTP/2 与 HTTP/3 分别从不同层解决这些问题。

## HTTP/1.1 的限制

- **应用层队头阻塞**：同一连接上的请求必须按顺序响应，前一个慢会堵住后面的请求；
- **头部冗余**：每个请求都带完整的 Cookie 与 User-Agent，重复传输；
- **并发连接有限**：浏览器对同一域名通常只开 6 个连接，超出排队。

常见的优化手段（域名分片、雪碧图、资源合并）都是为了绕过这些限制。

## HTTP/2 的关键变化

### 二进制分帧

HTTP/2 把报文拆成二进制帧（HEADERS、DATA 等），在一条 TCP 连接上交错发送。接收方按流 id 重组，不再要求整条响应按顺序。

### 多路复用

一条连接可同时跑多个流，每个请求对应一个流 id。慢请求只阻塞自己的流，不再堵住其他请求。

### HPACK 头部压缩

客户端与服务端各维护一张头部表，重复出现的头部只发索引，大幅减少 Cookie 与 User-Agent 的重复传输。

### 服务器推送（已弃用）

早期规范允许服务端主动推送资源，实践效果不佳（缓存复杂、浪费带宽），主流浏览器已移除支持，不要依赖。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="HTTP/1.1、HTTP/2 与 HTTP/3 的对比：串行队列、单连接多路复用、QUIC 上多路复用与连接迁移">
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">三代协议解决的核心问题不同</text>
    <text x="32" y="66" font-size="12" fill="var(--ink)">HTTP/1.1</text>
    <rect x="120" y="52" width="90" height="28" rx="5" fill="var(--canvas)" stroke="var(--line)" />
    <text x="165" y="71" font-size="10" fill="var(--muted)" text-anchor="middle">请求 A</text>
    <rect x="220" y="52" width="90" height="28" rx="5" fill="var(--canvas)" stroke="var(--line)" />
    <text x="265" y="71" font-size="10" fill="var(--muted)" text-anchor="middle">请求 B 排队</text>
    <rect x="320" y="52" width="90" height="28" rx="5" fill="var(--wrong)" fill-opacity="0.16" stroke="var(--wrong)" />
    <text x="365" y="71" font-size="10" fill="var(--muted)" text-anchor="middle">A 慢则全堵</text>
    <text x="32" y="126" font-size="12" fill="var(--ink)">HTTP/2</text>
    <rect x="120" y="112" width="90" height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="165" y="131" font-size="10" fill="var(--ink)" text-anchor="middle">流 1</text>
    <rect x="220" y="112" width="90" height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="265" y="131" font-size="10" fill="var(--ink)" text-anchor="middle">流 2</text>
    <rect x="320" y="112" width="90" height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="365" y="131" font-size="10" fill="var(--ink)" text-anchor="middle">流 3</text>
    <text x="440" y="131" font-size="10.5" fill="var(--muted)">一条 TCP 连接多路复用</text>
    <text x="32" y="186" font-size="12" fill="var(--ink)">HTTP/3</text>
    <rect x="120" y="172" width="90" height="28" rx="5" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="165" y="191" font-size="10" fill="var(--ink)" text-anchor="middle">流 1</text>
    <rect x="220" y="172" width="90" height="28" rx="5" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="265" y="191" font-size="10" fill="var(--ink)" text-anchor="middle">流 2</text>
    <rect x="320" y="172" width="90" height="28" rx="5" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="365" y="191" font-size="10" fill="var(--ink)" text-anchor="middle">流 3</text>
    <text x="440" y="191" font-size="10.5" fill="var(--muted)">QUIC over UDP，流间无队头阻塞</text>
    <rect x="32" y="222" width="696" height="84" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="246" font-size="11" fill="var(--ink)">HTTP/2：解决应用层队头阻塞，但 TCP 丢包仍会阻塞所有流（传输层队头阻塞）。</text>
    <text x="48" y="268" font-size="11" fill="var(--muted)">HTTP/3：QUIC 在 UDP 上实现可靠传输，每个流独立重传；支持 0-RTT 与连接迁移（切换 Wi-Fi / 4G 不断线）。</text>
    <text x="48" y="290" font-size="11" fill="var(--muted)">部署：HTTP/2 需要 TLS + ALPN h2；HTTP/3 需要支持 QUIC 的服务器与 CDN，常用 Alt-Svc 通告。</text>
  </svg>
  <figcaption>HTTP/2 用多路复用解决应用层排队，HTTP/3 用 QUIC 解决 TCP 丢包造成的传输层排队。</figcaption>
</figure>

## HTTP/3 与 QUIC

HTTP/3 不再基于 TCP，而是跑在 QUIC 上：

- **基于 UDP**：在用户态实现可靠传输、拥塞控制与加密（TLS 1.3 内置）；
- **流级独立**：某个流丢包只影响该流，其他流继续；
- **0-RTT**：恢复连接时可复用会话，减少握手延迟；同样有重放风险；
- **连接迁移**：用连接 id 标识连接，手机从 Wi-Fi 切到 4G 时连接不断；
- **头部压缩**：QPACK，针对乱序传输优化。

代价：UDP 在部分企业网络被限制；服务端与 CDN 支持度要确认；排障工具与经验相对少。

## 部署与验证

- 服务器开启 HTTP/2：Nginx `listen 443 ssl http2;`（新版本用 `http2 on;`）；
- 开启 HTTP/3：Nginx 需 1.25+ 并编译 QUIC 模块，或使用 CDN；
- 用 `curl -I --http2 https://example.com` 验证协议版本；
- 浏览器 DevTools 的 Protocol 列显示 h2 / h3；
- 通过 `Alt-Svc` 响应头通告 HTTP/3 可用。

## 优化建议

- 上了 HTTP/2/3 后，不再需要域名分片与大量资源合并，按缓存策略拆分文件更合适；
- 关键资源用 preload / early hints；
- 开启 TLS 1.3 与 Brotli 压缩；
- 监控 TTFB、连接复用率与协议分布；
- 弱网场景优先验证 HTTP/3 的收益。

## 小结

- HTTP/1.1 有应用层队头阻塞、头部冗余与并发连接限制；
- HTTP/2 用二进制分帧、多路复用与 HPACK 解决应用层问题；
- HTTP/3 用 QUIC 解决 TCP 层队头阻塞，支持 0-RTT 与连接迁移；
- 部署需要 TLS、ALPN 与服务器/CDN 支持，用 curl 与 DevTools 验证；
- 协议升级后资源拆分策略要相应调整。