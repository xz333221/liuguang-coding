---
title: HTTP 协议：请求、响应与状态码
summary: 'HTTP 是请求-响应式应用层协议：客户端发请求行、头部与报文 body，服务端回状态行、头部与响应体。方法决定语义与幂等性，状态码分五类表达结果，头部承载内容协商、认证与缓存控制。'
category: ops
node: ops-http-basics
order: 300
level: 入门
tags: [HTTP, 状态码, 请求方法, 报文, 幂等]
updated: 2026-12-08
mindmap: http-basics.mindmap.json
terms: ['sni']
sources:
  - title: MDN · HTTP
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP
    note: HTTP 报文、方法、状态码与头部的完整参考。
  - title: RFC 9110 · HTTP Semantics
    url: https://www.rfc-editor.org/rfc/rfc9110
    note: HTTP 方法语义、幂等性与状态码的规范定义。
---

排查接口问题时，先看懂一次 HTTP 交互：请求发了什么、服务端回了什么、状态码说明什么。协议细节清楚，抓包和日志才有意义。

## 一次请求与响应

HTTP/1.1 的请求报文：

```text
GET /api/users/42 HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer eyJhbGci...
```

响应报文：

```text
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: max-age=60

{"id":42,"name":"xu"}
```

请求行由方法、路径、协议版本组成；响应行由版本、状态码、原因短语组成。头部是键值对，空行之后是 body。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 310" role="img" aria-label="HTTP 请求与响应的报文结构及常见状态码分类">
    <defs>
      <marker id="httpArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="298" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">请求与响应结构对称：起始行、头部、空行、body</text>
    <rect x="32" y="56" width="300" height="150" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="48" y="82" font-size="12" fill="var(--ink)">请求</text>
    <text x="48" y="106" font-size="10.5" fill="var(--muted)">GET /api/users/42 HTTP/1.1</text>
    <text x="48" y="128" font-size="10.5" fill="var(--muted)">Host: api.example.com</text>
    <text x="48" y="150" font-size="10.5" fill="var(--muted)">Accept / Authorization / Cookie</text>
    <text x="48" y="172" font-size="10.5" fill="var(--muted)">空行 + body（GET 通常为空）</text>
    <rect x="388" y="56" width="340" height="150" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="404" y="82" font-size="12" fill="var(--ink)">响应</text>
    <text x="404" y="106" font-size="10.5" fill="var(--muted)">HTTP/1.1 200 OK</text>
    <text x="404" y="128" font-size="10.5" fill="var(--muted)">Content-Type: application/json</text>
    <text x="404" y="150" font-size="10.5" fill="var(--muted)">Cache-Control / Set-Cookie</text>
    <text x="404" y="172" font-size="10.5" fill="var(--muted)">空行 + body</text>
    <line x1="334" y1="130" x2="382" y2="130" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#httpArrow)" />
    <text x="32" y="244" font-size="12" fill="var(--ink)">状态码五类</text>
    <rect x="32" y="254" width="130" height="34" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="97" y="276" font-size="10.5" fill="var(--ink)" text-anchor="middle">1xx 信息</text>
    <rect x="172" y="254" width="130" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="237" y="276" font-size="10.5" fill="var(--ink)" text-anchor="middle">2xx 成功</text>
    <rect x="312" y="254" width="130" height="34" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="377" y="276" font-size="10.5" fill="var(--ink)" text-anchor="middle">3xx 重定向</text>
    <rect x="452" y="254" width="130" height="34" rx="6" fill="var(--wrong)" fill-opacity="0.14" stroke="var(--wrong)" />
    <text x="517" y="276" font-size="10.5" fill="var(--ink)" text-anchor="middle">4xx 客户端错误</text>
    <rect x="592" y="254" width="136" height="34" rx="6" fill="var(--wrong)" fill-opacity="0.22" stroke="var(--wrong)" />
    <text x="660" y="276" font-size="10.5" fill="var(--ink)" text-anchor="middle">5xx 服务端错误</text>
  </svg>
  <figcaption>状态码先看首位：2xx 成功、3xx 需要跟随重定向、4xx 怪请求、5xx 怪服务端。</figcaption>
</figure>

## 方法的语义

| 方法 | 用途 | 幂等 | 安全 |
|---|---|---|---|
| GET | 读取资源 | 是 | 是 |
| POST | 创建或执行操作 | 否 | 否 |
| PUT | 整体替换 | 是 | 否 |
| PATCH | 部分更新 | 否（按实现） | 否 |
| DELETE | 删除资源 | 是 | 否 |
| HEAD | 只取头部 | 是 | 是 |
| OPTIONS | 查询支持的方法 | 是 | 是 |

幂等指执行一次与多次结果相同，重试安全。GET、PUT、DELETE 幂等，POST 通常不幂等，重试可能重复下单。做接口重试与补偿时，幂等性是设计前提。

## 常见状态码

- **200 OK**：成功，body 里有结果；
- **201 Created**：创建成功，Location 头指向新资源；
- **204 No Content**：成功但无 body，常用于 DELETE；
- **301 / 302**：永久 / 临时重定向，注意对 SEO 与缓存的影响；
- **304 Not Modified**：协商缓存命中，body 为空；
- **400 Bad Request**：参数格式或语义错误；
- **401 Unauthorized**：未认证或凭证失效；
- **403 Forbidden**：已认证但无权限；
- **404 Not Found**：资源不存在；
- **409 Conflict**：状态冲突，如重复创建；
- **422 Unprocessable Entity**：格式正确但业务校验失败；
- **429 Too Many Requests**：限流；
- **500 Internal Server Error**：未捕获的服务端异常；
- **502 Bad Gateway**：网关收到上游非法响应；
- **503 Service Unavailable**：服务不可用，通常带 Retry-After；
- **504 Gateway Timeout**：网关等上游超时。

区分 401 与 403、502 与 504，是排障的基本功。

## 关键头部

| 头部 | 作用 |
|---|---|
| Host | 目标域名，虚拟主机与 TLS SNI 的基础 |
| Content-Type | body 的媒体类型与编码 |
| Content-Length | body 字节数；分块传输时用 Transfer-Encoding |
| Authorization | 认证凭证，如 Bearer token |
| Cookie / Set-Cookie | 会话状态 |
| Cache-Control | 缓存策略 |
| Accept / Accept-Encoding | 内容协商，如 JSON、gzip |

## 连接与复用

HTTP/1.0 默认每次请求新建 TCP 连接；HTTP/1.1 默认 keep-alive，复用连接减少握手开销。浏览器对同一域名通常并发 6 个连接，超出要排队，这也是静态资源分域名部署的历史原因之一。

## 小结

- HTTP 是请求-响应协议，报文由起始行、头部、空行与 body 组成；
- 方法有安全与幂等语义，重试设计要依赖幂等；
- 状态码按首位分类，401/403、502/504 要分清；
- 关键头部控制内容类型、认证、缓存与连接；
- HTTP/1.1 默认复用连接，并发连接数影响页面加载。