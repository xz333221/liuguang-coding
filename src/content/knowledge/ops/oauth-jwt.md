---
title: OAuth 2.0 与 JWT：授权与令牌
summary: 'OAuth 2.0 解决「第三方应用如何在不拿用户密码的前提下访问资源」，核心是授权码流程与 access token。JWT 是一种自包含的令牌格式，用签名保证不可篡改，适合无状态校验，但不能替代撤销机制与最小权限设计。'
category: ops
node: ops-oauth-jwt
order: 304
level: 进阶
tags: [OAuth 2.0, JWT, access token, 授权码, 刷新令牌]
updated: 2026-12-08
mindmap: oauth-jwt.mindmap.json
terms: ['jwt']
sources:
  - title: OAuth 2.0 · RFC 6749
    url: https://www.rfc-editor.org/rfc/rfc6749
    note: 四种授权方式与令牌流程的规范定义。
  - title: OAuth 2.0 Security Best Current Practice
    url: https://www.rfc-editor.org/rfc/rfc9700
    note: 授权码 + PKCE、重定向与令牌安全建议。
  - title: JWT · RFC 7519
    url: https://www.rfc-editor.org/rfc/rfc7519
    note: JWT 的结构、声明与签名机制。
---

「用微信登录」「授权 GitHub 访问仓库」背后都是 OAuth。它解决的核心问题：用户要把自己在某服务上的部分权限授予第三方应用，又不能把密码交出去。

## 四个角色

| 角色 | 说明 |
|---|---|
| Resource Owner | 用户，资源的所有者 |
| Client | 第三方应用 |
| Authorization Server | 授权服务器，发令牌 |
| Resource Server | 资源服务器，校验令牌并提供数据 |

## 授权码流程

最常用的授权码模式（Authorization Code + PKCE）：

1. 客户端把用户重定向到授权服务器，带 `client_id`、`redirect_uri`、`scope`、`state`、`code_challenge`；
2. 用户在授权服务器登录并同意授权；
3. 授权服务器把浏览器重定向回 `redirect_uri`，带一次性 `code`；
4. 客户端用 `code` + `code_verifier` 换 `access_token` 与 `refresh_token`；
5. 客户端用 access token 访问资源服务器。

`state` 防 CSRF，PKCE 防授权码被截获后滥用。移动端与单页应用不应使用客户端密钥，PKCE 是必需项。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="OAuth 2.0 授权码流程：客户端跳转授权服务器、用户授权、回调拿 code、换 token、访问资源">
    <defs>
      <marker id="oauthArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">授权码流程：密码只交给授权服务器，第三方拿的是有时效的令牌</text>
    <text x="88" y="66" font-size="11" fill="var(--ink)" text-anchor="middle">用户</text>
    <text x="300" y="66" font-size="11" fill="var(--ink)" text-anchor="middle">客户端</text>
    <text x="520" y="66" font-size="11" fill="var(--ink)" text-anchor="middle">授权服务器</text>
    <text x="690" y="66" font-size="11" fill="var(--ink)" text-anchor="middle">资源服务器</text>
    <line x1="88" y1="80" x2="88" y2="290" stroke="var(--line-strong)" stroke-width="1.1" />
    <line x1="300" y1="80" x2="300" y2="290" stroke="var(--line-strong)" stroke-width="1.1" />
    <line x1="520" y1="80" x2="520" y2="290" stroke="var(--line-strong)" stroke-width="1.1" />
    <line x1="690" y1="80" x2="690" y2="290" stroke="var(--line-strong)" stroke-width="1.1" />
    <line x1="306" y1="102" x2="514" y2="102" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#oauthArrow)" />
    <text x="410" y="94" font-size="10" fill="var(--muted)" text-anchor="middle">① 重定向到授权页（state + PKCE）</text>
    <line x1="94" y1="132" x2="514" y2="132" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#oauthArrow)" />
    <text x="300" y="124" font-size="10" fill="var(--muted)" text-anchor="middle">② 用户登录并同意授权</text>
    <line x1="514" y1="162" x2="306" y2="162" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#oauthArrow)" />
    <text x="410" y="154" font-size="10" fill="var(--muted)" text-anchor="middle">③ 回调带一次性 code</text>
    <line x1="306" y1="192" x2="514" y2="192" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#oauthArrow)" />
    <text x="410" y="184" font-size="10" fill="var(--muted)" text-anchor="middle">④ code + verifier 换 access / refresh token</text>
    <line x1="306" y1="222" x2="684" y2="222" stroke="var(--accent)" stroke-width="1.3" marker-end="url(#oauthArrow)" />
    <text x="495" y="214" font-size="10" fill="var(--muted)" text-anchor="middle">⑤ 带 access token 访问资源</text>
    <text x="32" y="276" font-size="11" fill="var(--muted)">access token 有效期短，refresh token 用于续期；refresh token 必须安全存储并支持撤销。</text>
    <text x="32" y="300" font-size="11" fill="var(--muted)">state 防 CSRF，PKCE 防授权码劫持；移动端与 SPA 不能保存 client_secret。</text>
  </svg>
  <figcaption>OAuth 的关键是令牌而不是密码：授权服务器发短期令牌，客户端拿令牌访问，用户可随时撤销。</figcaption>
</figure>

## 其他授权方式

| 方式 | 适用 | 说明 |
|---|---|---|
| 授权码 + PKCE | Web、移动端、SPA | 推荐，最安全 |
| 客户端凭证 | 服务间调用 | 无用户参与，用 client_id/secret |
| 设备码 | 电视、CLI | 用户在另一设备输入验证码 |
| 隐式模式 | 已淘汰 | token 直接出现在 URL，不再使用 |
| 密码模式 | 已淘汰 | 第三方接触用户密码，禁止 |

## JWT 是什么

JWT（JSON Web Token）由三段 base64url 字符串组成：

```text
header.payload.signature
```

- header：算法与类型，如 `{"alg":"RS256","typ":"JWT"}`；
- payload：声明（claims），如 `sub`、`exp`、`scope`；
- signature：对前两段的签名，防篡改。

服务端验证签名与 `exp` 后即可信任 payload，无需查库，适合无状态校验。但要注意：

- **不能存放敏感信息**：payload 只是 base64，不是加密；
- **算法校验是前提**：拒绝 `none` 与不匹配的算法；
- **设置短过期**：配合 refresh token；
- **撤销困难**：JWT 自包含，签发后到期前都有效，需要黑名单或短有效期加刷新。

## 安全清单

- 使用授权码 + PKCE，不用隐式与密码模式；
- `redirect_uri` 严格白名单，防止开放重定向；
- `state` 随机且校验，PKCE `code_verifier` 不可复用；
- access token 短有效期，refresh token 轮换并支持撤销；
- JWT 校验签名、`iss`、`aud`、`exp`、`nbf`；
- 令牌放 Authorization 头，避免出现在 URL 与日志；
- 按最小权限申请 scope，定期审计授权。

## 小结

- OAuth 2.0 解决第三方授权，核心是授权码 + PKCE 与短期令牌；
- access token 访问资源，refresh token 续期并支持撤销；
- JWT 是自包含令牌格式，适合无状态校验，但不能存敏感信息；
- JWT 签发后难以撤销，要用短有效期、黑名单或令牌版本控制；
- 安全依赖白名单、state、PKCE、算法校验与最小权限。