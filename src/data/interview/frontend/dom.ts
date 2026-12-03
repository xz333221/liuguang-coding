import type { InterviewGroup } from '../types'

/** DOM、BOM 与请求:JD 第 4 条 */
export const domGroup: InterviewGroup = {
  id: 'fe-dom',
  name: 'DOM、BOM 与网络请求',
  intro: 'JD 点名的 DOM / BOM / Ajax / JSON 都在这里，再加上跨域与存储这两个必问项。',
  jd: [4],
  questions: [
    {
      id: 'fe-dom-event',
      question: '事件流分哪几个阶段？事件委托的原理和边界是什么？',
      level: '进阶',
      brief:
        '捕获 → 目标 → 冒泡三个阶段；委托是把监听挂到公共祖先，靠冒泡加 e.target 判断来源，省内存也支持动态节点，但不冒泡的事件用不了。',
      answer: `**三阶段**：从 window 往下捕获到目标，在目标上触发，再往上冒泡。\`addEventListener(type, fn, true)\` 或 \`{ capture: true }\` 监听捕获阶段。

**两个 target 别混**：\`e.target\` 是实际触发的最深节点，\`e.currentTarget\` 是当前正在执行监听器的那个元素（等于绑定的元素）。

**委托写法**：

\`\`\`js
list.addEventListener('click', (e) => {
  const item = e.target.closest('[data-id]')
  if (!item || !list.contains(item)) return
  handle(item.dataset.id)
})
\`\`\`

用 \`closest\` 而不是直接比 \`e.target\`，因为点到的是里面的图标或文字节点。

**收益**：N 个子项只需 1 个监听器；后续插入的节点自动生效；解绑只需一处。

**边界与坑**：
- 不冒泡的事件无法委托：\`focus\` / \`blur\`（改用 \`focusin\` / \`focusout\`）、\`mouseenter\` / \`mouseleave\`（改用 \`mouseover\` / \`mouseout\` 并自行判断）、元素上的 \`scroll\`。
- 子级调用了 \`stopPropagation\`，委托收不到。\`stopImmediatePropagation\` 连同一元素上的其他监听器一起阻断。
- 委托层级越高，冒泡路径越长，热点事件（mousemove）要谨慎。

**监听器选项**：\`once\` 自动解绑；\`passive: true\` 承诺不调 \`preventDefault\`，让滚动不被阻塞（touch / wheel 上很关键）；\`signal\` 接 \`AbortController\` 批量解绑。`,
      followups: [
        'passive 为什么能提升滚动流畅度？',
        'stopPropagation 和 preventDefault 的区别？',
        '怎么一次性移除组件里所有监听器？',
      ],
      see: ['frontend/dom-event'],
    },
    {
      id: 'fe-dom-batch',
      question: '要往页面插入上万条数据，怎么做到不卡？',
      level: '进阶',
      brief:
        '先减少 DOM 数量（虚拟列表 / 分页），再减少同步布局次数（读写分离、批量写入），最后把长任务切片让出主线程。',
      answer: `**按收益排序**：

1. **只渲染看得见的**：虚拟列表把 DOM 数量从上万降到几十，这是量级上的优化。定高用下标算偏移，不定高用测量缓存 + \`ResizeObserver\` 校正。
2. **批量写入**：用 \`DocumentFragment\` 或拼好字符串一次性 \`innerHTML\` / \`insertAdjacentHTML\`，避免循环里逐条 append。
3. **读写分离**：交替读 \`offsetHeight\` 和写样式会触发强制同步布局（layout thrashing）。先集中读，再集中写。

\`\`\`js
// 反例:每次循环都被迫重排
items.forEach((el) => { el.style.height = el.offsetHeight + 10 + 'px' })

// 正例:先读完再写
const heights = items.map((el) => el.offsetHeight)
items.forEach((el, i) => { el.style.height = heights[i] + 10 + 'px' })
\`\`\`

4. **切片**：单次任务控制在几十毫秒内，剩余部分用 \`requestAnimationFrame\`、\`scheduler.yield()\` 或 \`requestIdleCallback\` 续跑，保证输入有响应。
5. **降低单条成本**：\`content-visibility: auto\` 跳过屏外渲染，\`contain\` 限制影响范围，事件用委托，动画只改 \`transform\` / \`opacity\`。
6. **纯计算搬到 Worker**：排序、格式化、diff 这类不碰 DOM 的工作交给 Web Worker。

**验收**：用 Performance 面板看 Long Task 与 INP，别凭感觉说"变快了"。`,
      followups: [
        '虚拟列表不定高怎么处理？',
        '哪些属性读取会触发强制同步布局？',
        'content-visibility 有什么副作用？',
      ],
      see: ['frontend/performance-runtime', 'frontend/browser-reflow', 'frontend/dom-observer'],
    },
    {
      id: 'fe-dom-bom-router',
      question: 'BOM 常用哪些能力？前端路由的 hash 和 history 模式怎么选？',
      level: '进阶',
      brief:
        'BOM 提供 location、history、navigator、screen 等与浏览器交互的接口；hash 模式无需服务端配置，history 模式地址干净但要求服务端把未匹配路径回落到入口页。',
      answer: `**BOM 常用面**：
- \`location\`：\`href\` / \`assign\` 跳转并留历史，\`replace\` 不留历史，\`reload\` 重载；\`URL\` / \`URLSearchParams\` 用来安全地拼查询串。
- \`history\`：\`pushState\` / \`replaceState\` 改地址不刷新，\`popstate\` 监听前进后退。
- \`navigator\`：\`clipboard\`、\`geolocation\`、\`sendBeacon\`（页面卸载时可靠上报）、\`onLine\`、\`userAgentData\`。
- \`window\`：\`matchMedia\` 监听主题与断点、\`scrollTo\`、\`requestAnimationFrame\`、\`postMessage\` 跨窗口通信。

**两种路由**：

| | hash | history |
| --- | --- | --- |
| 地址 | \`/app/#/user/1\` | \`/app/user/1\` |
| 监听 | \`hashchange\` | \`popstate\` + 拦截链接点击 |
| 服务端 | 无需配置，\`#\` 后不发给服务器 | 需要 fallback 到 \`index.html\` |
| 分享与 SEO | 片段不参与部分统计与锚点语义 | 更规范 |

Nginx 回落配置：

\`\`\`nginx
location / { try_files $uri $uri/ /index.html; }
\`\`\`

**易错点**：\`pushState\` 不会触发 \`popstate\`，路由库要自己派发更新；带 base 的部署要同时配 router base 与打包 base；\`scrollRestoration\` 决定返回时是否恢复滚动位置。`,
      followups: [
        '为什么 pushState 后浏览器不刷新页面？',
        'history 模式部署到子路径要改哪些地方？',
        '页面关闭时怎么保证埋点发出去？',
      ],
      see: ['frontend/framework-router', 'frontend/browser-navigation', 'frontend/practice-deploy'],
    },
    {
      id: 'fe-dom-fetch',
      question: 'fetch 和 XMLHttpRequest 有什么区别？你会怎么封装请求层？',
      level: '进阶',
      brief:
        'fetch 基于 Promise、支持流和 AbortController，但 HTTP 错误状态不会 reject、没有上传进度；封装层统一处理基础地址、鉴权、错误、超时、取消与重试。',
      answer: `**关键差异**：
- fetch 只在**网络层失败**时 reject；404 / 500 仍算成功，必须自己判 \`res.ok\`。这是最常见的封装漏洞。
- fetch 没有内置 timeout，用 \`AbortSignal.timeout(ms)\` 或 \`AbortController\` + 定时器。
- fetch 拿不到上传进度（\`XHR.upload.onprogress\` 可以）；下载进度可读 \`res.body\` 流。
- fetch 默认不带跨域 Cookie，需要 \`credentials: 'include'\`；XHR 用 \`withCredentials\`。
- XHR 支持同步模式（已废弃、会卡死页面）；fetch 只有异步。

**封装层要覆盖的事**：

\`\`\`js
async function request(path, { timeout = 10000, ...init } = {}) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
    signal: init.signal ?? AbortSignal.timeout(timeout),
  })
  if (!res.ok) throw new HttpError(res.status, await res.text())
  return res.status === 204 ? null : res.json()
}
\`\`\`

再往上加：统一错误码到用户提示的映射、401 跳登录并防止并发重复刷新 token、幂等请求的有限重试（指数退避）、请求去重与竞态丢弃、埋点与耗时上报。

**卸载时上报**用 \`navigator.sendBeacon\` 或 \`fetch(..., { keepalive: true })\`，普通请求会随页面一起被取消。`,
      followups: [
        '怎么实现请求重试且不放大故障？',
        'token 过期时并发请求怎么只刷新一次？',
        '上传进度为什么 fetch 做不到？',
      ],
      see: ['frontend/dom-fetch', 'frontend/data-request', 'frontend/js-cancel'],
    },
    {
      id: 'fe-dom-cors',
      question: '跨域是怎么产生的？简单请求和预检请求有什么区别？有哪些解决方案？',
      level: '进阶',
      brief:
        '同源策略要求协议、域名、端口三者一致；非简单请求会先发 OPTIONS 预检。解决靠服务端 CORS 响应头或同源反向代理，JSONP 只支持 GET 且已基本淘汰。',
      answer: `**同源策略限制的是浏览器读取响应**，请求通常已经到达服务端。它约束 DOM 访问、Cookie / Storage 读取与 Ajax 响应。

**简单请求**（不触发预检）：方法为 GET / HEAD / POST，头部限于安全字段，\`Content-Type\` 只能是 \`text/plain\`、\`multipart/form-data\`、\`application/x-www-form-urlencoded\`。用 \`application/json\` 发 POST 就会触发预检。

**预检**：浏览器先发 \`OPTIONS\`，带 \`Access-Control-Request-Method\` / \`-Headers\`；服务端要回：

\`\`\`http
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET,POST,PUT,DELETE
Access-Control-Allow-Headers: Content-Type,Authorization
Access-Control-Max-Age: 86400
Access-Control-Allow-Credentials: true
\`\`\`

带 Cookie 时 \`Allow-Origin\` **不能写 \`*\`**，必须回具体来源；Cookie 还需 \`SameSite=None; Secure\`。

**方案对比**：

| 方案 | 适用 | 代价 |
| --- | --- | --- |
| 服务端 CORS | 正式接口 | 需要后端配合，预检有额外往返 |
| 同源反向代理（Nginx / devServer.proxy） | 生产与本地开发 | 多一跳，需维护路由 |
| \`postMessage\` | 跨窗口 / iframe 通信 | 必须校验 origin |
| JSONP | 老系统兜底 | 仅 GET、等于执行第三方脚本，安全风险高 |

**排查顺序**：看 Network 里有没有 OPTIONS、它的状态码与响应头；预检失败时真实请求根本不会发出，所以后端日志里看不到业务请求。`,
      followups: [
        '为什么带 Cookie 时不能用通配符？',
        '预检结果能缓存多久？',
        'SameSite 三个取值分别什么行为？',
      ],
      see: ['frontend/browser-same-origin', 'frontend/security-boundary'],
    },
    {
      id: 'fe-dom-storage',
      question: 'cookie、localStorage、sessionStorage、IndexedDB 怎么选？登录凭证放哪？',
      level: '基础',
      brief:
        '小量且要随请求发送的用 cookie，本地偏好用 localStorage，单标签页临时态用 sessionStorage，大量结构化数据用 IndexedDB；登录凭证优先 httpOnly cookie。',
      answer: `| | 容量 | 生命周期 | 随请求发送 | 访问方式 |
| --- | --- | --- | --- | --- |
| cookie | 约 4KB / 条 | 按 Expires / Max-Age | 是（同站匹配时） | 服务端可设 httpOnly |
| localStorage | 约 5MB | 持久，手动清 | 否 | 同步 API，会阻塞主线程 |
| sessionStorage | 约 5MB | 标签页关闭即失效 | 否 | 同步 API |
| IndexedDB | 数百 MB 起 | 持久 | 否 | 异步、事务、可索引 |

**选型经验**：
- 主题、语言、折叠状态 → localStorage，写之前 try/catch（隐私模式或配额满会抛错）。
- 表单草稿、向导中间步骤 → sessionStorage，避免跨标签串数据。
- 离线数据、大列表缓存、文件 Blob → IndexedDB；接口响应缓存可考虑 Cache API 配 Service Worker。
- 跨标签同步用 \`storage\` 事件或 \`BroadcastChannel\`。

**登录凭证**：放 \`httpOnly\` + \`Secure\` + \`SameSite\` 的 cookie，脚本读不到，XSS 拿不走 token；代价是要防 CSRF（配 SameSite 与 CSRF token）。放 localStorage 便于跨域携带，但一旦发生 XSS 就直接泄露。面试里要能说清这个取舍，而不是只背结论。

**注意**：localStorage 只能存字符串，存对象要序列化；同源隔离；同步读写在大数据量时会拖慢主线程。`,
      followups: [
        'httpOnly 能防住什么、防不住什么？',
        'localStorage 写满会怎样？',
        '怎么做跨标签页的状态同步？',
      ],
      see: ['frontend/dom-storage', 'frontend/security-xss', 'frontend/data-cache'],
    },
    {
      id: 'fe-dom-json',
      question: 'JSON 序列化有哪些坑？JSONP 的原理是什么，为什么被淘汰？',
      level: '基础',
      brief:
        'JSON.stringify 会丢 undefined、函数与 Symbol，把 Date 转成字符串、NaN 转成 null，遇 BigInt 和循环引用抛错；JSONP 借 script 标签不受同源限制来取数据，只能 GET 且等于执行第三方代码。',
      answer: `**序列化规则**：
- 对象里值为 \`undefined\` / 函数 / Symbol 的键被**跳过**；数组里对应位置变成 \`null\`。
- \`Date\` 走 \`toJSON()\` 变成 ISO 字符串，\`JSON.parse\` 后不会自动还原成 Date。
- \`NaN\` / \`Infinity\` → \`null\`；\`BigInt\` 抛 \`TypeError\`；循环引用抛错。
- \`Map\` / \`Set\` 序列化成 \`{}\`，要先转数组。
- 可用 \`toJSON()\`、\`replacer\`、\`reviver\` 定制；\`JSON.stringify(obj, null, 2)\` 做缩进。

**安全坑**：\`JSON.parse\` 出来的 \`__proto__\` 键，若后续被递归合并进对象，可能造成原型污染。合并逻辑要显式跳过 \`__proto__\` / \`constructor\` / \`prototype\`，或用 \`Object.create(null)\` 作为目标。

**JSONP**：\`<script src="api?callback=fn">\` 不受同源策略限制，服务端返回 \`fn({...})\`，浏览器当脚本执行。局限很明确：只支持 GET、无法拿到状态码与错误、需要服务端配合、并且**等于让第三方在你页面里执行任意代码**。CORS 普及后应当用 CORS 替代。

**大数精度**：后端返回的 Long 型 id 超过 \`Number.MAX_SAFE_INTEGER\` 时，\`JSON.parse\` 会丢精度。约定用字符串传 id，或用支持 BigInt 的解析器。`,
      followups: [
        '为什么后端 id 要用字符串返回？',
        '原型污染怎么防？',
        '怎么序列化含 Map 和 Date 的对象并还原？',
      ],
      see: ['frontend/js-object', 'frontend/security-boundary'],
    },
    {
      id: 'fe-dom-observer',
      question: 'IntersectionObserver、ResizeObserver、MutationObserver 分别用来做什么？',
      level: '进阶',
      brief:
        '分别观察元素与视口的交叉状态、元素尺寸变化、DOM 结构变化；它们由浏览器在合适时机批量回调，比监听 scroll / resize 再手动计算省得多。',
      answer: `**IntersectionObserver**：判断元素是否进入视口。用于图片懒加载、无限滚动、曝光埋点、视频自动播放暂停。

\`\`\`js
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue
    e.target.src = e.target.dataset.src
    io.unobserve(e.target)
  }
}, { rootMargin: '200px' })
\`\`\`

\`rootMargin\` 提前加载，\`threshold\` 控制交叉比例触发点。相比 \`scroll\` + \`getBoundingClientRect\`，它不在主线程逐帧算几何，不会引起强制同步布局。

**ResizeObserver**：观察元素自身尺寸变化（窗口不变、内容变也能感知）。用于图表自适应、不定高虚拟列表校正、组件级响应式。注意在回调里改尺寸可能造成循环，浏览器会报 \`loop limit exceeded\`。

**MutationObserver**：观察子树、属性、文本变化，回调走微任务。用于富文本编辑器、第三方脚本注入监控、无法改源码时的兜底。

**PerformanceObserver**：订阅 \`largest-contentful-paint\`、\`layout-shift\`、\`longtask\` 等条目，是线上性能监控的标准入口。

**共同注意**：组件卸载时 \`disconnect()\`，否则观察器持有元素引用会造成泄漏。`,
      followups: [
        '为什么 IntersectionObserver 比 scroll 监听性能好？',
        'ResizeObserver 循环报错怎么避免？',
        '线上怎么采集 LCP 和 CLS？',
      ],
      see: ['frontend/dom-observer', 'frontend/performance-measure', 'frontend/performance-media'],
    },
  ],
}