---
title: Cookie、SameSite 与跨域
summary: 'Cookie 是浏览器保存的键值数据，通过 Domain、Path、Expires、HttpOnly、Secure 与 SameSite 控制作用域与安全。SameSite 缓解 CSRF，CORS 控制跨域读取，两者解决不同问题，不能互相替代。'
category: ops
node: ops-cookie-samesite
order: 306
level: 进阶
tags: [Cookie, SameSite, CORS, CSRF, 跨域]
updated: 2026-12-08
mindmap: cookie-samesite.mindmap.json
terms: ['cors', 'xss', 'csrf']
sources:
  - title: MDN · Set-Cookie
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Set-Cookie
    note: Cookie 属性、作用域与安全限制。
  - title: MDN · SameSite cookies
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Set-Cookie/SameSite
    note: SameSite 三种取值与跨站行为。
  - title: MDN · CORS
    url: https://developer.mozilla.org/zh-CN/docs/Web/HTTP/CORS
    note: 跨域请求的预检、响应头与凭证模式。
---

登录态、购物车、偏好设置常放在 Cookie 里。Cookie 的域、路径、有效期与安全属性配置错误，会带来登录失效、CSRF 与信息泄露。跨域问题则经常与 Cookie 混在一起讨论，实际是两套机制。

## Cookie 的基本属性

```text
Set-Cookie: session=abc123; Domain=example.com; Path=/;
            Expires=Wed, 09 Dec 2026 00:00:00 GMT;
            HttpOnly; Secure; SameSite=Lax
```

| 属性 | 作用 |
|---|---|
| Domain | 允许携带 Cookie 的域名，默认仅当前主机 |
| Path | 允许携带的路径前缀 |
| Expires / Max-Age | 过期时间；不设则为会话 Cookie |
| HttpOnly | 禁止 JavaScript 读取，缓解 XSS 盗取 |
| Secure | 仅通过 HTTPS 发送 |
| SameSite | 是否允许跨站请求携带 |

## SameSite 三种取值

| 取值 | 行为 | 适用 |
|---|---|---|
| Strict | 任何跨站请求都不携带 | 高敏感操作 |
| Lax（现代浏览器默认） | 顶级导航 GET 携带，跨站 POST 不携带 | 大多数站点 |
| None | 跨站请求携带，必须同时设 Secure | 第三方嵌入与跨域 SSO |

SameSite=Lax 能挡住大部分 CSRF：攻击者从恶意站点发起的表单 POST 不会带 Cookie。涉及资金、改密等操作还要配合 CSRF token。

## Cookie 与 CSRF

CSRF 的原理：用户已登录 A 站，访问恶意 B 站，B 站自动向 A 站发请求，浏览器会自动带上 A 站的 Cookie。

防护组合：

- SameSite=Lax / Strict；
- CSRF token：表单或请求头带随机 token，服务端校验；
- 校验 Origin / Referer；
- 敏感操作二次确认或验证码。

SameSite 是浏览器层防线，CSRF token 是应用层防线，两者叠加更稳。

## Cookie 与 CORS

CORS（跨源资源共享）控制的是「一个源的脚本能否读取另一个源的响应」。跨域请求要带 Cookie 时：

- 前端 `fetch` 设置 `credentials: 'include'`；
- 服务端 `Access-Control-Allow-Origin` 不能为 `*`，必须是具体源；
- 服务端设置 `Access-Control-Allow-Credentials: true`；
- 预检请求 `OPTIONS` 要正确响应。

Cookie 的 Domain 决定「发给哪个域」，CORS 决定「脚本能不能读响应」。两者解决不同问题：Cookie 不是跨域限制，CORS 也不是 CSRF 防护。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="Cookie 作用域与 SameSite 行为：同站请求携带 Cookie，跨站请求按 SameSite 取值决定是否携带">
    <defs>
      <marker id="cookieArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">Cookie 发不发，看 Domain 与 SameSite；脚本能不能读，看 CORS</text>
    <rect x="32" y="60" width="200" height="80" rx="9" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="132" y="88" font-size="11.5" fill="var(--ink)" text-anchor="middle">example.com</text>
    <text x="132" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">当前站点（同站）</text>
    <rect x="420" y="60" width="200" height="80" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="520" y="88" font-size="11.5" fill="var(--ink)" text-anchor="middle">evil.com</text>
    <text x="520" y="112" font-size="10" fill="var(--muted)" text-anchor="middle">恶意站点（跨站）</text>
    <line x1="234" y1="100" x2="414" y2="100" stroke="var(--wrong)" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#cookieArrow)" />
    <text x="324" y="92" font-size="10" fill="var(--wrong)" text-anchor="middle">发起请求</text>
    <rect x="32" y="168" width="696" height="52" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="48" y="190" font-size="11" fill="var(--ink)">SameSite=Strict：跨站请求不带 Cookie，最安全，第三方登录可能受影响。</text>
    <text x="48" y="210" font-size="11" fill="var(--muted)">SameSite=Lax：顶级导航 GET 带，跨站 POST 不带；SameSite=None：都带，必须 Secure。</text>
    <rect x="32" y="236" width="336" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="48" y="258" font-size="11" fill="var(--ink)">HttpOnly + Secure</text>
    <text x="48" y="280" font-size="10.5" fill="var(--muted)">防 JS 读取、只走 HTTPS</text>
    <rect x="392" y="236" width="336" height="58" rx="8" fill="var(--canvas)" stroke="var(--line)" />
    <text x="408" y="258" font-size="11" fill="var(--ink)">CORS：Access-Control-Allow-Origin</text>
    <text x="408" y="280" font-size="10.5" fill="var(--muted)">控制脚本能否读取响应，与 Cookie 是两回事</text>
  </svg>
  <figcaption>SameSite 管「跨站请求带不带 Cookie」，CORS 管「跨源脚本能不能读响应」，两者不能互相替代。</figcaption>
</figure>

## 常见问题

- **Cookie 带不上**：Domain 配置过窄或过宽、Path 不匹配、Secure 但站点是 HTTP；
- **跨域登录失效**：`credentials` 未设置、Allow-Origin 为 `*`、SameSite=None 但没有 Secure；
- **子域共享**：Domain=.example.com 可让子域共享，注意安全边界；
- **Cookie 过大**：单域名 Cookie 约 4KB，全站请求都会带上，影响性能；
- **XSS 盗取**：HttpOnly 只能防读取，不能防 XSS 发起请求，根本仍是防注入。

## 小结

- Cookie 通过 Domain、Path、Expires、HttpOnly、Secure、SameSite 控制作用域与安全；
- SameSite 是 CSRF 的第一道防线，Lax 是现代浏览器默认值；
- CORS 控制跨源读取，跨域带 Cookie 需要 credentials 与具体 Origin；
- Cookie 与 CORS 解决不同问题，CSRF token 仍不可少；
- HttpOnly 防读取，防不住 XSS 发起请求，根因仍是输入与输出安全。