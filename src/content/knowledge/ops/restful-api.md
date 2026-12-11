---
title: RESTful API 设计：资源、方法与错误
summary: 'REST 用资源与标准 HTTP 方法组织接口：URL 表示资源，方法表示动作，状态码表示结果。设计要统一命名、分页、过滤、错误结构与版本策略，并区分安全与幂等，让接口可预测、可缓存、可重试。'
category: ops
node: ops-restful-api
order: 305
level: 进阶
tags: [RESTful, API 设计, 状态码, 分页, 幂等]
updated: 2026-12-08
mindmap: restful-api.mindmap.json
terms: ['url', 'rest']
sources:
  - title: MDN · HTTP 方法
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Methods
    note: 方法与幂等、安全语义。
  - title: Microsoft · REST API 设计
    url: https://learn.microsoft.com/zh-cn/azure/architecture/best-practices/api-design
    note: 资源命名、分页、版本与错误处理建议。
  - title: Google · API 设计指南
    url: https://cloud.google.com/apis/design
    note: 资源导向设计与标准方法。
---

接口设计得好，调用方不用猜；设计得差，每个接口都像另一套系统。REST 的核心不复杂：用 URL 表示资源，用 HTTP 方法表示动作，用状态码表示结果。

## 资源与命名

- URL 用名词复数表示资源集合：`/users`、`/orders`；
- 单个资源用 id：`/users/42`；
- 子资源用层级：`/users/42/orders`；
- 动作尽量交给 HTTP 方法，避免 `/getUser`、`/deleteOrder` 这类动词路径；
- 统一小写与连字符：`/order-items`，不混用下划线与驼峰。

```text
GET    /users           # 列表
GET    /users/42        # 详情
POST   /users           # 创建
PUT    /users/42        # 整体替换
PATCH  /users/42        # 部分更新
DELETE /users/42        # 删除
GET    /users/42/orders # 某用户的订单
```

## 方法与状态码

| 动作 | 方法 | 成功状态码 |
|---|---|---|
| 查询列表 | GET | 200 |
| 查询详情 | GET | 200 / 404 |
| 创建 | POST | 201 + Location |
| 整体替换 | PUT | 200 / 204 |
| 部分更新 | PATCH | 200 / 204 |
| 删除 | DELETE | 204 / 404 |
| 触发操作 | POST | 202（异步） |

错误码要有语义：参数错误 400、未认证 401、无权限 403、不存在 404、冲突 409、校验失败 422、限流 429、服务端异常 500。

## 统一错误结构

```json
{
  "error": {
    "code": "ORDER_NOT_FOUND",
    "message": "订单不存在或已删除",
    "request_id": "req_01H...",
    "details": [{ "field": "order_id", "reason": "not found" }]
  }
}
```

`code` 供程序判断，`message` 给用户看，`request_id` 用于排查，`details` 标出具体字段。错误结构全站统一，客户端才能写出一套通用处理。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 310" role="img" aria-label="RESTful 接口设计要点：资源命名、HTTP 方法、状态码与统一错误结构">
    <rect x="6" y="6" width="748" height="298" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">REST 的四条主线：资源、方法、状态码、错误结构</text>
    <rect x="32" y="56" width="330" height="88" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="48" y="82" font-size="12" fill="var(--ink)">资源命名</text>
    <text x="48" y="106" font-size="10.5" fill="var(--muted)">/users、/users/42、/users/42/orders</text>
    <text x="48" y="128" font-size="10.5" fill="var(--muted)">名词复数、小写、连字符</text>
    <rect x="398" y="56" width="330" height="88" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="414" y="82" font-size="12" fill="var(--ink)">HTTP 方法</text>
    <text x="414" y="106" font-size="10.5" fill="var(--muted)">GET 查询、POST 创建、PUT 替换</text>
    <text x="414" y="128" font-size="10.5" fill="var(--muted)">PATCH 局部更新、DELETE 删除</text>
    <rect x="32" y="164" width="330" height="88" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="48" y="190" font-size="12" fill="var(--ink)">状态码</text>
    <text x="48" y="214" font-size="10.5" fill="var(--muted)">2xx 成功、4xx 客户端、5xx 服务端</text>
    <text x="48" y="236" font-size="10.5" fill="var(--muted)">401/403、409/422 要区分</text>
    <rect x="398" y="164" width="330" height="88" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="414" y="190" font-size="12" fill="var(--ink)">错误结构</text>
    <text x="414" y="214" font-size="10.5" fill="var(--muted)">code / message / request_id / details</text>
    <text x="414" y="236" font-size="10.5" fill="var(--muted)">全站统一，客户端一套处理</text>
    <text x="32" y="286" font-size="10.5" fill="var(--muted)">分页统一 limit/offset 或 cursor；过滤、排序、字段选择用查询参数；版本放 URL 前缀或请求头。</text>
  </svg>
  <figcaption>REST 的可预测性来自一致性：同一类资源用同一套命名、方法、状态码与错误结构。</figcaption>
</figure>

## 分页、过滤与排序

统一查询参数：

```text
GET /orders?status=paid&sort=-created_at&limit=20&cursor=eyJpZCI6...
```

- `limit` 限制条数，服务端设上限；
- `offset` 适合小数据，`cursor` 适合大数据与实时列表；
- 排序用 `sort=-created_at`，负号表示倒序；
- 返回 `next_cursor` 或 `total`，让客户端知道还有没有下一页。

## 版本策略

- URL 前缀：`/v1/users`，直观、易缓存；
- 请求头：`Accept: application/vnd.api.v2+json`，URL 干净但调试不便；
- 查询参数：`?version=2`，适合临时过渡。

版本升级要兼容：新增字段不破坏旧客户端，删除字段走弃用周期并提前通知。

## 幂等与重试

- GET、PUT、DELETE 天然幂等，可安全重试；
- POST 创建需要幂等键：客户端生成 `Idempotency-Key`，服务端缓存结果，重复请求返回同一结果；
- 支付、下单这类接口必须有幂等保护；
- 重试要配合指数退避与超时，避免雪崩。

## 其他建议

- 用 `Location` 返回新资源地址；
- 时间统一 UTC、ISO 8601；
- 金额用整数分或字符串，不用浮点；
- 字段命名统一 snake_case 或 camelCase；
- 文档提供 OpenAPI 描述，生成客户端与在线调试；
- 对敏感字段做权限控制与脱敏。

## 小结

- URL 表示资源，方法表示动作，状态码表示结果；
- 资源用名词复数与小写连字符，统一层级；
- 错误结构包含 code、message、request_id 与 details；
- 分页、排序、版本策略统一，避免每个接口一套；
- POST 用幂等键防重复，PUT/DELETE 可安全重试。