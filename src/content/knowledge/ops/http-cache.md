---
title: HTTP 缓存与代理：强缓存与协商缓存
summary: 'HTTP 缓存分强缓存与协商缓存：Cache-Control 与 Expires 决定浏览器是否直接使用本地副本，ETag 与 Last-Modified 让浏览器发条件请求验证是否更新。代理与 CDN 在此基础上加一层共享缓存，命中率决定回源压力与访问速度。'
category: ops
node: ops-http-cache
order: 307
level: 进阶
tags: [HTTP 缓存, Cache-Control, ETag, CDN, 代理]
updated: 2026-12-08
mindmap: http-cache.mindmap.json
terms: ['cdn']
sources:
  - title: MDN · HTTP caching
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Caching
    note: 强缓存、协商缓存与缓存头部的完整说明。
  - title: RFC 9111 · HTTP Caching
    url: https://www.rfc-editor.org/rfc/rfc9111
    note: 缓存行为、新鲜度与验证的规范定义。
  - title: web.dev · HTTP caching
    url: https://web.dev/articles/http-cache
    note: 缓存策略与最佳实践。
---

同一个 CSS 文件被访问一百万次，如果每次都回源，服务器和带宽都受不了。HTTP 缓存让浏览器与代理保存副本，按规则决定直接用、验证后再用，还是重新拉取。

## 两类缓存

| 类型 | 判断依据 | 结果 |
|---|---|---|
| 强缓存 | Cache-Control / Expires | 未过期直接用本地副本，不发请求 |
| 协商缓存 | ETag / Last-Modified | 发条件请求，304 则用本地副本 |

强缓存命中时浏览器连请求都不发，速度最快；协商缓存至少一次往返，但能保证内容最新。

## 强缓存头部

```text
Cache-Control: public, max-age=31536000, immutable
Cache-Control: no-cache
Cache-Control: no-store
```

| 指令 | 含义 |
|---|---|
| max-age | 新鲜期，单位秒 |
| public / private | 是否允许共享缓存（CDN）保存 |
| no-cache | 可以缓存，但每次使用前要验证 |
| no-store | 完全不缓存 |
| immutable | 内容永不变化，刷新也不重新验证 |
| s-maxage | 共享缓存的 max-age，覆盖 max-age |

`no-cache` 容易被误解为「不缓存」，实际是「使用前必须验证」。真正不缓存用 `no-store`。

## 协商缓存头部

```text
ETag: "abc123"
Last-Modified: Wed, 09 Dec 2026 00:00:00 GMT
```

浏览器下次请求带上：

```text
If-None-Match: "abc123"
If-Modified-Since: Wed, 09 Dec 2026 00:00:00 GMT
```

服务端比对后返回 304 Not Modified（无 body）或 200 加新内容。ETag 精度更高，优先使用；Last-Modified 作为兜底。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="HTTP 缓存决策流程：先看强缓存是否新鲜，过期后发条件请求，304 用本地副本，200 更新缓存">
    <defs>
      <marker id="cacheArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">缓存决策：先强缓存，再协商缓存，最后才回源</text>
    <rect x="32" y="58" width="150" height="52" rx="7" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="107" y="80" font-size="11" fill="var(--ink)" text-anchor="middle">浏览器请求</text>
    <text x="107" y="98" font-size="9.5" fill="var(--muted)" text-anchor="middle">本地有副本？</text>
    <rect x="222" y="58" width="170" height="52" rx="7" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="307" y="80" font-size="11" fill="var(--ink)" text-anchor="middle">强缓存新鲜？</text>
    <text x="307" y="98" font-size="9.5" fill="var(--muted)" text-anchor="middle">max-age 未过期</text>
    <rect x="432" y="58" width="150" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="507" y="80" font-size="11" fill="var(--ink)" text-anchor="middle">发条件请求</text>
    <text x="507" y="98" font-size="9.5" fill="var(--muted)" text-anchor="middle">If-None-Match</text>
    <rect x="622" y="58" width="106" height="52" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="675" y="80" font-size="11" fill="var(--ink)" text-anchor="middle">服务端</text>
    <text x="675" y="98" font-size="9.5" fill="var(--muted)" text-anchor="middle">比对 ETag</text>
    <g stroke="var(--accent)" stroke-width="1.4">
      <line x1="182" y1="84" x2="216" y2="84" marker-end="url(#cacheArrow)" />
      <line x1="392" y1="84" x2="426" y2="84" marker-end="url(#cacheArrow)" />
      <line x1="582" y1="84" x2="616" y2="84" marker-end="url(#cacheArrow)" />
    </g>
    <rect x="222" y="164" width="170" height="52" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="307" y="186" font-size="11" fill="var(--ink)" text-anchor="middle">直接用本地副本</text>
    <text x="307" y="204" font-size="9.5" fill="var(--muted)" text-anchor="middle">不发请求，最快</text>
    <rect x="432" y="164" width="150" height="52" rx="7" fill="var(--canvas)" stroke="var(--line)" />
    <text x="507" y="186" font-size="11" fill="var(--ink)" text-anchor="middle">304 Not Modified</text>
    <text x="507" y="204" font-size="9.5" fill="var(--muted)" text-anchor="middle">用本地副本</text>
    <rect x="622" y="164" width="106" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="675" y="186" font-size="11" fill="var(--ink)" text-anchor="middle">200 新内容</text>
    <text x="675" y="204" font-size="9.5" fill="var(--muted)" text-anchor="middle">更新缓存</text>
    <line x1="307" y1="110" x2="307" y2="158" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#cacheArrow)" />
    <text x="318" y="140" font-size="9.5" fill="var(--accent)">命中</text>
    <line x1="507" y1="110" x2="507" y2="158" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#cacheArrow)" />
    <line x1="675" y1="110" x2="675" y2="158" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#cacheArrow)" />
    <text x="32" y="256" font-size="11" fill="var(--muted)">HTML 用 no-cache 或短 max-age，保证能及时更新；带哈希的 JS/CSS 用 max-age 一年 + immutable。</text>
    <text x="32" y="280" font-size="11" fill="var(--muted)">CDN 命中看 s-maxage 与 Cache-Control: public；源站可通过 Cache-Control: private 禁止 CDN 缓存敏感内容。</text>
    <text x="32" y="304" font-size="11" fill="var(--muted)">发布新版本时换文件名哈希，旧缓存自然失效，不需要强制刷新。</text>
  </svg>
  <figcaption>强缓存负责快，协商缓存负责准；HTML 短缓存、静态资源长缓存加哈希，是通用策略。</figcaption>
</figure>

## 代理与 CDN

共享缓存（CDN、反向代理）在浏览器之外再加一层：

- `Cache-Control: public` 允许 CDN 缓存；
- `s-maxage` 控制 CDN 的新鲜期，优先于 max-age；
- `private` 禁止 CDN 缓存用户相关响应；
- CDN 回源率越低，源站压力越小，但内容更新延迟越大；
- 发布时用文件哈希或主动刷新 CDN 缓存。

## 缓存策略

| 资源 | 策略 |
|---|---|
| HTML | `no-cache` 或 `max-age=0`，每次验证 |
| 带哈希的 JS/CSS | `max-age=31536000, immutable` |
| 图片与字体 | 长缓存 + 哈希文件名 |
| API 数据 | 按业务定，公开数据可短缓存，用户数据 private/no-store |
| 敏感响应 | `no-store`，禁止任何缓存 |

## 排查缓存问题

- **改了代码不生效**：HTML 被强缓存，或 CDN 没刷新；
- **用户看到旧版本**：文件名没带哈希，缓存无法区分版本；
- **CDN 命中率低**：Cache-Control 为 private/no-store，或查询参数每次不同；
- **304 不返回**：ETag 每次变化（如包含时间戳），或服务端未处理条件请求；
- **缓存了用户数据**：共享缓存配置错误，检查 Vary 与 private。

## 小结

- 强缓存用 Cache-Control/Expires，未过期不发请求；
- 协商缓存用 ETag/Last-Modified，304 表示可继续用本地副本；
- `no-cache` 是使用前验证，`no-store` 才是完全不缓存；
- HTML 短缓存、静态资源长缓存加哈希，是通用组合；
- CDN 用 public 与 s-maxage 控制，敏感内容禁共享缓存。