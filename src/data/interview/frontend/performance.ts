import type { InterviewGroup } from '../types'

/** 浏览器渲染与性能:JD 第 2、6 条 */
export const performanceGroup: InterviewGroup = {
  id: 'fe-performance',
  name: '浏览器渲染与性能优化',
  intro: 'JD 两次提到性能优化。这里按"渲染管线 → 指标 → 手段 → 排查"串成一条能讲清的线。',
  jd: [2, 6],
  questions: [
    {
      id: 'fe-perf-navigation',
      question: '从输入 URL 到页面显示，中间发生了什么？',
      level: '进阶',
      brief:
        '先做 URL 解析与缓存判断，再走 DNS、TCP、TLS 拿到响应；然后解析 HTML 建 DOM、解析 CSS 建 CSSOM，合成渲染树，布局、绘制、合成上屏。',
      answer: `**网络阶段**：
1. URL 解析、补全协议，检查 HSTS 与 Service Worker 拦截。
2. 依次查强缓存（Service Worker → memory cache → disk cache），命中则跳过网络。
3. DNS 解析（浏览器 / 系统 / 路由 / 运营商缓存 → 递归查询）。
4. TCP 三次握手，HTTPS 再做 TLS 握手协商密钥；HTTP/3 走 QUIC。
5. 发请求，服务端可能返回 304 让浏览器用本地副本。首字节耗时就是 TTFB。

**渲染阶段**：
6. 边收边解析 HTML，构建 DOM；遇到同步 \`script\` 暂停解析。
7. 解析 CSS 构建 CSSOM，CSS 不阻塞 DOM 解析但阻塞渲染，且会阻塞后续脚本执行。
8. DOM + CSSOM 合成渲染树（\`display: none\` 的节点不进）。
9. Layout 算几何位置 → Paint 生成绘制指令 → Composite 按层合成上屏。

**能优化的抓手**（面试要落到这里）：
- 网络：CDN、HTTP/2 或 3、\`preconnect\`、减少重定向、压缩、缓存。
- 解析：脚本 \`defer\`、拆包、关键 CSS 内联、字体 \`font-display: swap\`。
- 渲染：减少 DOM 规模与选择器复杂度、避免强制同步布局、动画只用 transform / opacity。
- 架构：SSR / SSG 缩短首屏内容到达时间，配合流式渲染与水合。`,
      followups: [
        'CSS 会阻塞 DOM 解析吗？会阻塞 JS 执行吗？',
        'TTFB 高怎么定位是服务端还是网络？',
        'HTTP/2 下还需要合并请求和雪碧图吗？',
      ],
      see: ['frontend/browser-navigation', 'frontend/browser-parse', 'frontend/browser-render'],
    },
    {
      id: 'fe-perf-reflow',
      question: '重排、重绘、合成有什么区别？怎么减少它们？',
      level: '深入',
      brief:
        '改几何触发重排，改外观触发重绘，只改 transform / opacity 且有独立合成层时可只走合成；优化核心是读写分离、批量写入、克制使用 will-change。',
      answer: `**三级代价**：
- **重排（reflow / layout）**：宽高、位置、字号、显隐、增删节点等影响几何 → 重新计算布局，后续必然重绘。代价最高。
- **重绘（repaint）**：颜色、背景、\`visibility\`、\`box-shadow\` 等不影响几何 → 跳过布局，重新绘制。
- **合成（composite）**：\`transform\`、\`opacity\`、\`filter\` 在元素已有独立合成层时，只交给合成线程处理，可以跳过主线程的布局与绘制。

**强制同步布局**：写完样式立刻读几何量，浏览器被迫先算一遍布局。会触发的读取包括 \`offsetTop/Width/Height\`、\`clientWidth\`、\`scrollTop\`、\`getBoundingClientRect()\`、\`getComputedStyle()\`、\`innerText\`。循环里交替读写就是 layout thrashing。

**减少手段**：
1. 读写分离：先批量读，再批量写。
2. 用 \`class\` 一次性切换多条样式，而不是逐条改 \`style\`。
3. 脱离文档流后再做复杂改动（\`position: absolute\` / \`display: none\` 改完再放回）。
4. 动画只用 \`transform\` / \`opacity\`；\`will-change\` 只在动画开始前加、结束后移除。
5. \`contain: layout paint\` 或 \`content-visibility: auto\` 把影响范围限制在局部。
6. 滚动与 resize 回调节流，或改用 IntersectionObserver。

**注意**：合成层不是免费的，每层都占显存。滥用 \`will-change\` 会导致层爆炸，反而更慢。`,
      followups: [
        '哪些操作会触发强制同步布局？',
        'will-change 用多了为什么反而变慢？',
        '怎么用 Performance 面板确认发生了重排？',
      ],
      see: ['frontend/browser-reflow', 'frontend/css-transform', 'frontend/performance-runtime'],
    },
    {
      id: 'fe-perf-first-screen',
      question: '首屏加载慢，你会按什么顺序优化？',
      level: '进阶',
      brief:
        '先量出瓶颈在网络、资源体积、渲染阻塞还是脚本执行，再按"减少关键资源 → 提前发起 → 压缩体积 → 延后非关键"的顺序动手。',
      answer: `**先分类再动手**，用 Performance 与 Network 面板确认瓶颈：TTFB 高是服务端 / 网络问题；FCP 晚是渲染阻塞；LCP 晚是大资源或依赖 JS 才出现。

**1. 缩短关键路径**
- 关键 CSS 内联，其余异步加载；脚本一律 \`defer\` 或模块化。
- 字体 \`font-display: swap\` 并预加载首屏字重，避免不可见文本期。
- 第三方脚本（客服、埋点、A/B）延后到交互后或空闲时加载。

**2. 让关键资源更早开始**
- LCP 图片直接写在 HTML 里、\`fetchpriority="high"\`、不要懒加载。
- \`preconnect\` 提前连 API 与 CDN 域，\`preload\` 首屏字体与主图。
- 服务端渲染或静态生成，让内容随 HTML 一起到达。

**3. 压体积**
- 路由级分包 + 组件懒加载，Tree Shaking，按需引入组件库与图标。
- 图片用 AVIF / WebP + 响应式尺寸；开启 Brotli / gzip。
- 依赖体检：替换体积过大的库（moment → date-fns / Temporal，lodash → 按需子路径）。

**4. 延后非关键**
- 屏外内容 \`content-visibility\`、长列表虚拟化、非首屏组件懒加载。
- 骨架屏与占位尺寸改善感知速度，同时避免 CLS。

**5. 缓存与分发**
- HTML 协商缓存，带 hash 的静态资源长强缓存 + \`immutable\`，CDN 就近分发。

每一步做完都要复测同一指标，避免"改了但没变快"。`,
      followups: [
        '关键 CSS 怎么自动提取？',
        'SSR 一定比 CSR 首屏快吗？',
        '骨架屏会影响 LCP 吗？',
      ],
      see: ['frontend/performance-loading', 'frontend/performance-split', 'frontend/framework-render-mode'],
    },
    {
      id: 'fe-perf-metrics',
      question: 'Core Web Vitals 是哪几个指标？怎么采集和设定目标？',
      level: '进阶',
      brief:
        'LCP 衡量加载（≤2.5s）、CLS 衡量视觉稳定（≤0.1）、INP 衡量交互响应（≤200ms）；用 web-vitals 库做线上真实用户采集，看 p75 而不是平均值。',
      answer: `| 指标 | 含义 | 良好阈值 |
| --- | --- | --- |
| LCP | 最大内容元素渲染完成的时间 | ≤ 2.5s |
| CLS | 意外布局偏移的累计分数 | ≤ 0.1 |
| INP | 交互到下一次绘制的延迟（已取代 FID） | ≤ 200ms |
| TTFB | 首字节时间 | ≤ 800ms |
| FCP | 首次内容绘制 | 辅助指标 |

**采集**：

\`\`\`js
import { onLCP, onCLS, onINP } from 'web-vitals'
const report = (m) => navigator.sendBeacon('/rum', JSON.stringify({ name: m.name, value: m.value, id: m.id }))
onLCP(report); onCLS(report); onINP(report)
\`\`\`

**方法论**：
- 实验室数据（Lighthouse、DevTools）用于定位与回归，真实用户数据（RUM）用于衡量业务体验，两者不能互相替代。
- 看 **p75** 分位并按设备、网络、地域、页面分组，平均值会掩盖低端机上的糟糕体验。
- CLS 只统计非用户输入引发的偏移；给图片、广告、字体预留尺寸是最有效的治理手段。
- INP 差通常是长任务阻塞主线程，解法是切片、减少同步计算、把重活挪到 Worker。

**面试加分**：能说出"我们先采集两周基线，再按 p75 定目标，优化后用同一分位对比"，比背阈值更有说服力。`,
      followups: [
        'INP 和 FID 的区别是什么？',
        'CLS 怎么定位到具体元素？',
        '实验室数据好但线上差，可能是什么原因？',
      ],
      see: ['frontend/performance-metrics', 'frontend/performance-measure'],
    },
    {
      id: 'fe-perf-preload',
      question: 'preload、prefetch、preconnect、dns-prefetch 有什么区别？',
      level: '进阶',
      brief:
        'preload 提前取当前页确定要用的资源并提高优先级；prefetch 空闲时取下一页可能用的资源；preconnect 提前完成握手；dns-prefetch 只做 DNS 解析。',
      answer: `\`\`\`html
<link rel="preconnect" href="https://cdn.example.com" crossorigin>
<link rel="dns-prefetch" href="https://api.example.com">
<link rel="preload" href="/fonts/main.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/hero.avif" as="image" fetchpriority="high">
<link rel="prefetch" href="/next-page.js" as="script">
\`\`\`

- **preload**：当前页必需但发现得晚的资源（CSS 里引用的字体、JS 里才插入的主图）。必须写对 \`as\`，字体的 \`crossorigin\` 不能省，否则会重复下载。
- **prefetch**：下一步导航可能用到的资源，优先级最低，浏览器空闲才取。
- **preconnect**：提前做 DNS + TCP + TLS，省掉关键请求的握手往返；只对少数最重要的域用，握手本身有成本。
- **dns-prefetch**：只解析 DNS，成本更低，作为 preconnect 的降级。
- **modulepreload**：预加载模块及其依赖图。

**注意**：preload 了却长时间不用，浏览器会告警并浪费带宽；预加载过多会挤占真正关键资源的带宽。HTTP/2 之后请求数不再是主要瓶颈，优先级与体积才是。`,
      followups: [
        'preload 字体为什么必须加 crossorigin？',
        '怎么判断该 preload 还是 prefetch？',
        'fetchpriority 能覆盖浏览器默认优先级吗？',
      ],
      see: ['frontend/performance-loading', 'frontend/performance-media'],
    },
    {
      id: 'fe-perf-split',
      question: '代码分割怎么做？分包粒度怎么定，怎么验证有效？',
      level: '进阶',
      brief:
        '按路由和重组件做动态 import，稳定的第三方库单独成块利用长缓存；粒度以首屏必需为准，用打包分析报告和实测加载数据验证。',
      answer: `**三个层次**：
1. **路由级**：每个页面一个 chunk，进入才加载。
2. **组件级**：弹窗、富文本编辑器、图表、地图这类体积大且非首屏的组件用动态 \`import()\`。
3. **依赖级**：框架与稳定库单独成块，业务代码变更不会让它们的缓存失效。

\`\`\`js
const Editor = defineAsyncComponent(() => import('./HeavyEditor.vue'))
// React:const Editor = lazy(() => import('./HeavyEditor'))
\`\`\`

Vite / Rollup 用 \`build.rollupOptions.output.manualChunks\` 控制分组，webpack 用 \`splitChunks.cacheGroups\`。

**粒度取舍**：切太细会导致请求数与瀑布层数上升，反而更慢；切太粗则首屏背了不需要的代码。原则是"首屏必需的进主块，其余按使用时机切"。

**配套手段**：Tree Shaking（ESM + \`sideEffects\`）、按需引入组件库、图标只打包用到的、polyfill 按目标浏览器差异化下发、\`import()\` 配合 \`prefetch\` 在空闲时提前取下一路由。

**验证**：用 rollup-plugin-visualizer / webpack-bundle-analyzer 看体积构成，对比构建产物大小与真实首屏加载瀑布，而不是只看总大小。重复打包（同一库多版本共存）用 \`npm ls <pkg>\` 排查。`,
      followups: [
        '动态 import 的 chunk 命名与缓存怎么配合？',
        '怎么发现重复打包的依赖？',
        '懒加载组件的 loading 与失败态怎么处理？',
      ],
      see: ['frontend/performance-split', 'frontend/module-bundler', 'frontend/module-package'],
    },
    {
      id: 'fe-perf-leak',
      question: '前端内存泄漏常见原因有哪些？怎么定位？',
      level: '深入',
      brief:
        '常见于未解绑的监听与定时器、被闭包持有的已移除 DOM、只增不减的全局缓存、未断开的观察器与连接；用堆快照对比与 Detached 节点面板定位。',
      answer: `**常见来源**：
- \`addEventListener\` 后没有 \`removeEventListener\`，尤其是绑在 window / document 上的。
- \`setInterval\` 未清理，回调闭包连带整条作用域链存活。
- 已从文档移除的 DOM 仍被 JS 变量或闭包引用（detached DOM）。
- 模块级 \`Map\` / 数组当缓存却无上限与淘汰策略。
- \`IntersectionObserver\` / \`ResizeObserver\` / \`MutationObserver\` 未 \`disconnect\`。
- WebSocket、SSE、Worker 未关闭；框架组件卸载时未取消订阅。

**定位流程**：
1. Performance 面板录制一段操作，看 JS Heap 曲线是否只升不降。
2. Memory 面板做**三次堆快照对比**：基线 → 反复执行可疑操作 → 强制 GC 后再拍。对比视图里看新增且未释放的对象。
3. 搜 \`Detached\` 找游离 DOM，顺着 Retainers 链找到底是谁在引用。
4. 按引用链回代码里补清理逻辑。

**预防**：组件里成对写"订阅 / 退订"；统一用 \`AbortController\` 的 \`signal\` 注册监听器，卸载时一次 abort；缓存改 \`WeakMap\` 或加 LRU 上限；SPA 路由切换后做一轮内存回归。`,
      followups: [
        'WeakMap 为什么能避免泄漏？',
        '怎么强制 GC 做对比？',
        'AbortController 怎么批量解绑监听？',
      ],
      see: ['frontend/performance-runtime', 'frontend/js-scope'],
    },
    {
      id: 'fe-perf-workflow',
      question: '给你一个"页面很卡"的反馈，你的排查流程是什么？',
      level: '进阶',
      brief:
        '先复现并量化，再按网络、解析渲染、JS 执行、内存四类定位瓶颈，做针对性优化后用同一指标回归，最后加线上监控防复发。',
      answer: `**1. 明确问题**：是首屏慢、滚动掉帧、点击无响应，还是长时间使用后变慢？四种指向完全不同的原因。拿到机型、网络、页面与操作步骤。

**2. 量化基线**：Lighthouse 取实验室分数，RUM 取真实 p75；Performance 面板录一段真实操作，看 Long Task、帧率、主线程占用。

**3. 分类定位**：

| 现象 | 工具与信号 | 常见原因 |
| --- | --- | --- |
| 首屏慢 | Network 瀑布、TTFB、FCP / LCP | 服务端慢、资源大、渲染阻塞 |
| 滚动掉帧 | Performance 里的紫色 Layout / 绿色 Paint 密集 | 强制同步布局、层爆炸、阴影与滤镜过重 |
| 点击卡 | Long Task、INP | 同步大计算、一次性渲染过多节点 |
| 越用越慢 | JS Heap 曲线、堆快照 | 内存泄漏 |

**4. 针对性优化**：一次只改一类，改完复测同一指标，记录前后数据。

**5. 防复发**：把指标接入线上监控与告警，CI 里加体积预算与 Lighthouse 门槛，关键交互补端到端用例。

**表达要点**：面试里给出"现象 → 数据 → 归因 → 改动 → 复测数字"的完整闭环，比列举优化手段更能体现经验。`,
      followups: [
        '怎么在 CI 里做性能防退化？',
        '低端机上怎么模拟测试？',
        'Long Task 的判定标准是什么？',
      ],
      see: ['frontend/performance-measure', 'frontend/practice-debug', 'frontend/testing-ci'],
    },
  ],
}