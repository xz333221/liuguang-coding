---
title: HTTPS 与 TLS：握手、证书与加密
summary: 'HTTPS 是 HTTP 加 TLS：用非对称加密协商会话密钥，再用对称加密传输数据，证书链验证服务端身份。TLS 1.3 把握手压缩到一次往返，部署时要配好证书链、SNI、HSTS 与安全套件，并用工具验证。'
category: ops
node: ops-https-tls
order: 301
level: 进阶
tags: [HTTPS, TLS, 证书, 握手, HSTS]
updated: 2026-12-08
mindmap: https-tls.mindmap.json
terms: ['tls', 'sni']
sources:
  - title: MDN · TLS
    url: https://developer.mozilla.org/zh-CN/docs/Web/Security/Transport_Layer_Security
    note: TLS 的作用、握手与证书验证。
  - title: RFC 8446 · TLS 1.3
    url: https://www.rfc-editor.org/rfc/rfc8446
    note: TLS 1.3 握手流程与密码套件。
  - title: Let's Encrypt · Docs
    url: https://letsencrypt.org/docs/
    note: 证书签发、续期与部署实践。
---

HTTP 明文传输，密码、Cookie、接口参数在路上都能被看到和篡改。HTTPS 用 TLS 在 TCP 之上建一条加密通道，同时验证「对面是不是真的那个网站」。

## 三件事

TLS 解决三个问题：

1. **机密性**：数据加密，中间人看不到内容；
2. **完整性**：篡改会被检测到；
3. **身份认证**：通过证书链确认服务端身份。

三者缺一不可。只加密不验证身份，中间人可以冒充服务端。

## 对称与非对称

- **非对称加密**（RSA、ECDHE）：公钥加密、私钥解密，计算慢，用于握手阶段交换密钥与签名；
- **对称加密**（AES-GCM、ChaCha20-Poly1305）：同一把密钥加解密，速度快，用于传输数据；
- **证书**：由 CA 用私钥签名，包含域名、公钥、有效期与签发者。

握手阶段用非对称算法安全地协商出一把会话密钥，之后的数据都用对称加密。这样兼顾安全与性能。

## TLS 1.3 握手

简化流程：

```text
客户端                          服务端
  ClientHello（支持的套件、随机数）
  ────────────────────────────────▶
                                  ServerHello（选定套件、随机数）
                                  证书 + 签名
                                  Finished
  ◀────────────────────────────────
  Finished
  ═══════ 加密通道建立，开始传输 ═══════
```

TLS 1.3 把密钥交换与证书放在同一轮，通常 1-RTT 完成；会话恢复可以 0-RTT 发数据，但 0-RTT 有重放风险，敏感操作要禁用。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="TLS 握手与证书链验证：客户端发送 ClientHello，服务端返回证书与签名，双方完成密钥协商后加密传输">
    <defs>
      <marker id="tlsArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">TLS 1.3 握手：一次往返完成密钥协商与身份验证</text>
    <text x="90" y="66" font-size="11.5" fill="var(--ink)" text-anchor="middle">客户端</text>
    <text x="650" y="66" font-size="11.5" fill="var(--ink)" text-anchor="middle">服务端</text>
    <line x1="90" y1="80" x2="90" y2="280" stroke="var(--line-strong)" stroke-width="1.2" />
    <line x1="650" y1="80" x2="650" y2="280" stroke="var(--line-strong)" stroke-width="1.2" />
    <line x1="96" y1="102" x2="644" y2="102" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#tlsArrow)" />
    <text x="370" y="94" font-size="10.5" fill="var(--muted)" text-anchor="middle">ClientHello：支持的套件、随机数、SNI</text>
    <line x1="644" y1="136" x2="96" y2="136" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#tlsArrow)" />
    <text x="370" y="128" font-size="10.5" fill="var(--muted)" text-anchor="middle">ServerHello + 证书 + 签名 + Finished</text>
    <line x1="96" y1="170" x2="644" y2="170" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#tlsArrow)" />
    <text x="370" y="162" font-size="10.5" fill="var(--muted)" text-anchor="middle">Finished：验证证书链，确认身份</text>
    <rect x="70" y="196" width="620" height="56" rx="8" fill="var(--accent)" fill-opacity="0.2" stroke="var(--accent)" />
    <text x="380" y="218" font-size="11.5" fill="var(--ink)" text-anchor="middle">加密通道建立：后续请求与响应全部用会话密钥对称加密</text>
    <text x="380" y="240" font-size="10.5" fill="var(--muted)" text-anchor="middle">AES-GCM / ChaCha20-Poly1305，带完整性校验</text>
    <text x="32" y="284" font-size="11" fill="var(--muted)">证书链：站点证书 ← 中间 CA ← 根 CA（内置在系统或浏览器）。</text>
    <text x="32" y="306" font-size="11" fill="var(--muted)">域名不匹配、过期、链不完整都会导致验证失败，不是「加密坏了」。</text>
  </svg>
  <figcaption>TLS 握手先验证身份再协商密钥；证书链、域名与有效期任何一项不通过，浏览器都会报错。</figcaption>
</figure>

## 证书链与校验

浏览器验证证书时检查：

- 域名是否匹配（SAN 列表）；
- 是否在有效期内；
- 是否由受信任的 CA 签发；
- 证书链是否完整；
- 是否被吊销（OCSP / CRL）。

部署常见问题：只配了站点证书，漏了中间证书，导致部分客户端（尤其移动端）验证失败。用 `openssl s_client -connect domain:443 -showcerts` 可以查看完整链。

## 部署配置

- **证书申请**：Let's Encrypt 免费证书，配合 certbot 自动续期；商业证书按需；
- **SNI**：同一 IP 多域名必须启用 SNI，老客户端不支持时要有默认证书；
- **协议版本**：禁用 TLS 1.0/1.1，优先 TLS 1.2/1.3；
- **套件**：选择 AEAD 套件，禁用弱加密；
- **HSTS**：`Strict-Transport-Security` 强制浏览器后续走 HTTPS，上线前确认全站 HTTPS 可用；
- **HTTP/2**：在 TLS 上通过 ALPN 协商 h2；
- **OCSP Stapling**：服务端代取吊销状态，减少客户端等待。

## 排查工具

```bash
openssl s_client -connect example.com:443 -servername example.com -showcerts
curl -I https://example.com
curl -v --tlsv1.3 https://example.com
```

看证书主题、签发者、有效期、协议版本与套件。证书问题优先查链、域名与时间。

## 常见错误

- 证书过期未续期，整站不可访问；
- 中间证书缺失，桌面正常、移动端失败；
- 混合内容：HTTPS 页面加载 HTTP 资源被浏览器拦截；
- HSTS 配置过早，子域还没上 HTTPS 导致无法访问；
- 负载均衡终止 TLS 后，后端仍按 HTTP 处理，重定向循环。

## 小结

- HTTPS 用 TLS 提供机密性、完整性与身份认证；
- 握手用非对称算法协商密钥，数据传输用对称加密；
- TLS 1.3 一次往返完成握手，0-RTT 有重放风险；
- 证书链、域名、有效期任一不通过都会验证失败；
- 部署要管好证书续期、SNI、协议套件、HSTS 与混合内容。