import type { InterviewGroup } from '../types'

/** JavaScript 语言核心:JD 第 3、4、8 条 */
export const jsGroup: InterviewGroup = {
  id: 'fe-js',
  name: 'JavaScript 语言核心',
  intro: '类型、作用域、this、原型、异步这五条线，是前端面试问得最深也最容易露怯的地方。',
  jd: [3, 4, 8],
  questions: [
    {
      id: 'fe-js-types',
      question: 'JavaScript 有哪些数据类型？怎么准确判断一个值的类型？',
      level: '基础',
      brief:
        '七种原始类型加对象类型；判断用 typeof 看原始类型、Array.isArray 判数组、Object.prototype.toString.call 拿内置类型标签。',
      answer: `**原始类型（7 种）**：\`number\`、\`string\`、\`boolean\`、\`undefined\`、\`null\`、\`symbol\`、\`bigint\`。其余都是 \`object\`（数组、函数、Date、RegExp、Map、Set 等）。原始值按值传递、不可变；对象按引用传递。

**判断手段与各自的边界**：

| 手段 | 能做什么 | 坑 |
| --- | --- | --- |
| \`typeof x\` | 区分原始类型与函数 | \`typeof null === 'object'\`（历史遗留）；数组、Date 都返回 \`'object'\` |
| \`Array.isArray(x)\` | 判数组 | 跨 iframe / realm 也可靠 |
| \`x instanceof C\` | 判自定义类的实例 | 跨 realm 失效；原型可被改写 |
| \`Object.prototype.toString.call(x)\` | 拿到 \`[object Date]\` 这类内置标签 | 自定义类只给 \`[object Object]\`，除非声明 \`Symbol.toStringTag\` |
| \`Number.isNaN\` / \`Number.isFinite\` | 数值判定 | 全局 \`isNaN('abc')\` 为 true，会先做隐式转换 |

**存储层面的常见追问**：原始值存在栈上、对象存在堆上只是通俗说法；准确讲是变量绑定持有值或引用，引擎的具体分配策略由实现决定。回答时说"原始值不可变、对象通过引用共享"更稳。`,
      followups: [
        'typeof null 为什么是 object？',
        '0.1 + 0.2 !== 0.3 怎么解释，金额怎么算？',
        'Symbol 有什么用？WeakMap 的键为什么必须是对象？',
      ],
      see: ['frontend/js-type', 'frontend/js-equality'],
    },
    {
      id: 'fe-js-equality',
      question: '== 和 === 的区别？为什么 [] == ![] 结果是 true？',
      level: '进阶',
      brief:
        '=== 不做类型转换；== 会按规范做隐式转换。[] == ![] 里 ![] 先变成 false，空数组转原始值得空串，两边再转数字都是 0。',
      answer: `**\`===\`**：类型不同直接 false；同类型比值。两个例外：\`NaN !== NaN\`，\`+0 === -0\`。

**\`==\` 的关键规则**：
- \`null == undefined\` 为 true，且它们不等于其他任何值。
- 数字与字符串比：字符串转数字。
- 布尔值参与比较：先把布尔转数字。
- 对象与原始值比：对象先 \`ToPrimitive\`（依次试 \`Symbol.toPrimitive\`、\`valueOf\`、\`toString\`）。

**逐步推演 \`[] == ![]\`**：
1. \`![]\` → 数组是真值，取反得 \`false\`，式子变成 \`[] == false\`。
2. 布尔转数字 → \`[] == 0\`。
3. 数组转原始值 → \`[].toString()\` 得 \`''\`，式子变成 \`'' == 0\`。
4. 字符串转数字 → \`0 == 0\` → **true**。

**工程结论**：一律用 \`===\`；唯一可接受的 \`==\` 是 \`x == null\`（同时判 null 与 undefined）。需要处理 NaN 与 ±0 时用 \`Object.is\`，数组查重用 \`SameValueZero\` 语义的 \`includes\`。`,
      followups: ['Object.is 和 === 差在哪？', '为什么 NaN 不等于自己？', '对象转原始值的完整调用顺序？'],
      see: ['frontend/js-equality'],
    },
    {
      id: 'fe-js-scope',
      question: 'var、let、const 有什么区别？变量提升和暂时性死区是怎么回事？',
      level: '基础',
      brief:
        'var 是函数作用域、声明提升并初始化为 undefined；let/const 是块级作用域，声明提升但在赋值前处于暂时性死区，访问会抛错。',
      answer: `| | 作用域 | 提升 | 重复声明 | 重新赋值 |
| --- | --- | --- | --- | --- |
| \`var\` | 函数 | 提升并初始化为 \`undefined\` | 允许 | 允许 |
| \`let\` | 块 | 提升但不初始化（TDZ） | 报错 | 允许 |
| \`const\` | 块 | 提升但不初始化（TDZ） | 报错 | 禁止 |

**暂时性死区（TDZ）**：从进入块到声明语句执行之间，绑定已存在但不可访问，读或写都抛 \`ReferenceError\`。所以 \`typeof\` 一个 TDZ 中的变量也会抛错，而未声明的变量 \`typeof\` 只返回 \`'undefined'\`。

**\`const\` 锁的是绑定，不是值**：\`const obj = {}\` 之后 \`obj.a = 1\` 合法，\`obj = {}\` 报错。要真正冻结内容用 \`Object.freeze\`（浅冻结）。

**经典题**：

\`\`\`js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))  // 3 3 3
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i))  // 0 1 2
\`\`\`

\`let\` 在每次迭代创建新绑定，回调各自闭包住那一轮的 \`i\`；\`var\` 只有一个共享绑定。

**函数声明 vs 函数表达式**：函数声明整体提升，可在声明前调用；\`const fn = () => {}\` 受 TDZ 约束。`,
      followups: ['TDZ 的设计目的是什么？', '块级作用域在 ES6 之前怎么模拟？', 'Object.freeze 是深冻结吗？'],
      see: ['frontend/js-scope', 'frontend/js-function'],
    },
    {
      id: 'fe-js-closure',
      question: '闭包是什么？实际用在哪，会不会造成内存泄漏？',
      level: '进阶',
      brief:
        '闭包是函数连同它定义时所在词法环境的组合，让函数在外层执行结束后仍能访问那些变量；用于私有状态、回调保参、防抖节流与柯里化。',
      answer: `**成因**：JavaScript 采用词法作用域，函数记住的是**定义位置**的环境，而非调用位置。内层函数被返回或传出去后，它引用的外层变量无法回收，于是形成闭包。

**典型用途**：

\`\`\`js
// 私有状态:外部只能通过暴露的方法操作
function createCounter() {
  let count = 0
  return { inc: () => ++count, get: () => count }
}

// 防抖:定时器 id 藏在闭包里,调用方无需关心
function debounce(fn, wait = 300) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}
\`\`\`

模块模式、React Hooks 的状态、事件回调里保住循环当轮的变量，本质都是闭包。

**内存问题要说准**：闭包本身是语言机制，不等于泄漏。引擎只保留真正被引用的变量。真正的泄漏来自**引用长期不释放**：

- 忘记 \`clearInterval\` / \`removeEventListener\`，回调闭包连带整棵作用域活着。
- 闭包里持有了已从文档移除的 DOM 节点（detached DOM）。
- 模块级 Map / 数组当缓存却永不淘汰 —— 改用 \`WeakMap\` 或加上限与过期。

排查用 DevTools Memory 的堆快照对比，看 Detached 节点与 Retainers 链。`,
      followups: [
        '闭包和作用域链的关系？',
        'WeakMap 为什么能避免这类泄漏？',
        '怎么用堆快照定位泄漏？',
      ],
      see: ['frontend/js-scope', 'frontend/js-function', 'frontend/performance-runtime'],
    },
    {
      id: 'fe-js-this',
      question: 'this 的指向有哪几条规则？箭头函数的 this 有什么不同？',
      level: '进阶',
      brief:
        '按优先级：new 绑定 > call/apply/bind 显式绑定 > 对象方法隐式绑定 > 默认绑定；箭头函数没有自己的 this，取定义时外层作用域的值。',
      answer: `**四条规则（优先级从高到低）**：

1. \`new Fn()\`：this 指向新创建的实例。
2. \`fn.call(obj)\` / \`apply\` / \`bind(obj)\`：this 指向 obj。
3. \`obj.fn()\`：this 指向 obj（看**调用点**紧挨着的那个对象）。
4. 默认：严格模式下 \`undefined\`，非严格下 \`globalThis\`。

**最容易丢 this 的场景**：

\`\`\`js
const user = { name: 'A', say() { console.log(this.name) } }
user.say()            // A
const say = user.say
say()                 // undefined —— 隐式绑定丢失
setTimeout(user.say)  // undefined —— 传出去后按默认绑定调用
\`\`\`

解法：\`bind\`、包一层箭头函数、或类字段写成箭头函数属性。

**箭头函数**：不创建自己的 \`this\`、\`arguments\`、\`super\`，也不能 \`new\`。它的 this 在定义时就确定，\`call/bind\` 改不动。所以对象方法里需要动态 this 时用普通函数，回调里想沿用外层 this 时用箭头函数。

**其他细节**：DOM 事件监听器里 this 是 \`currentTarget\`（绑定元素），不是 \`target\`；严格模式与非严格模式默认绑定不同；\`bind\` 后的函数再 \`bind\` 无效。`,
      followups: ['箭头函数为什么不能当构造函数？', 'call、apply、bind 的区别与手写 bind？', 'class 字段箭头函数和普通方法的取舍？'],
      see: ['frontend/js-this', 'frontend/js-function'],
    },
    {
      id: 'fe-js-prototype',
      question: '原型链是怎么串起来的？new 一个对象时发生了什么？',
      level: '进阶',
      brief:
        '每个对象有内部原型指针，属性查找沿这条链向上直到 null；new 会创建以构造函数 prototype 为原型的对象、执行构造函数、按返回值决定最终结果。',
      answer: `**三个概念分清**：
- \`Fn.prototype\`：构造函数上的属性，是给实例当原型的那个对象。
- \`obj.__proto__\`（规范里是 \`[[Prototype]]\`，标准读法 \`Object.getPrototypeOf(obj)\`）：指向自己的原型。
- \`constructor\`：prototype 上指回构造函数的属性，可被改写，不可靠。

**查找规则**：读属性先看自身，没有就沿原型链往上，终点是 \`Object.prototype.__proto__ === null\`。写属性默认在自身创建（除非原型上有 setter）。

**\`new Fn()\` 四步**：
1. 创建空对象，其 \`[[Prototype]]\` 指向 \`Fn.prototype\`。
2. 以该对象为 this 执行 Fn。
3. 若 Fn 返回对象则用返回值，否则用第 1 步的对象。
4. 返回结果。

**继承写法演进**：原型链赋值 → 构造函数借用 → 组合继承 → \`Object.create\` 寄生组合 → \`class extends\`（语法糖，但支持 \`super\` 与内置类型继承）。

\`\`\`js
class A { constructor(x) { this.x = x } }
class B extends A {
  constructor(x, y) { super(x); this.y = y }  // super 之前不能碰 this
}
\`\`\`

**\`instanceof\` 的原理**：沿左操作数的原型链找右操作数的 \`prototype\`，可被 \`Symbol.hasInstance\` 改写。跨 iframe 的原型不是同一个对象，所以跨 realm 判断失效。`,
      followups: [
        'Object.create(null) 有什么用？',
        'class 和函数构造器的实质差异有哪些？',
        'hasOwnProperty 和 in 的区别？为什么要用 Object.hasOwn？',
      ],
      see: ['frontend/js-object', 'frontend/js-function'],
    },
    {
      id: 'fe-js-eventloop',
      question: '讲一下事件循环，宏任务和微任务的区别。这段代码输出什么？',
      level: '深入',
      brief:
        '每轮取一个宏任务执行，执行完清空整个微任务队列，再交给渲染；微任务优先级高于下一个宏任务，所以 Promise 回调总在 setTimeout 之前。',
      answer: `**一轮的顺序**：取一个宏任务 → 执行 → 把微任务队列**全部**清空（包括清空过程中新产生的）→ 必要时执行渲染（rAF、样式计算、绘制）→ 下一轮。

- **宏任务**：script 整体、\`setTimeout\` / \`setInterval\`、I/O、UI 事件回调、\`MessageChannel\`、\`setImmediate\`（Node）。
- **微任务**：\`Promise.then/catch/finally\`、\`await\` 之后的恢复、\`queueMicrotask\`、\`MutationObserver\`；Node 里 \`process.nextTick\` 队列还优先于 Promise 微任务。

\`\`\`js
console.log(1)
setTimeout(() => console.log(2))
Promise.resolve().then(() => console.log(3)).then(() => console.log(4))
async function f() { console.log(5); await null; console.log(6) }
f()
console.log(7)
// 输出:1 5 7 3 6 4 2
\`\`\`

**推演**：同步阶段输出 1、5、7，此时微任务队列是 [then3, 恢复 f]。执行 then3 输出 3 并把 then4 入队；恢复 f 输出 6；再执行 then4 输出 4；微任务清空后才轮到定时器输出 2。

**两个实践结论**：
- 微任务里递归产生微任务会**饿死渲染**，页面卡住；长任务要切片让出主线程（\`setTimeout\` / \`scheduler.yield\` / \`requestIdleCallback\`）。
- \`requestAnimationFrame\` 在渲染前执行，适合写样式；它既不是宏任务也不是微任务。
- Node 11 之后与浏览器对齐：每个宏任务后清微任务，不再按阶段批量清。`,
      followups: [
        'rAF 和 setTimeout 做动画的差别？',
        '为什么微任务死循环会让页面完全无响应？',
        'Node 的事件循环有哪几个阶段？',
      ],
      see: ['frontend/js-eventloop', 'frontend/js-timer', 'frontend/performance-runtime'],
    },
    {
      id: 'fe-js-promise',
      question: 'Promise 的状态和常用静态方法有什么区别？怎么实现并发数限制？',
      level: '深入',
      brief:
        '状态一旦从 pending 变为 fulfilled 或 rejected 就不可再变；all 一错即错、allSettled 永不 reject、race 取最先落定、any 取最先成功。',
      answer: `**三个特性**：状态不可逆；\`then\` 返回新 Promise 所以能链式；回调总是异步执行（微任务）。

| 方法 | 何时落定 | 失败行为 |
| --- | --- | --- |
| \`all\` | 全部成功 | 任一失败立即 reject（其余额外失败需自行兜住） |
| \`allSettled\` | 全部落定 | 永不 reject，返回状态数组 |
| \`race\` | 最先落定 | 最先落定的是失败就 reject |
| \`any\` | 最先成功 | 全部失败才 reject（\`AggregateError\`） |

**并发限制**（常考手写题）：起 limit 个 worker 共享一个游标，谁空谁取下一个。

\`\`\`js
async function pool(tasks, limit = 4) {
  const results = []
  let cursor = 0
  async function worker() {
    while (cursor < tasks.length) {
      const index = cursor++
      results[index] = await tasks[index]()
    }
  }
  const size = Math.min(limit, tasks.length)
  await Promise.all(Array.from({ length: size }, worker))
  return results
}
\`\`\`

要点：\`tasks\` 是**函数数组**而非已启动的 Promise 数组，否则并发早就跑满了；结果按下标回填保证顺序；生产代码还要给每个任务包 try/catch 或改用 \`allSettled\` 语义，避免一个失败让其余 worker 变成无人接管的 rejection。

**超时与取消**：\`Promise.race([task, timeout])\` 只是不再等，任务仍在跑；真要中断请求用 \`AbortController\`。`,
      followups: [
        '手写 Promise.all？',
        'Promise 链里 return 一个 Promise 会怎样？',
        '怎么给请求加超时并真正取消？',
      ],
      see: ['frontend/js-promise', 'frontend/js-cancel', 'frontend/data-race'],
    },
    {
      id: 'fe-js-async',
      question: 'async/await 和 Promise 是什么关系？串行与并行怎么写，错误怎么兜？',
      level: '进阶',
      brief:
        'async/await 是 Promise 的语法糖，await 会挂起函数并把后续代码作为微任务恢复；独立请求要并发发起，错误用 try/catch 或返回元组统一处理。',
      answer: `**关系**：\`async\` 函数一定返回 Promise；\`await\` 等待一个值落定，把函数剩余部分挂起，不阻塞主线程。

**串行 vs 并行**（高频性能题）：

\`\`\`js
// 串行:总耗时 = 各请求之和,只有后一个依赖前一个时才这么写
const a = await fetchA()
const b = await fetchB()

// 并行:总耗时 = 最慢的那个
const [a2, b2] = await Promise.all([fetchA(), fetchB()])

// 循环里最容易写错:for await 是串行
const list = await Promise.all(ids.map((id) => fetchOne(id)))
\`\`\`

**错误处理的三种口径**：
1. \`try/catch\` 包住 await，适合就地降级。
2. \`.catch()\` 挂在调用处，适合"失败给默认值"：\`const user = await load().catch(() => null)\`。
3. 统一封装成 \`[err, data]\` 元组，适合调用点很多的场景。

**必须记住的坑**：
- \`forEach\` 里的 async 回调不会被等待，改用 \`for...of\` 或 \`map\` + \`Promise.all\`。
- 忘记 await 会产生未处理的 rejection，且后续代码提前执行。
- \`try\` 里 \`return await p\` 与 \`return p\` 不同：前者能被同一个 catch 捕获。
- 并发请求要处理竞态：后发先至时用请求序号或 \`AbortController\` 丢弃过期结果。`,
      followups: [
        'await 一个非 Promise 值会怎样？',
        '顶层 await 有什么限制？',
        '怎么避免搜索联想的请求竞态？',
      ],
      see: ['frontend/js-async-await', 'frontend/js-error', 'frontend/data-race'],
    },
    {
      id: 'fe-js-copy',
      question: '深拷贝和浅拷贝的区别？各自怎么实现，有什么限制？',
      level: '基础',
      brief:
        '浅拷贝只复制第一层，嵌套对象仍共享引用；深拷贝递归复制。现代浏览器直接用 structuredClone，JSON 序列化法会丢函数、undefined 并把 Date 变成字符串。',
      answer: `**浅拷贝**：\`{ ...obj }\`、\`Object.assign({}, obj)\`、\`arr.slice()\`、\`[...arr]\`。只复制一层。

**深拷贝**：

| 方案 | 支持 | 限制 |
| --- | --- | --- |
| \`structuredClone(obj)\` | 循环引用、Date、RegExp、Map、Set、ArrayBuffer、TypedArray | 不支持函数、DOM 节点、Symbol、原型链与属性描述符 |
| \`JSON.parse(JSON.stringify(obj))\` | 纯数据 | 丢 \`undefined\` / 函数 / Symbol；Date 变字符串；\`NaN\` / \`Infinity\` 变 null；循环引用抛错；BigInt 抛错 |
| 手写递归 | 可控 | 要处理循环引用（WeakMap 记录）、特殊内置类型、原型 |
| \`lodash.cloneDeep\` | 覆盖广 | 引入依赖体积 |

**框架里的实际用法**：React 状态更新与 Vue 的不可变数据流通常**不需要深拷贝**，沿路径做浅拷贝即可（\`{ ...state, list: [...state.list, item] }\`），代价小且能保住引用相等性判断。整棵树深拷贝会让所有 \`memo\` / \`computed\` 失效。

**冻结与不可变**：\`Object.freeze\` 是浅冻结；需要深不可变时递归冻结或用 Immer 这类库。`,
      followups: ['手写深拷贝怎么处理循环引用？', '为什么 React 里不能直接改 state 对象？', 'structuredClone 能拷贝 Map 吗？'],
      see: ['frontend/js-object', 'frontend/js-array'],
    },
    {
      id: 'fe-js-es6',
      question: 'ES6 及之后你最常用哪些特性？分别解决了什么问题？',
      level: '基础',
      brief:
        '块级作用域与解构降低出错面，可选链与空值合并简化取值，Map/Set 补齐数据结构，Promise/async 统一异步，Proxy/Reflect 支撑响应式，模块化支撑工程化。',
      answer: `按解决的问题分组说，比背清单更有说服力：

**写得更安全**
- \`let\` / \`const\` + 块级作用域：消除变量提升与循环共享绑定的坑。
- 解构 + 默认值 + 剩余参数：替代 \`arguments\` 与层层 \`&&\` 取值。
- 可选链 \`a?.b?.c\` 与空值合并 \`x ?? y\`：\`??\` 只在 null / undefined 时兜底，\`||\` 会把 \`0\`、\`''\`、\`false\` 也当缺失，这是常见 bug。

**表达能力**
- 模板字符串、展开语法、\`class\` 与私有字段 \`#x\`。
- \`Symbol\` 做唯一键；迭代器协议与生成器让自定义对象可 \`for...of\`。
- \`Proxy\` / \`Reflect\`：拦截读写，Vue 3 响应式的基础。

**数据结构与异步**
- \`Map\` / \`Set\` / \`WeakMap\` / \`WeakSet\`：键可为任意类型、弱引用不阻止回收。
- \`Promise\` / \`async-await\` / 顶层 await。

**近年高频新增**
- 数组：\`at\`、\`findLast\`、\`flat\`、\`includes\`，以及不改原数组的 \`toSorted\` / \`toSpliced\` / \`with\`。
- 对象：\`Object.entries\` / \`fromEntries\` / \`hasOwn\`。
- \`Object.groupBy\`、\`Array.prototype.group\` 类分组能力、\`structuredClone\`、\`AbortController\`。

**回答技巧**：挑两三个说清"以前怎么写、现在怎么写、避免了什么 bug"，比罗列语法更能体现工程经验。`,
      followups: ['?? 和 || 的区别举个例子？', 'Proxy 相比 defineProperty 的优势？', 'WeakMap 的使用场景？'],
      see: ['frontend/js-object', 'frontend/js-array', 'frontend/js-iterator', 'frontend/vue-reactivity'],
    },
    {
      id: 'fe-js-module',
      question: 'ESM 和 CommonJS 有什么区别？为什么 Tree Shaking 依赖 ESM？',
      level: '进阶',
      brief:
        'ESM 是静态结构、编译期确定依赖、导出活绑定、可异步加载；CommonJS 是运行时同步加载、导出值拷贝。静态结构让打包器能在不执行代码的前提下判定哪些导出没被用到。',
      answer: `| | ESM | CommonJS |
| --- | --- | --- |
| 语法 | \`import\` / \`export\` | \`require\` / \`module.exports\` |
| 解析时机 | 编译期静态分析 | 运行时执行到才加载 |
| 导出内容 | 活绑定（源变量变了，引用方跟着变） | 值拷贝（原始值之后不再联动） |
| 加载 | 可异步、支持顶层 await | 同步 |
| 顶层 this | \`undefined\` | \`module.exports\` |
| 路径 | 需要完整相对路径或包名 | 可省略扩展名、支持目录 |

**Tree Shaking 的前提**：\`import { a } from 'm'\` 的依赖图在编译期就确定，打包器能标记未使用的导出并删除。\`require\` 可以写在条件分支里、路径可以是变量，静态分析无法确定，只能整包保留。

配合条件：用 ESM 产物（\`package.json\` 的 \`module\` / \`exports\`）、\`sideEffects: false\` 声明无副作用、避免 \`import * as\` 后动态取属性、生产模式开启压缩。

**循环依赖的表现差异**：CommonJS 拿到的是尚未执行完的部分 exports；ESM 因为活绑定与提前实例化，函数声明通常可用，但 \`const\` 在 TDZ 中访问会抛错。

**互操作**：Node 里 \`.mjs\` / \`"type": "module"\` 走 ESM，ESM 中没有 \`__dirname\`，用 \`import.meta.url\` 换算；ESM 可以 import CJS 的默认导出，反向要用动态 \`import()\`。`,
      followups: [
        'sideEffects 字段怎么写才安全？',
        '为什么 import * as 会破坏 Tree Shaking？',
        'package.json 的 exports 字段解决什么问题？',
      ],
      see: ['frontend/module-history', 'frontend/module-bundler', 'frontend/module-package'],
    },
  ],
}