import type { InterviewGroup } from '../types'

/** Vue 框架:JD 第 4 条(至少精通一种框架) */
export const vueGroup: InterviewGroup = {
  id: 'fe-vue',
  name: 'Vue 框架',
  intro: 'JD 的技能标签里有 Vue。按"响应式 → 组件 → 渲染 → 工程"的顺序问，是这类岗位的常见路径。',
  jd: [4],
  questions: [
    {
      id: 'fe-vue-reactivity',
      question: 'Vue 2 和 Vue 3 的响应式原理有什么不同？为什么换成 Proxy？',
      level: '深入',
      brief:
        'Vue 2 用 Object.defineProperty 在初始化时递归劫持已有属性；Vue 3 用 Proxy 代理整个对象并惰性递归，能感知新增删除、数组下标与 Map/Set。',
      answer: `**Vue 2 的做法与限制**：初始化时遍历 data，对每个属性 \`defineProperty\` 装 getter / setter。因此：
- 新增 / 删除属性感知不到，要 \`Vue.set\` / \`Vue.delete\`。
- 数组下标赋值与改 \`length\` 感知不到，靠重写 7 个变更方法（push / pop / shift / unshift / splice / sort / reverse）兜住。
- 深层对象在初始化时就要全部遍历，大对象启动成本高。

**Vue 3 的做法**：\`new Proxy(target, handlers)\` 拦截 get / set / has / deleteProperty / ownKeys，配合 \`Reflect\` 保证语义正确。
- **惰性**：只有访问到的嵌套对象才被代理，初始化更快。
- **覆盖更全**：新增删除、数组下标、\`Map\` / \`Set\` / \`WeakMap\` 都能追踪。
- **依赖结构**：\`targetMap: WeakMap<target, Map<key, Set<effect>>>\`。get 时 \`track\` 收集当前 effect，set 时 \`trigger\` 通知对应 effect 重新执行。

**代价**：Proxy 无法降级到 IE11，所以 Vue 3 放弃了 IE；\`reactive\` 返回的是代理对象，与原对象引用不相等，混用会踩坑。

**同一思路的其他实现**：React 靠显式 setState 触发重渲染，Solid / Vue Vapor 走编译期细粒度绑定，Svelte 靠编译期赋值改写。能横向比较说明理解的是问题本身而非某个 API。`,
      followups: [
        'track / trigger 的依赖表结构是什么？',
        '为什么 reactive 不能解构？',
        'Proxy 相比 defineProperty 还多拦截了什么？',
      ],
      see: ['frontend/vue-reactivity', 'frontend/vue-ref'],
    },
    {
      id: 'fe-vue-ref-reactive',
      question: 'ref 和 reactive 怎么选？为什么 ref 需要 .value？',
      level: '进阶',
      brief:
        '原始值只能用 ref；对象两者都行，但 reactive 解构或整体替换会丢响应性。ref 用对象包一层来给原始值装 getter/setter，所以要 .value。',
      answer: `**为什么需要 \`.value\`**：Proxy 只能代理对象，原始值没有属性可拦截。ref 把它包成 \`{ value }\` 这样的对象，在 getter 里 track、setter 里 trigger，\`.value\` 就是那个被劫持的属性。模板里会自动解包，所以模板中不用写 \`.value\`。

**选型建议**：
- 原始值、需要整体替换的对象（接口返回的列表、表单模型）→ \`ref\`。
- 局部聚合的、不会整体替换的对象 → \`reactive\`，写起来少一层 \`.value\`。
- 团队统一用 \`ref\` 也很常见，心智负担最小。

**reactive 的三个坑**：

\`\`\`js
const state = reactive({ count: 0, list: [] })
let { count } = state          // 丢响应性:拿到的是当时的原始值
state = { count: 1 }           // 丢响应性:换掉了代理对象
const raw = { a: 1 }
const p = reactive(raw)        // p !== raw,混用会读到未追踪的数据
\`\`\`

解构用 \`toRefs(state)\`，单个属性用 \`toRef(state, 'count')\`。

**相关工具**：\`shallowRef\` / \`shallowReactive\` 只代理第一层，适合大列表与第三方实例；\`markRaw\` 标记永不代理（地图实例、图表实例）；\`readonly\` 对外暴露只读视图；\`customRef\` 自定义追踪时机（防抖输入）。`,
      followups: [
        'toRefs 和 toRef 的区别？',
        'shallowRef 修改内部属性怎么触发更新？',
        '为什么图表实例要 markRaw？',
      ],
      see: ['frontend/vue-ref', 'frontend/vue-reactivity'],
    },
    {
      id: 'fe-vue-computed-watch',
      question: 'computed、watch、watchEffect 有什么区别？分别什么时候用？',
      level: '进阶',
      brief:
        'computed 是有缓存的派生值；watch 显式指定来源、能拿新旧值、默认惰性；watchEffect 立即执行并自动收集依赖。',
      answer: `| | 缓存 | 执行时机 | 新旧值 | 依赖 |
| --- | --- | --- | --- | --- |
| \`computed\` | 有，依赖不变不重算 | 惰性，被读取时才求值 | 无 | 自动 |
| \`watch\` | 无 | 默认惰性，\`immediate\` 可改 | 有 | 显式指定 |
| \`watchEffect\` | 无 | 立即执行一次 | 无 | 自动（执行中访问到的） |

**选型**：
- 由现有状态算出来的值 → \`computed\`。不要在模板里写复杂表达式或调用方法，那样每次渲染都重算。
- 状态变化后要做副作用（发请求、写 localStorage、操作第三方库）→ \`watch\`。
- 依赖多且都要跟踪、不关心旧值 → \`watchEffect\`。

**关键细节**：
- \`computed\` 里不要写副作用，它可能被多次求值或不被求值。
- \`watch\` 监听对象默认是浅监听，需要 \`deep: true\`（有性能代价）；监听 getter 更精准：\`watch(() => state.user.id, fn)\`。
- \`flush\` 选项：\`'pre'\`（默认，组件更新前）、\`'post'\`（DOM 更新后，要读新 DOM 时用）、\`'sync'\`（同步，慎用）。
- 竞态与清理：回调里发的请求要在下一次触发或卸载时取消，用 \`onWatcherCleanup\` 注册清理函数。`,
      followups: [
        'computed 的缓存是怎么失效的？',
        'watch 一个 reactive 对象为什么要 deep？',
        'watchEffect 里怎么避免多余的依赖？',
      ],
      see: ['frontend/vue-reactivity', 'frontend/framework-state', 'frontend/data-race'],
    },
    {
      id: 'fe-vue-lifecycle',
      question: 'Vue 的生命周期有哪些？父子组件的执行顺序是什么？请求放哪一步？',
      level: '基础',
      brief:
        'setup → beforeMount → mounted → beforeUpdate → updated → beforeUnmount → unmounted；挂载时子先完成、父后完成，卸载同理。不依赖 DOM 的请求可以更早发。',
      answer: `**组合式 API 对应关系**：\`setup\` 覆盖 beforeCreate / created，其余为 \`onBeforeMount\` / \`onMounted\` / \`onBeforeUpdate\` / \`onUpdated\` / \`onBeforeUnmount\` / \`onUnmounted\`；\`keep-alive\` 组件另有 \`onActivated\` / \`onDeactivated\`；\`onErrorCaptured\` 捕获后代错误。

**顺序规律**：挂载与更新都是"父先进入、子先完成"。

\`\`\`text
挂载:父 beforeMount → 子 beforeMount → 子 mounted → 父 mounted
更新:父 beforeUpdate → 子 beforeUpdate → 子 updated → 父 updated
卸载:父 beforeUnmount → 子 beforeUnmount → 子 unmounted → 父 unmounted
\`\`\`

**请求放哪**：
- 不依赖 DOM → 越早越好，\`setup\` 里就能发，能省掉一次挂载等待。
- 需要容器尺寸或第三方实例（图表、地图）→ \`onMounted\`。
- SSR 场景要在服务端预取，用框架的数据获取封装（如 \`useAsyncData\`）或 \`onServerPrefetch\`，否则会二次请求且首屏没数据。

**清理**：定时器、监听器、订阅、观察器一律在 \`onUnmounted\` 里释放；\`keep-alive\` 缓存的组件还要考虑 \`onDeactivated\` 时暂停。

**注意**：\`onUpdated\` 里改状态可能造成无限更新循环；DOM 相关的读取用 \`nextTick\` 或 \`flush: 'post'\` 的 watch。`,
      followups: [
        'keep-alive 下 mounted 还会再触发吗？',
        'SSR 时哪些钩子不会执行？',
        '为什么 updated 里改状态危险？',
      ],
      see: ['frontend/framework-lifecycle', 'frontend/vue-builtin', 'frontend/vue-ssr'],
    },
    {
      id: 'fe-vue-communication',
      question: 'Vue 组件通信有哪些方式？跨层级和跨页面怎么选？',
      level: '基础',
      brief:
        '父子用 props / emit 与 v-model，跨层级用 provide / inject，全局客户端状态用 Pinia；模板内容分发用插槽，直接调子组件方法用 defineExpose。',
      answer: `**按距离选**：

| 场景 | 方案 |
| --- | --- |
| 父 → 子 | \`props\`（单向数据流） |
| 子 → 父 | \`emit\` 事件 |
| 双向绑定 | \`v-model\`（\`modelValue\` + \`update:modelValue\`，可命名多个） |
| 跨多层 | \`provide\` / \`inject\`（配合 readonly 与更新函数保持单向） |
| 全局客户端状态 | Pinia store |
| 内容分发 | 默认插槽 / 具名插槽 / 作用域插槽 |
| 父调子方法 | \`defineExpose\` + 模板 ref |
| 透传属性 | \`$attrs\` + \`inheritAttrs: false\` |

**几条原则**：
- props 只读，子组件不要直接改；要改就 emit 让父级改，或用本地副本 + 同步。
- provide / inject 适合"组件族内部上下文"（表单、表格、树），不适合当全局状态总线。
- 事件总线（mitt）在大型项目里难以追踪来源，优先用 store。
- **服务端数据不要塞进全局 store**：用请求层缓存（如 TanStack Query 之类）管理加载、失效与重试，store 只放真正的客户端状态（当前用户、主题、向导草稿）。

**Vue 3.4+**：\`defineModel()\` 宏简化 v-model；\`defineSlots\` / 泛型组件让类型更完整。`,
      followups: [
        'v-model 在自定义组件上怎么实现？',
        'provide / inject 是响应式的吗？',
        '为什么不建议用事件总线？',
      ],
      see: ['frontend/vue-component', 'frontend/framework-component', 'frontend/vue-state'],
    },
    {
      id: 'fe-vue-key-diff',
      question: '列表里的 key 有什么作用？Vue 的 diff 算法是怎么做的？',
      level: '深入',
      brief:
        'key 是节点身份，让 diff 能复用而不是重建；Vue 2 用双端比较，Vue 3 在此基础上用最长递增子序列把移动次数降到最少。',
      answer: `**key 的作用**：同层比较时按 key 判断"是不是同一个节点"。key 相同则复用 DOM 与组件实例、只更新差异；不同则销毁重建。

**用 index 当 key 的问题**：插入、删除、排序后同一位置的 key 变了，节点身份错配。表现为输入框内容串行、动画错乱、组件内部状态跟着错位。用稳定业务 id。

**Vue 2 的双端比较**：新旧列表各设头尾指针，四种组合依次比（旧头新头、旧尾新尾、旧头新尾、旧尾新头），命中就复用并移动指针；都不命中则按 key 建映射查找。

**Vue 3 的 keyed diff**：
1. 先从头、尾分别处理相同前缀与后缀，快速缩小区间。
2. 中间乱序部分建立 key → 新下标映射。
3. 求**最长递增子序列**，落在序列里的节点位置相对不变，只移动其余节点，移动次数最少。

**编译期优化同样重要**（Vue 3 真正的性能来源）：静态提升、Patch Flag 标记动态部分、Block Tree 把 diff 范围缩到动态节点、事件处理函数缓存。所以 Vue 3 的更新成本更多与"动态节点数量"相关，而非模板总大小。

**React 对比**：React 单向遍历 + lastPlacedIndex 判断移动，不做最长递增子序列，因此对某些乱序场景移动更多。`,
      followups: [
        '为什么不用 index 当 key？举个具体 bug',
        'Patch Flag 是什么？',
        'Vue 3 为什么比 Vue 2 更新更快？',
      ],
      see: ['frontend/vue-renderer', 'frontend/vue-compiler', 'frontend/framework-render-list'],
    },
    {
      id: 'fe-vue-nexttick',
      question: 'nextTick 是什么原理？什么场景必须用它？',
      level: '进阶',
      brief:
        'Vue 把同一轮内的状态变更合并成一次异步更新，nextTick 返回在这批更新与 DOM 刷新之后才 resolve 的 Promise；改完状态要立刻读新 DOM 时用它。',
      answer: `**为什么需要**：状态变更不会同步改 DOM。同一个 tick 内多次修改会被去重合并，组件的渲染 effect 进队列，在微任务里统一 flush。所以改完状态马上读 \`offsetHeight\` 拿到的还是旧值。

\`\`\`js
count.value++
console.log(el.textContent)        // 旧值
await nextTick()
console.log(el.textContent)        // 新值
\`\`\`

**原理**：\`nextTick(fn)\` 把回调挂在当前 flush 的 Promise 之后（\`currentFlushPromise.then(fn)\`），没有进行中的 flush 时挂到已 resolve 的 Promise 上。本质是微任务排队，与更新队列共用同一条时序。Vue 2 时代降级链是 Promise → MutationObserver → setImmediate → setTimeout。

**典型场景**：
- 改完数据后测量元素尺寸、滚动到底部、聚焦新插入的输入框。
- 展开面板后立刻计算高度做过渡。
- 依赖新 DOM 的第三方库初始化。

**替代写法**：\`watch(src, fn, { flush: 'post' })\` 同样在 DOM 更新后执行，语义更明确。

**注意**：nextTick 只保证 Vue 的 DOM 更新完成，不保证图片已加载、字体已就绪或浏览器已绘制；那些要等 \`load\` 或 \`requestAnimationFrame\`。`,
      followups: [
        '为什么同一 tick 多次改状态只更新一次？',
        'flush: post 的 watch 和 nextTick 有什么区别？',
        'nextTick 后一定能拿到图片高度吗？',
      ],
      see: ['frontend/vue-renderer', 'frontend/js-eventloop'],
    },
    {
      id: 'fe-vue-perf',
      question: 'Vue 项目有哪些性能优化手段？',
      level: '进阶',
      brief:
        '先减少不必要的渲染（computed 缓存、v-memo、稳定 key、shallowRef），再减少首屏体积（异步组件、路由分包），最后处理长列表与缓存复用。',
      answer: `**渲染层**
- 派生数据用 \`computed\`，不要在模板里调方法。
- 大对象用 \`shallowRef\` / \`shallowReactive\`，第三方实例用 \`markRaw\`，避免无意义的深度代理。
- 静态内容 \`v-once\`；条件性跳过子树用 \`v-memo\`。
- 列表给稳定 key；避免 \`v-if\` 与 \`v-for\` 写在同一元素上。
- 频繁切换用 \`v-show\`（只切 CSS），条件很少成立用 \`v-if\`（不渲染）。
- 慎用 \`deep: true\` 的 watch，改成监听具体字段。

**体积与加载**
- 路由级分包 + \`defineAsyncComponent\` 懒加载重组件，配 loading 与错误态。
- 组件库按需引入，图标只打包用到的。
- \`keep-alive\` 缓存列表页，返回时不重建；配 \`include\` / \`max\` 控制数量。

**大数据量**
- 虚拟列表把 DOM 控制在几十个；分页或无限滚动。
- 纯计算搬 Web Worker；长任务切片。

**架构层**
- SSR / SSG 改善首屏与 SEO，注意水合成本；重交互页面可以只对首屏做服务端渲染。
- 服务端状态交给请求缓存层，避免每次进页面都重新拉全量。

**验证**：用 Vue DevTools 的渲染耗时与 Performance 面板确认改动有效，别凭感觉优化。`,
      followups: [
        'v-memo 适合什么场景？',
        'keep-alive 的内存怎么控制？',
        'SSR 水合慢怎么优化？',
      ],
      see: ['frontend/vue-builtin', 'frontend/performance-runtime', 'frontend/framework-render-mode'],
    },
    {
      id: 'fe-vue-state',
      question: 'Pinia 和 Vuex 有什么区别？项目里的状态该怎么划分？',
      level: '进阶',
      brief:
        'Pinia 去掉 mutations、直接改 state、天然 TypeScript 友好、store 扁平无模块嵌套；状态划分的核心是区分服务端数据与客户端状态。',
      answer: `**Pinia 的改进**：
- 只有 \`state\` / \`getters\` / \`actions\`，同步异步都写在 action 里，不再需要 mutation。
- 完整类型推导，不需要为 store 写泛型样板。
- store 扁平，按需定义与组合，没有 modules 嵌套与命名空间。
- 支持组合式写法、插件、devtools 时间旅行，SSR 友好，体积更小。

**状态划分（比 API 更重要）**：

| 类别 | 例子 | 放哪 |
| --- | --- | --- |
| 服务端状态 | 商品列表、用户资料 | 请求缓存层，带失效与重试；不要长期驻留 store |
| 全局客户端状态 | 登录态、主题、语言、权限 | Pinia |
| 局部 UI 状态 | 弹窗开关、当前 tab、输入草稿 | 组件内 ref |
| 可推导数据 | 过滤后的列表、合计 | computed / getters，不单独存 |
| URL 状态 | 分页、筛选、排序 | 放 query，便于分享与回退 |

**几条经验**：
- 能放组件内就别放全局；能推导就别存两份，否则一定要写同步逻辑。
- store 里不要存 DOM 引用与不可序列化对象。
- 持久化只挑必要字段（主题、折叠状态），并处理版本迁移与解析失败。
- 把 URL 当状态容器，能省掉大量"返回列表页要恢复筛选"的胶水代码。`,
      followups: [
        '为什么服务端状态不适合放 store？',
        'Pinia 怎么做持久化与版本迁移？',
        'getters 有缓存吗？',
      ],
      see: ['frontend/vue-state', 'frontend/framework-state', 'frontend/data-cache'],
    },
  ],
}