---
title: 调用栈、任务队列与事件循环
summary: 'JavaScript 只有一个调用栈，同步代码跑完才从队列里取下一个任务。任务分宏任务与微任务，每个宏任务结束后微任务队列必须清空，之后才可能出现渲染机会。Promise 回调与 setTimeout 的执行差别就来自这里。'
category: frontend
node: frontend-js-eventloop
order: 36
level: 深入
tags: [JavaScript, 事件循环, 微任务, 调用栈]
quiz: [eng-1]
updated: 2026-12-09
mindmap: js-eventloop.mindmap.json
terms: [runtime]
sources:
  - title: MDN · 事件循环
    url: https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Event_loop
    note: 运行至完成、任务队列与微任务队列的基本模型。
  - title: HTML 规范 · Event loops
    url: https://html.spec.whatwg.org/multipage/webappapis.html#event-loops
    note: 任务队列、微任务检查点与渲染机会的规范定义。
  - title: javascript.info · 事件循环:微任务和宏任务
    url: https://zh.javascript.info/event-loop
    note: 执行顺序的例子与微任务饥饿的说明。
  - title: Chromium · message_pump_default.cc
    url: https://chromium.googlesource.com/chromium/src/+/main/base/message_loop/message_pump_default.cc
    note: MessagePumpDefault::Run 的 for (;;) 消息泵循环。
  - title: Chromium · message_pump_win.cc
    url: https://chromium.googlesource.com/chromium/src/+/main/base/message_loop/message_pump_win.cc
    note: Windows UI 线程 MessagePumpForUI::DoRunLoop 的循环实现。
---

第 6 章最后一篇《错误处理与调试》里，`try/catch` 能捕获同步调用栈上的异常：函数抛出，`catch` 就在栈上。把同一段代码放进 `setTimeout` 回调，`catch` 就无法捕获。抛出时栈已经换了一层，外层那个 `try` 早已执行完毕。要理解这件事，需要先明确回调在什么时候执行。

## 调用栈：一次只跑一个函数

主线程只有一条调用栈（call stack）。函数被调用时压入一帧，返回时弹出。栈空，意味着当下没有同步代码在跑，这是事件循环取下一个任务的先决条件。三层函数嵌套里抛出异常，`a`、`b`、`c` 都还在栈上，外层的 `try` 也在，所以 `catch` 接得住。

换成异步版本就不一样了：

```js
try {
  setTimeout(() => {
    throw new Error('boom');
  }, 0);
} catch (err) {
  console.log('永远不打印');
}
console.log('try 块结束');
```

回调执行时，`try` 块结束很久了，栈上只剩回调自己。这类错误交给全局处理：浏览器触发 `window` 的 `error` 事件，Node 走 `uncaughtException`。

## 任务与微任务

排队等待执行的东西分成两类。区别不在优先级高低，而在「什么时候被检查」。

| 队列 | 里面的东西 | 谁来产生 |
| --- | --- | --- |
| 宏任务（task） | script 整体、`setTimeout`、`setInterval`、I/O 完成、UI 事件、`MessageChannel`、导航 | 浏览器与宿主环境 |
| 微任务（microtask） | `Promise.then/catch/finally`、`queueMicrotask`、`MutationObserver`、`await` 之后的代码 | 语言与 DOM 观察器 |

一个容易记错的点：微任务是每个宏任务跑完后，整条微任务队列被清空一次，期间新产生的微任务也一起跑掉。

```js run
console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
queueMicrotask(() => console.log('4'));
console.log('5');

// 1 5 3 4 2
```

点「运行」就能看到这段代码的真实输出顺序，和注释里的 `1 5 3 4 2` 一致。

`1`、`5` 属于当前这段同步代码，本身就是一个宏任务。`2` 排到定时器队列尾部，`3`、`4` 进微任务队列。同步代码结束后先清微任务，再取下一个宏任务。

## 一次循环的完整顺序

```text
┌─ 取一个宏任务，执行到栈空
│      ↓
├─ 清空微任务队列（过程中新排入的微任务也一并执行）
│      ↓
├─ 浏览器判断这一轮要不要渲染
│     要 → requestAnimationFrame 回调 → 样式计算 → 布局 → 绘制 → 合成
│      ↓
└─ 回到开头，取下一个宏任务
```

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 350" role="img" aria-label="事件循环的结构：调用栈执行一个宏任务，清空微任务队列，需要时进入渲染管线，再取下一个宏任务">
    <defs>
      <marker id="loopArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="338" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="36" y="40" font-size="12.5" fill="var(--muted)">一次事件循环：宏任务 → 清微任务 → 渲染 → 下一个宏任务</text>
    <text x="36" y="72" font-size="12" fill="var(--ink)">调用栈（一次只跑一个）</text>
    <rect x="36" y="82" width="176" height="158" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="50" y="96" width="148" height="34" rx="5" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" />
    <text x="124" y="118" font-size="11.5" fill="var(--ink)" text-anchor="middle">当前函数</text>
    <rect x="50" y="138" width="148" height="34" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.5" />
    <text x="124" y="160" font-size="11.5" fill="var(--muted)" text-anchor="middle">上层调用</text>
    <rect x="50" y="180" width="148" height="34" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.5" />
    <text x="124" y="202" font-size="11.5" fill="var(--muted)" text-anchor="middle">更早的调用</text>
    <text x="248" y="72" font-size="12" fill="var(--ink)">微任务队列</text>
    <rect x="248" y="82" width="212" height="72" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="260" y="100" width="58" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="326" y="100" width="58" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="392" y="100" width="58" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="354" y="142" font-size="11" fill="var(--muted)" text-anchor="middle">每轮必须清空（含新排入的）</text>
    <text x="500" y="72" font-size="12" fill="var(--ink)">宏任务队列</text>
    <rect x="500" y="82" width="224" height="72" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="512" y="100" width="62" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="582" y="100" width="62" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="652" y="100" width="62" height="36" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="612" y="142" font-size="11" fill="var(--muted)" text-anchor="middle">timer / click / message</text>
    <path d="M124 240 L124 270 L612 270 L612 176" stroke="var(--accent)" stroke-width="1.6" fill="none" marker-end="url(#loopArrow)" />
    <text x="368" y="288" font-size="11.5" fill="var(--muted)" text-anchor="middle">栈空后取下一个宏任务，循环往复</text>
    <text x="248" y="322" font-size="11.5" fill="var(--muted)">需要渲染时，浏览器在这一轮插入样式计算、布局、绘制与合成（60Hz 约 16.7ms 一帧）。</text>
  </svg>
  <figcaption>事件循环的单位是宏任务：每个宏任务跑完先清空微任务，再决定要不要渲染；微任务无限排入会让渲染机会持续推迟。</figcaption>
</figure>

示意图看的是结构，执行顺序要一步一步走才清楚。点「单步」或「播放」，盯住三条队列里谁先被取走：

```sim event-loop
{ "example": "classic", "extraMicros": 0 }
```

把「追加链式微任务」调大，会看到新排入的微任务也在同一轮里被清空，宏任务只能继续等。

宏任务遵循「运行至完成」（run-to-completion）：一旦开始就不会被别的任务打断，只能被自己内部的同步代码拖住。

微任务里再排微任务，仍在同一轮清空：

```js
Promise.resolve()
  .then(() => {
    console.log('A');
    Promise.resolve().then(() => console.log('B'));
  })
  .then(() => console.log('C'));

// A B C
```

`A` 执行时排入 `B`；`C` 要等第一个 `then` 的回调返回之后才入队，所以 `B` 在前。

渲染不是每个宏任务后都发生。屏幕刷新率 60Hz 时约每 16.7ms 一帧，浏览器按帧决定是否渲染。一帧里可能已经跑完好几个宏任务，样式只计算一次。

## Chromium 的消息泵

浏览器的事件循环在实现上落在一个消息泵（message pump）里。以 Chromium 的 `base/message_loop/message_pump_default.cc` 为例，`MessagePumpDefault::Run` 是一个 `for (;;)` 循环：

```cpp
void MessagePumpDefault::Run(Delegate* delegate) {
  for (;;) {
    Delegate::NextWorkInfo next_work_info = delegate->DoWork();
    bool has_more_immediate_work = next_work_info.is_immediate();
    if (!keep_running_) break;
    if (has_more_immediate_work) continue;
    delegate->DoIdleWork();
    if (!keep_running_) break;
    // 省略平台相关的等待逻辑
  }
}
```

Windows UI 线程使用 `MessagePumpForUI::DoRunLoop`（`base/message_loop/message_pump_win.cc`），同样在 `for (;;)` 中反复处理 Windows 消息与任务。这个循环负责取任务；JavaScript 的调用栈与微任务检查点由 V8 与 Blink 在任务边界执行。一个任务或微任务清空过程迟迟不返回，消息泵就无法进入下一轮，页面随之失去响应。

## 微任务饥饿：渲染机会被持续推迟

```js
function spin() {
  Promise.resolve().then(spin);
}
spin();
```

这段代码会让页面完全失去响应。每轮清空微任务时都会产生新的微任务，队列始终无法清空，微任务检查点无法结束，浏览器得不到渲染机会，点击与输入也无法处理。控制台没有报错，页面只是没有响应。

同类问题还有两种来源：同步的 `while (true)`，以及几十万条数据的同步排序。前者是微任务饥饿（microtask starvation），后者是单个宏任务过长。Performance 面板里，超过 50ms 的任务会被标红，先看主线程那条轨道上最长的一段。

## 定时器为什么不准

`setTimeout(fn, 100)` 的语义是「至少 100ms 后把 `fn` 放进队列」，不是「100ms 后执行」。前面排着任务就得等。

```js
const start = Date.now();
setTimeout(() => {
  console.log('实际等待：', Date.now() - start, 'ms');
}, 50);

// 主线程被占住 200ms
while (Date.now() - start < 200) {}
```

输出大约 200ms。回调早就够时间了，只是主线程没有空。

延迟还有下限：传 0 时浏览器实际按 1ms 左右处理；嵌套层级超过 5 层后，规范要求最小 4ms。这两条是为省电和避免定时器风暴定的，第 7 章讲定时器那篇会展开。

## Node 里的队列不完全一样

Node 用 libuv 实现循环，分 timers、pending callbacks、poll、check、close 几个阶段，每个阶段有自己的回调队列。两处差异值得记住：

- `process.nextTick` 队列优先于 Promise 微任务，每处理完一个回调就先清空它；
- `setImmediate` 在 check 阶段执行，主模块里它和 `setTimeout(fn, 0)` 的先后顺序不确定。

```js
process.nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('promise'));

// nextTick
// promise
```

这段顺序是稳定的。涉及 `setTimeout` 与 `setImmediate` 的对比时，不要依赖固定顺序，在 I/O 回调里比较才有确定结论。

## 小结

- 单线程只有一条调用栈，栈空才取下一个任务，宏任务执行期间不会被打断；
- 任务分宏任务与微任务，`setTimeout`、I/O、UI 事件是宏任务，Promise 回调与 `queueMicrotask` 是微任务；
- 每个宏任务结束后清空整条微任务队列，清空完才可能出现渲染机会；
- 微任务不断产生新微任务时队列无法清空，页面失去响应且不报错，可用 Performance 面板定位长任务；
- `setTimeout` 只保证「至少等待」，主线程忙就顺延，浏览器还有 1ms 与嵌套 4ms 的下限。
