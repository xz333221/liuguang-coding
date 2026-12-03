import type { InterviewGroup } from '../types'

/** Node.js:JD 第 3 条 */
export const nodeGroup: InterviewGroup = {
  id: 'fe-node',
  name: 'Node.js 与服务端能力',
  intro: 'JD 把 Node.js 和 JavaScript 并列要求"精通"，通常是想找能自己搭 BFF、做 SSR 与工具链的人。',
  jd: [3],
  questions: [
    {
      id: 'fe-node-eventloop',
      question: 'Node 的事件循环分哪几个阶段？和浏览器有什么差别？',
      level: '深入',
      brief:
        'timers → pending callbacks → poll → check → close callbacks 循环推进；nextTick 队列优先于 Promise 微任务，Node 11 之后每个宏任务回调后都会清空微任务。',
      answer: `**阶段顺序**：
1. **timers**：执行到期的 \`setTimeout\` / \`setInterval\`。
2. **pending callbacks**：上一轮延迟的系统级回调（如 TCP 错误）。
3. **idle / prepare**：内部使用。
4. **poll**：取 I/O 事件与回调，必要时阻塞等待。
5. **check**：执行 \`setImmediate\`。
6. **close callbacks**：\`socket.on('close')\` 之类。

**微任务时机**：\`process.nextTick\` 队列先清空，再清 Promise 微任务队列。Node 11 起与浏览器对齐——每执行完一个宏任务回调就清一次，而不是整个阶段结束才清。

**经典题**：

\`\`\`js
setTimeout(() => console.log('timeout'))
setImmediate(() => console.log('immediate'))
// 顶层执行:顺序不确定(取决于进程启动耗时是否已过 1ms)

require('fs').readFile(__filename, () => {
  setTimeout(() => console.log('timeout'))
  setImmediate(() => console.log('immediate'))
})
// I/O 回调里:immediate 一定先,因为紧接着就是 check 阶段
\`\`\`

**与浏览器的差别**：浏览器一轮是"一个宏任务 + 清空微任务 + 可能渲染"，没有阶段划分，也没有 \`setImmediate\`；渲染相关 API（rAF）在 Node 中不存在。

**实践含义**：\`process.nextTick\` 里递归会让 I/O 饿死，比微任务递归更危险；CPU 密集任务无论放哪个阶段都会卡住整个循环。`,
      followups: [
        'nextTick 递归为什么比 Promise 递归更危险？',
        'poll 阶段什么情况下会阻塞？',
        '怎么判断事件循环被阻塞了？',
      ],
      see: ['frontend/js-eventloop'],
    },
    {
      id: 'fe-node-concurrency',
      question: 'Node 单线程为什么能扛高并发？什么时候需要多进程或 Worker？',
      level: '进阶',
      brief:
        'JS 执行是单线程，但 I/O 交给操作系统异步通知与 libuv 线程池，线程不等结果；CPU 密集任务会堵住事件循环，要用 worker_threads 或 cluster。',
      answer: `**并发模型**：
- 网络 I/O 走操作系统的就绪通知（epoll / kqueue / IOCP），不占线程等待。
- 文件、DNS、部分 crypto 与 zlib 交给 **libuv 线程池**（默认 4 个线程，可用 \`UV_THREADPOOL_SIZE\` 调整）。
- JS 回调始终在主线程串行执行，所以没有竞态锁问题，但**任何同步长计算都会卡住所有请求**。

**判断标准**：I/O 密集 → 单进程异步就够；CPU 密集 → 必须挪出去。

| 手段 | 适用 | 特点 |
| --- | --- | --- |
| \`worker_threads\` | 图片处理、加解密、大 JSON 解析、SSR 渲染 | 同进程多线程，可用 SharedArrayBuffer 共享内存 |
| \`cluster\` / PM2 多实例 | 利用多核提升整体吞吐 | 多进程共享端口，进程隔离，崩溃互不影响 |
| 独立服务 / 队列 | 重任务、可延迟任务 | 彻底移出请求链路 |

**要避免的写法**：同步 fs API、同步 \`JSON.parse\` 超大字符串、复杂正则回溯、循环里做重计算。

**观测**：用 \`perf_hooks\` 的 event loop delay 或框架指标看循环延迟；延迟持续升高说明有阻塞。

**稳定性**：未捕获异常与未处理 rejection 要记录并优雅退出（先停止接收新请求、处理完在途请求再退），由进程管理器拉起，不要吞掉异常继续跑。`,
      followups: [
        'libuv 线程池默认多大？怎么调？',
        'cluster 和 worker_threads 怎么选？',
        '优雅退出要处理哪些事？',
      ],
      see: ['frontend/js-eventloop', 'frontend/performance-runtime'],
    },
    {
      id: 'fe-node-stream',
      question: 'Node 的 Stream 有哪几类？背压是什么，怎么处理？',
      level: '深入',
      brief:
        'Readable、Writable、Duplex、Transform 四类；背压是生产快于消费导致缓冲堆积，pipe / pipeline 会自动暂停上游，手写时要判断 write() 的返回值。',
      answer: `**四类流**：可读（fs.createReadStream、HTTP 请求）、可写（HTTP 响应、文件写）、双工（TCP socket）、转换（zlib gzip、自定义处理）。

**价值**：按块处理，内存占用与文件大小无关。1GB 文件用 \`readFile\` 会一次性进内存，用流则只占几个缓冲区。

**背压（backpressure）**：写入方速度超过消费方时数据堆在内存里。\`writable.write(chunk)\` 返回 \`false\` 表示已超过 \`highWaterMark\`，应停止写入，等 \`drain\` 事件再继续。

\`\`\`js
const { pipeline } = require('node:stream/promises')
await pipeline(
  fs.createReadStream('big.csv'),
  zlib.createGzip(),
  fs.createWriteStream('big.csv.gz'),
)
\`\`\`

**优先用 \`pipeline\`**：它自动处理背压、错误传播与流销毁。\`pipe\` 不会转发错误，也不会在一端出错时清理另一端，容易泄漏文件句柄。

**现代写法**：可读流是异步可迭代对象，\`for await (const chunk of readable)\` 天然带背压，逻辑更直观。

**前端相关场景**：文件上传直传、大文件分片、CSV 导出、SSE 推流、SSR 的流式渲染（\`renderToPipeableStream\`）。`,
      followups: [
        'pipe 和 pipeline 的区别？',
        'highWaterMark 设大设小有什么影响？',
        'SSR 流式渲染带来什么收益？',
      ],
      see: ['frontend/vue-ssr', 'frontend/framework-render-mode'],
    },
    {
      id: 'fe-node-middleware',
      question: 'Express 和 Koa 的中间件机制有什么不同？洋葱模型怎么实现？',
      level: '进阶',
      brief:
        'Express 是线性 next() 回调链，错误靠四参数中间件；Koa 用 async/await，await next() 前后各执行一次，形成洋葱模型。',
      answer: `**Express**：中间件按注册顺序执行，调用 \`next()\` 进入下一个，不调用就终止。错误处理中间件有四个参数 \`(err, req, res, next)\`，需要 \`next(err)\` 触发。异步函数里抛错不会自动捕获，要手动 \`next(err)\` 或包一层。

**Koa**：中间件是 \`async (ctx, next)\`，\`await next()\` 之前的代码是"进入"，之后的是"回溯"，天然形成洋葱。

\`\`\`js
app.use(async (ctx, next) => {
  const start = Date.now()
  await next()                       // 交给下游
  ctx.set('X-Response-Time', Date.now() - start)  // 下游完成后回溯
})
\`\`\`

**compose 的核心**（手写题）：

\`\`\`js
function compose(middlewares) {
  return function (ctx) {
    function dispatch(i) {
      if (i >= middlewares.length) return Promise.resolve()
      return Promise.resolve(middlewares[i](ctx, () => dispatch(i + 1)))
    }
    return dispatch(0)
  }
}
\`\`\`

生产实现还要防止同一个中间件里多次调用 \`next()\`（用 index 记录已执行位置并抛错）。

**洋葱模型的实际价值**：耗时统计、事务、日志上下文、错误兜底、响应包装这类"前后成对"的逻辑写在一个中间件里即可，Express 需要拆成两处或用 \`res.on('finish')\`。`,
      followups: [
        '为什么 Koa 的 try/catch 能兜住下游错误？',
        '中间件顺序错了会出什么问题？',
        '怎么防止 next() 被重复调用？',
      ],
      see: ['frontend/js-async-await', 'frontend/js-promise'],
    },
    {
      id: 'fe-node-bff-ssr',
      question: 'BFF 和 SSR 分别解决什么问题？引入它们的代价是什么？',
      level: '进阶',
      brief:
        'BFF 为前端裁剪与聚合接口，减少往返与端上拼装逻辑；SSR 让首屏内容随 HTML 到达并利于抓取。代价都是多了一层需要运维、监控和容量规划的服务。',
      answer: `**BFF（Backend for Frontend）**
- 收益：一次请求拿到页面所需的全部数据；按端裁剪字段（移动端少传）；聚合多个后端服务；把鉴权、灰度、兼容逻辑收在服务端。
- 代价：多一跳延迟；要有超时、重试、熔断与降级；后端字段变更要同步维护；需要日志、链路追踪与容量评估。
- 边界：BFF 只做编排与裁剪，不放业务规则，否则会慢慢长成第二个单体。

**SSR**
- 收益：首屏内容更早可见、SEO 友好、弱网与低端机体验更稳。
- 代价：服务端 CPU 与内存成本；水合期间可能不可交互；请求级状态必须隔离（模块级单例会跨请求串数据）；容易内存泄漏；缓存策略复杂。
- 选型：内容型且更新不频繁 → SSG / ISR；个性化强 → SSR + 流式渲染；纯后台系统 → CSR 就够，别为了 SSR 而 SSR。

**上线前必须准备**：健康检查与优雅退出、请求级日志与 traceId、错误上报（含 sourcemap）、限流与超时、压测与容量、灰度与回滚方案。

**回答策略**：先说收益，再主动说代价与兜底，比只夸优点更能体现做过线上服务。`,
      followups: [
        'SSR 里为什么不能用模块级单例存用户状态？',
        '水合不一致（hydration mismatch）怎么排查？',
        'BFF 挂了怎么降级？',
      ],
      see: ['frontend/vue-ssr', 'frontend/framework-render-mode', 'frontend/practice-deploy'],
    },
  ],
}

/** 工程化与构建:JD 第 8 条 */
export const engineeringGroup: InterviewGroup = {
  id: 'fe-engineering',
  name: '工程化与构建',
  intro: 'JD 第 8 条要求了解 ES6 与工程化工具。这一组考的是"为什么这么配"，不是背配置项。',
  jd: [8],
  questions: [
    {
      id: 'fe-eng-vite-webpack',
      question: 'Vite 为什么比 webpack 启动快？两者该怎么选？',
      level: '进阶',
      brief:
        'Vite 开发期不打包，用浏览器原生 ESM 按需编译，依赖用 esbuild 预构建；webpack 要先把整个依赖图打包完才能提供服务。生产环境 Vite 仍走 Rollup 打包。',
      answer: `**开发期差异**：
- webpack：从入口出发构建完整依赖图并打包，项目越大冷启动越慢；改一个文件要重新构建受影响的 chunk。
- Vite：源码以原生 ESM 交给浏览器，请求到哪个模块才转换哪个，启动时间与项目规模基本无关。\`node_modules\` 里的依赖用 esbuild（Go 编写）预构建成 ESM，顺带把几百个小文件合并，避免请求瀑布。

**为什么生产还要打包**：原生 ESM 在生产环境会产生大量请求与深层瀑布，且无法做跨模块的 Tree Shaking 与压缩。所以 Vite 生产用 Rollup（webpack 用自身），两者的产物优化目标一致。

**HMR 差异**：Vite 只需失效改动模块及其接受边界，链路短；webpack 需要重建 chunk。

**选型**：
- 新项目、标准 SPA / 组件库 → Vite，配置少、启动快。
- 依赖大量 webpack 专有 loader / plugin、微前端 Module Federation、老项目改造成本高 → 继续 webpack。
- 需要极致构建速度的大型仓库 → 关注 Rspack / Rolldown 这类 Rust 实现。

**回答要点**：说清"开发不打包、生产打包"这个分野，比只说"esbuild 快"准确得多。`,
      followups: [
        '依赖预构建解决了什么问题？',
        '为什么生产环境不能直接用原生 ESM？',
        'Vite 里怎么处理 CommonJS 依赖？',
      ],
      see: ['frontend/module-bundler', 'frontend/module-env'],
    },
    {
      id: 'fe-eng-tree-shaking',
      question: 'Tree Shaking 的原理是什么？哪些写法会让它失效？',
      level: '深入',
      brief:
        '基于 ESM 的静态依赖分析标记未使用导出，再由压缩器做死代码消除；CommonJS、动态属性访问、被判定有副作用的模块都会让它失效。',
      answer: `**两个前提**：
1. **ESM 静态结构**：\`import\` / \`export\` 在编译期可确定，打包器能标记哪些导出没被引用。
2. **副作用判定**：模块顶层可能有副作用（改全局、注册 polyfill），删掉会改变行为。靠 \`package.json\` 的 \`sideEffects: false\`（或列出确有副作用的文件）告诉打包器可以安全删除。

**常见失效原因**：
- 依赖只有 CJS 产物，或被 Babel 转成了 CJS（\`@babel/preset-env\` 要设 \`modules: false\`，把模块转换交给打包器）。
- \`import * as utils\` 后动态取属性 \`utils[name]\`，静态分析无法确定用了哪个。
- 桶文件（barrel）\`export * from\` 把整个库拉进依赖图，配合有副作用的模块就删不掉。
- 顶层执行了函数调用、类字段初始化等被认为有副作用的语句；确定纯的可以用 \`/*#__PURE__*/\` 标注。
- 开发模式不做 DCE，只有生产构建才生效。

**验证手段**：打包分析报告看体积构成；写一个只 import 单个函数的最小例子对比产物；\`sideEffects\` 改动后要跑一遍样式与 polyfill 是否还在（误标 false 会丢样式）。

**配套**：按需引入组件库、图标只引用用到的、\`lodash\` 用子路径或换 \`lodash-es\`。`,
      followups: [
        'sideEffects 写错会出什么问题？',
        '为什么 import * as 会破坏 shaking？',
        '怎么确认某个库真的被摇掉了？',
      ],
      see: ['frontend/module-bundler', 'frontend/module-package', 'frontend/performance-split'],
    },
    {
      id: 'fe-eng-hmr',
      question: 'HMR 的原理是什么？为什么有时改代码会整页刷新？',
      level: '深入',
      brief:
        '构建工具监听文件变化，通过 WebSocket 把更新推给浏览器，客户端运行时替换模块并重新执行；找不到接受更新的边界时就降级为整页刷新。',
      answer: `**流程**：
1. dev server 监听文件变更，重新编译该模块。
2. 通过 WebSocket 发送更新消息（模块 id、时间戳）。
3. 浏览器端 HMR 运行时沿依赖链向上找 \`accept\` 边界。
4. 找到则拉取新模块、替换并执行回调；找不到则 \`location.reload()\`。

**框架插件做了什么**：Vue / React 插件为每个组件建立接受边界，替换渲染逻辑的同时保留组件状态（React 靠 Fast Refresh，Vue 靠组件重载与状态保留）。所以改模板通常不丢状态，改状态定义或导出结构则可能重置。

**CSS 为什么"无感"**：样式模块直接替换 style 标签内容，不涉及 JS 状态。

**会整页刷新的常见情况**：改动文件不在模块图里（HTML、配置、env）、修改了没有接受边界的模块、修改被多处共享的顶层状态模块、HMR 连接断开。

**手写 API**（Vite）：

\`\`\`js
if (import.meta.hot) {
  import.meta.hot.accept('./dep.js', (mod) => { /* 用新模块 */ })
  import.meta.hot.dispose(() => { /* 清理定时器、订阅 */ })
}
\`\`\`

\`dispose\` 很重要：不清理会导致热更后定时器与监听器叠加。`,
      followups: [
        'Fast Refresh 为什么能保住组件状态？',
        '改 env 为什么要重启 dev server？',
        'HMR 后内存里出现重复定时器怎么排查？',
      ],
      see: ['frontend/module-bundler', 'frontend/module-env'],
    },
    {
      id: 'fe-eng-compat',
      question: 'Babel 和 polyfill 分别做什么？怎么按目标浏览器做兼容？',
      level: '进阶',
      brief:
        'Babel 转换语法（箭头函数、可选链），polyfill 补齐运行时 API（Promise、Array.at）；两者都由 browserslist 目标决定，按需引入避免全量打包。',
      answer: `**分工**：
- **语法转换**：新语法无法用函数补出来，必须编译成旧语法。由 \`@babel/preset-env\` 按 targets 决定转哪些。
- **API 补齐**：\`Promise\`、\`Object.entries\`、\`Array.prototype.at\` 这类是运行时缺失，用 core-js 之类的 polyfill 补。

**配置要点**：
- \`browserslist\` 写在 package.json 或 \`.browserslistrc\`，是 Babel、PostCSS、Autoprefixer 的共同输入，一处定义全站生效。
- \`useBuiltIns: 'usage'\` 按代码里实际用到的 API 注入，配 \`corejs: 3\`；\`'entry'\` 则按目标全量引入。
- 写库时用 \`@babel/plugin-transform-runtime\`，把 helper 与 polyfill 变成局部引用，避免污染宿主全局。
- \`modules: false\` 保留 ESM，交给打包器做 Tree Shaking。

**CSS 侧**：Autoprefixer 按同一份 browserslist 加前缀；新特性用 \`@supports\` 做特性检测降级，而不是靠 UA 判断。

**差异化下发**：现代浏览器发 ES2020 产物（\`<script type="module">\`），老浏览器发降级产物（\`nomodule\`），减少现代浏览器的体积负担。

**构建速度**：转译交给 esbuild / SWC，类型检查单独跑 \`tsc --noEmit\`——转译器不做类型检查，这两件事必须都保留。`,
      followups: [
        '为什么写库要用 transform-runtime？',
        'esbuild 能替代 tsc 吗？',
        '怎么决定 browserslist 的范围？',
      ],
      see: ['frontend/module-bundler', 'frontend/ts-why', 'frontend/module-env'],
    },
    {
      id: 'fe-eng-quality',
      question: '一个前端项目的工程规范你会怎么搭？',
      level: '基础',
      brief:
        '类型与静态检查兜住低级错误，格式化统一风格，提交钩子做增量检查，CI 跑全量校验与构建预算，测试按金字塔分层。',
      answer: `**分层设置**：

| 环节 | 工具 | 目的 |
| --- | --- | --- |
| 类型 | TypeScript \`strict\` + \`tsc --noEmit\` | 接口契约与空值安全 |
| 静态检查 | ESLint / oxlint | 可疑写法与团队约定 |
| 格式 | Prettier / Biome | 消除风格争论，diff 干净 |
| 提交前 | husky + lint-staged | 只检查改动文件，快 |
| 提交信息 | commitlint + 约定式提交 | 可生成 changelog、可追溯 |
| CI | 类型 + lint + 单测 + 构建 + 体积预算 + e2e 冒烟 | 合并前拦住退化 |
| 测试 | 单测（工具函数）→ 组件测试 → 少量 e2e | 按金字塔控制成本 |

**几条经验**：
- 规则要能自动修（\`--fix\`），否则会被绕过。
- CI 必须包含"构建能过"与"产物体积不超预算"，这两项最容易在评审里被忽略。
- 测试重点放在业务规则与易错边界，不要为了覆盖率给每个 getter 写用例。
- 依赖管理：锁文件入库、定期审计、升级分批做；\`npm ls <pkg>\` 查重复版本。
- 目录与命名约定写进 README，新人一天内能提交第一个 PR 才算合格。

**TypeScript 的取舍**：\`any\` 要当作技术债显式标注；对外接口用类型定义或从 OpenAPI 生成，避免手写与后端脱节。`,
      followups: [
        'lint-staged 为什么比全量 lint 好？',
        '测试金字塔各层的比例怎么定？',
        '怎么防止依赖体积失控？',
      ],
      see: ['frontend/module-lint', 'frontend/testing-pyramid', 'frontend/testing-ci', 'frontend/ts-why'],
    },
    {
      id: 'fe-eng-deploy',
      question: '前端构建产物怎么部署？缓存怎么配，灰度和回滚怎么做？',
      level: '进阶',
      brief:
        '带内容 hash 的静态资源配长强缓存加 immutable，HTML 不缓存或走协商缓存；发布保留旧版本资源，用灰度放量并保留一键回滚。',
      answer: `**缓存策略**：

\`\`\`nginx
location ~* \\.(js|css|png|woff2)$ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}
location = /index.html {
  add_header Cache-Control "no-cache";
}
\`\`\`

文件名带内容 hash，内容变了地址就变，所以可以放心长缓存；HTML 必须每次校验，否则用户拿到旧入口引用已删除的 chunk。

**发布要注意的坑**：
- **旧 HTML 请求新产物 404**：用户停留在旧页面时触发懒加载，会去请求已被删掉的 chunk。解法是保留最近几个版本的资源，并捕获 chunk 加载失败后提示刷新或自动 reload 一次。
- **原子发布**：先把资源全部上传，再切 HTML，避免中间态。
- **sourcemap**：上传到错误监控平台，不要公开可访问。
- **CDN 刷新**：HTML 与接口不缓存或短缓存，刷新策略与资源分开。

**灰度与回滚**：按用户比例或名单放量，观察错误率与关键指标；产物按版本号归档，回滚只切 HTML 指向，秒级完成。

**配套**：CI 里产出体积报告与构建产物清单；线上加资源加载失败与 JS 错误监控；SPA 要配 \`try_files\` 回落。`,
      followups: [
        '为什么 HTML 不能用长缓存？',
        'chunk 加载失败怎么优雅处理？',
        '灰度期间怎么对比性能指标？',
      ],
      see: ['frontend/practice-deploy', 'frontend/performance-cache', 'frontend/module-bundler'],
    },
  ],
}