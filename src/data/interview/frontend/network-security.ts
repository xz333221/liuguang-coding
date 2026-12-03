import type { InterviewGroup } from '../types'

/** 网络、缓存与安全:JD 第 5 条(Web 标准与重构)延伸出的必问项 */
export const networkSecurityGroup: InterviewGroup = {
  id: 'fe-network-security',
  name: '网络、缓存与安全',
  intro: '缓存决定线上性能与发布正确性，安全决定会不会出事故。这两块几乎每场面试都会问。',
  jd: [5, 6],
  questions: [
    {
      id: 'fe-net-http-cache',
      question: '强缓存和协商缓存的区别？整个判断流程是什么？',
      level: '进阶',
      brief:
        '强缓存命中则不发请求（200 from cache），由 Cache-Control / Expires 决定；过期后带 If-None-Match / If-Modified-Since 走协商缓存，未变则返回 304 复用本地副本。',
      answer: `**判断顺序**：Service Worker → memory cache → disk cache → （命中强缓存则直接用）→ 发请求带校验头 → 304 用本地副本 / 200 用新内容。

**强缓存**：
- \`Cache-Control: max-age=31536000\` 相对时间，优先级高于 \`Expires\`（绝对时间，受客户端时钟影响）。
- \`no-cache\`：**可以存**，但每次使用前必须向服务端校验。
- \`no-store\`：完全不存，敏感响应用它。
- \`immutable\`：有效期内即使刷新也不校验，配合内容 hash 文件名。
- \`private\` / \`public\` / \`s-maxage\` 控制是否允许 CDN 等中间缓存。

**协商缓存**：
- \`ETag\` / \`If-None-Match\`：内容指纹，精确；优先级高于 Last-Modified。
- \`Last-Modified\` / \`If-Modified-Since\`：秒级精度，内容没变但 mtime 变了会误判。

**工程标配**：带 hash 的 JS / CSS / 图片 / 字体长强缓存 + \`immutable\`；HTML 用 \`no-cache\` 走协商；接口按业务定，用户私有数据加 \`private, no-store\`。

**常见事故**：HTML 被长缓存，用户拿到旧入口去请求已删除的 chunk，页面白屏。所以"资源可长缓存、入口必须校验"是铁律。

**刷新行为**：地址栏回车走强缓存；F5 会让浏览器带上 \`max-age=0\` 触发校验；Ctrl+F5 带 \`no-cache\` 全部重取。`,
      followups: [
        'no-cache 和 no-store 的区别？',
        'ETag 为什么优先于 Last-Modified？',
        'CDN 缓存和浏览器缓存怎么配合？',
      ],
      see: ['frontend/performance-cache', 'frontend/practice-deploy'],
    },
    {
      id: 'fe-net-http-versions',
      question: '常见状态码怎么分类？HTTP/1.1、2、3 的主要差别是什么？',
      level: '基础',
      brief:
        '2xx 成功、3xx 重定向与缓存、4xx 客户端问题、5xx 服务端问题；HTTP/2 用多路复用与头部压缩解决应用层队头阻塞，HTTP/3 换成 QUIC 进一步解决 TCP 层队头阻塞。',
      answer: `**高频状态码**：
- \`200\` 成功、\`201\` 已创建、\`204\` 无内容（删除成功常用）。
- \`301\` 永久重定向（会被缓存）、\`302\` 临时、\`304\` 协商缓存命中、\`307/308\` 保持原方法的临时 / 永久重定向。
- \`400\` 参数错、\`401\` 未认证、\`403\` 已认证但无权限、\`404\` 不存在、\`409\` 冲突、\`422\` 语义校验失败、\`429\` 限流。
- \`500\` 服务端异常、\`502\` 网关拿到无效响应、\`503\` 不可用、\`504\` 网关超时。

**401 与 403 的区别**是高频追问：前者"你是谁"，后者"我知道你是谁但不让你做"。

**版本演进**：

| | 关键改进 | 遗留问题 |
| --- | --- | --- |
| 1.1 | keep-alive、管线化（基本没落地） | 应用层队头阻塞，靠域名分片与合并资源绕开 |
| 2 | 二进制分帧、多路复用、HPACK 头压缩、优先级 | TCP 层丢包仍阻塞全部流 |
| 3 | 基于 QUIC（UDP）、流级独立重传、0-RTT、连接迁移 | 部分网络对 UDP 有限制 |

**实践含义**：HTTP/2 之后不必再刻意合并请求与做雪碧图，反而应该拆细分包提高缓存命中；但请求数仍影响优先级调度与开销，别走极端。`,
      followups: [
        '301 被缓存后怎么撤销？',
        'HTTP/2 下还需要域名分片吗？',
        '0-RTT 有什么安全风险？',
      ],
      see: ['frontend/browser-navigation', 'frontend/performance-cache'],
    },
    {
      id: 'fe-net-https',
      question: 'HTTPS 是怎么保证安全的？握手过程讲一下。',
      level: '进阶',
      brief:
        '用非对称密码完成身份认证与密钥协商，再用对称密码加密数据；证书由受信 CA 签发并校验域名与有效期，ECDHE 提供前向保密。',
      answer: `**三个目标**：机密性（加密）、完整性（防篡改）、身份可信（证书）。

**TLS 1.2 握手概要**：
1. ClientHello：客户端支持的密码套件、随机数、SNI、ALPN。
2. ServerHello + 证书（+ 密钥交换参数）。
3. 客户端校验证书链能否追到受信根 CA、域名是否匹配、是否在有效期与吊销状态内。
4. ECDHE 交换出共享密钥，双方各自推导会话密钥。
5. Finished 校验握手完整性，之后用对称加密（如 AES-GCM）传数据。

**TLS 1.3**：握手压到 1-RTT，砍掉不安全套件，会话恢复可 0-RTT（有重放风险，只用于幂等请求）。

**为什么混用两种密码**：非对称运算慢，只用来认证与协商；数据量大，用对称加密。

**前向保密**：ECDHE 每次会话生成临时密钥，即使长期私钥事后泄露，也解不开历史流量。

**常见追问**：
- HTTPS 不隐藏访问的域名（SNI 明文，除非启用 ECH），也不保证网站本身没有漏洞。
- 混合内容（HTTPS 页面加载 HTTP 资源）会被拦截或降级。
- HSTS 强制后续走 HTTPS， \`preload\` 列表可消除首次跳转风险。
- 抓包工具能解密是因为本机主动信任了它的根证书，不是加密被破。`,
      followups: [
        '证书链是怎么校验的？',
        '为什么 Charles 能看 HTTPS 明文？',
        'HSTS 有什么副作用？',
      ],
      see: ['frontend/browser-navigation', 'frontend/security-boundary'],
    },
    {
      id: 'fe-sec-xss',
      question: 'XSS 有哪几类？怎么系统性防御？',
      level: '进阶',
      brief:
        '存储型、反射型、DOM 型三类；防御核心是按输出上下文编码、避免把不可信内容当 HTML 执行，再用 CSP 与 httpOnly 做纵深防护。',
      answer: `**三类**：
- **存储型**：恶意内容存进数据库，其他用户打开页面时执行（评论、昵称）。危害最大。
- **反射型**：恶意内容在 URL 参数里，服务端未编码直接拼回页面。
- **DOM 型**：不经过服务端，前端把不可信数据写进危险 API（\`innerHTML\`、\`eval\`、\`location\`）。

**防御分层**：
1. **输出编码，按上下文区分**：HTML 文本、属性、URL、JS、CSS 各有不同规则。同一个值放进不同位置需要不同处理，只做 HTML 转义不够。
2. **不用危险 API 处理不可信数据**：优先 \`textContent\`；必须渲染富文本时用 DOMPurify 白名单净化，不要自己写正则过滤。
3. **框架默认转义**，但 \`v-html\` / \`dangerouslySetInnerHTML\` 是逃逸口，用到就要配套净化。
4. **URL 协议校验**：只允许 http / https / mailto 等，挡掉 \`javascript:\` 与 \`data:\`。
5. **CSP**：\`script-src\` 用 nonce 或 hash 配 \`strict-dynamic\`，禁 inline 与 eval，作为兜底。
6. **降低损失**：会话 Cookie 加 \`httpOnly\`，脚本读不到；敏感操作二次验证。
7. **Trusted Types**：从类型层面禁止字符串直接赋给危险 sink。

**易漏的点**：SVG / MathML 引起的 mutation XSS、\`srcdoc\`、第三方脚本与依赖投毒、错误页与富文本预览。`,
      followups: [
        '为什么只做 HTML 转义不够？',
        'CSP 的 nonce 方案怎么落地？',
        'httpOnly 能防住 XSS 吗？',
      ],
      see: ['frontend/security-xss', 'frontend/security-csp'],
    },
    {
      id: 'fe-sec-csrf',
      question: 'CSRF 的攻击原理是什么？怎么防？和 XSS 有什么区别？',
      level: '进阶',
      brief:
        '攻击者站点借用户浏览器自动携带的 Cookie 发出已登录请求；防御靠 SameSite、CSRF token、校验 Origin，以及不用 GET 改状态。XSS 是执行脚本，CSRF 是冒用身份。',
      answer: `**原理**：浏览器向目标站发请求时会自动带上匹配 Cookie，不管请求是从哪个页面发起的。攻击者页面放一个自动提交的表单或图片请求指向转账接口，服务端只看 Cookie 就认了身份。攻击者读不到响应，但状态已经改变。

**防御手段（组合使用）**：
1. **SameSite Cookie**：\`Lax\`（默认，跨站顶级导航的 GET 才带）或 \`Strict\`。这是最省事的一层，但不能单独依赖，老浏览器与特殊场景仍需兜底。
2. **CSRF Token**：服务端下发不可预测的 token，表单或请求头带回并校验；或双提交 Cookie 模式。
3. **校验 Origin / Referer**：写操作要求来源在白名单内。
4. **要求自定义请求头**（如 \`X-Requested-With\`）：跨站表单发不出自定义头，且会触发预检，天然挡住简单请求伪造。
5. **不用 GET 改状态**；敏感操作二次确认或重新认证。

**与 XSS 的区别**：XSS 是在你的站点里执行攻击者的脚本，权限等同于用户本人；CSRF 是从外部站点冒用身份发请求。**有 XSS 时 CSRF 防御基本失效**，因为脚本能读到 token，所以 XSS 优先级更高。

**JWT 放 header 的方案**天然免疫传统 CSRF（不自动携带），但如果 token 存在 Cookie 里就同样受影响。`,
      followups: [
        'SameSite=Lax 下哪些请求还会带 Cookie？',
        '双提交 Cookie 模式的弱点？',
        '为什么有 XSS 就不用谈 CSRF 防御了？',
      ],
      see: ['frontend/security-csrf', 'frontend/dom-storage'],
    },
    {
      id: 'fe-sec-auth',
      question: '登录态怎么做？Cookie Session 和 JWT 怎么选？',
      level: '进阶',
      brief:
        'Session 把状态放服务端、易吊销；JWT 自包含、便于跨服务但难即时失效。单体 Web 应用优先 httpOnly Cookie + Session，多服务或跨端再考虑短时 JWT 配刷新令牌。',
      answer: `| | Cookie + Session | JWT |
| --- | --- | --- |
| 状态位置 | 服务端 | 令牌自包含 |
| 即时吊销 | 删 session 即可 | 需黑名单 / 版本号，等于又引入状态 |
| 横向扩展 | 需共享存储（Redis） | 无状态，易扩展 |
| 跨域跨端 | 受 Cookie 策略限制 | 放 header 更灵活 |
| 体积 | Cookie 很小 | 每次请求都带完整令牌 |

**推荐口径**：
- 同站 Web 应用：\`httpOnly\` + \`Secure\` + \`SameSite=Lax\` 的会话 Cookie，配 CSRF 防护。脚本读不到令牌，XSS 损失可控。
- 需要跨端 / 多服务：**短时 access token（几分钟）+ 刷新令牌轮换**，刷新令牌放 httpOnly Cookie 并做重放检测；服务端保留吊销机制。
- 第三方登录走 OAuth 2.0 / OIDC 的授权码 + PKCE，不要在前端保存 client secret。

**必须处理的工程细节**：
- 401 时的并发请求只触发一次刷新，其余排队等待，避免刷新风暴。
- 登出要同时清客户端与服务端状态。
- 前端路由守卫只是体验优化，权限判定必须在服务端每个接口上做。
- 令牌不要放 URL（会进日志与 Referer）。

**回答要点**：讲清"JWT 难吊销"这个核心代价，比背优缺点清单更能体现判断力。`,
      followups: [
        'JWT 怎么做即时登出？',
        '刷新令牌轮换防的是什么攻击？',
        '前端权限控制能替代后端校验吗？',
      ],
      see: ['frontend/security-boundary', 'frontend/dom-storage', 'frontend/data-request'],
    },
    {
      id: 'fe-sec-csp-supply',
      question: 'CSP 怎么配？前端依赖的供应链风险怎么控？',
      level: '深入',
      brief:
        'CSP 用白名单限制资源来源，脚本走 nonce 或 hash 配 strict-dynamic，先用 Report-Only 观察再收紧；依赖侧靠锁文件、审计、禁安装脚本与 SRI 控制风险。',
      answer: `**CSP 关键指令**：

\`\`\`http
Content-Security-Policy:
  default-src 'self';
  script-src 'nonce-r4nd0m' 'strict-dynamic';
  object-src 'none';
  base-uri 'none';
  frame-ancestors 'none';
  report-to csp-endpoint
\`\`\`

- \`script-src\` 用每次响应随机的 nonce，配 \`strict-dynamic\` 让被信任脚本动态加载的脚本也获信任，避免维护长长的域名白名单。
- \`object-src 'none'\` 与 \`base-uri 'none'\` 堵住插件与 base 标签劫持。
- \`frame-ancestors\` 防点击劫持，取代 \`X-Frame-Options\`。
- 先上 \`Content-Security-Policy-Report-Only\` 收集违规报告，确认没有误伤再切正式策略。

**供应链风险与控制**：
- 锁文件入库，CI 用 \`npm ci\` 保证可复现；定期 \`npm audit\` 与依赖更新。
- 警惕安装脚本：必要时 \`ignore-scripts\`，审查 \`postinstall\`；新依赖看维护状态、下载量与包名拼写（typosquatting）。
- 第三方 CDN 脚本加 **SRI**（\`integrity\` + \`crossorigin\`），内容被改就不会执行；能自托管就自托管。
- 限制依赖数量与体积，重复版本用 \`npm ls\` 排查。
- 构建产物与 sourcemap 的访问权限收紧，避免泄露源码与内部接口。

**面试加分**：能说出"我们先用 Report-Only 跑两周，把内联脚本改成 nonce 后再收紧"，说明真的落地过。`,
      followups: [
        'strict-dynamic 解决了什么维护问题？',
        'SRI 和 CSP 的分工？',
        '怎么发现依赖里的恶意包？',
      ],
      see: ['frontend/security-csp', 'frontend/security-supply-chain', 'frontend/module-package'],
    },
  ],
}