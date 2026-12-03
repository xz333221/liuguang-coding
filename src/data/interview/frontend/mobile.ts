import type { InterviewGroup } from '../types'

/** 移动端 H5 与适配:JD 第 6 条 */
export const mobileGroup: InterviewGroup = {
  id: 'fe-mobile',
  name: '移动端 H5 与适配',
  intro: 'JD 明确要求 PC 与 H5 适配经验。这一组的题目几乎都在真机上踩过才有答案。',
  jd: [6],
  questions: [
    {
      id: 'fe-mobile-adapt',
      question: '移动端适配有哪几种方案？你在项目里怎么选？',
      level: '进阶',
      brief:
        '主流三条：流式布局加断点、rem 等比缩放、vw 直接换算。内容型页面用流式加断点，视觉稿等比还原的活动页用 vw 或 rem。',
      answer: `**方案对比**：

| 方案 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| 流式 + 断点 | Flex / Grid + 媒体查询 + \`clamp()\` | 内容可读性最好，PC / H5 一套代码 | 需要设计配合给出断点规则 |
| rem 缩放 | 按视口宽度设 \`html\` 字号，尺寸写 rem | 等比还原设计稿 | 字号也跟着放大，大屏上字过大；依赖 JS 或 \`vw\` 设根字号 |
| vw 换算 | 设计稿 750px 时 \`1vw = 7.5px\`，构建期自动转换 | 纯 CSS、无需 JS | 超宽屏需要 \`max-width\` 兜住 |
| 容器查询 | \`@container\` 按组件容器宽度切换 | 组件复用性最好 | 新特性，需确认目标浏览器 |

**工程做法**：用 \`postcss-px-to-viewport\` 之类插件在构建期把设计稿 px 转 vw，源码仍按设计稿写，可读性不受影响。

\`\`\`css
html { font-size: clamp(14px, 4vw, 18px); } /* rem 方案:给根字号上下限 */
.page { max-width: 640px; margin-inline: auto; } /* 平板与桌面上别拉满 */
\`\`\`

**必须一起处理的细节**：
- \`<meta name="viewport" content="width=device-width, initial-scale=1">\`。
- 高度用 \`100dvh\` 而非 \`100vh\`，规避地址栏收起造成的溢出。
- 图片按 DPR 提供 2x / 3x 或用 \`srcset\`，避免高清屏发虚。
- 字号设下限，不要纯等比缩放，否则小屏上小到看不清。
- 触控目标不小于 44×44 CSS 像素。`,
      followups: [
        '为什么不建议纯 rem 等比缩放字号？',
        '100vh 在 iOS 上为什么不准？',
        'PC 与 H5 共用一套代码怎么组织断点？',
      ],
      see: ['frontend/css-responsive', 'frontend/css-unit-color', 'frontend/cross-desktop'],
    },
    {
      id: 'fe-mobile-1px',
      question: '移动端 1px 边框为什么会变粗？有哪些解法？',
      level: '进阶',
      brief:
        '设计稿的 1px 指物理像素，而 CSS 的 1px 在 DPR 2 / 3 的屏幕上会占 2 / 3 个物理像素；用伪元素加 transform 缩放是最通用的解法。',
      answer: `**成因**：DPR（设备像素比）= 物理像素 / CSS 像素。DPR 为 3 时，\`border: 1px\` 实际画了 3 个物理像素，看起来就"粗"。

**方案一：伪元素 + transform（推荐）**

\`\`\`css
.hairline { position: relative; }
.hairline::after {
  content: '';
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 1px;
  background: var(--line);
  transform: scaleY(0.5);
  transform-origin: 0 100%;
}
@media (min-resolution: 3dppx) {
  .hairline::after { transform: scaleY(0.3333); }
}
\`\`\`

四边边框则用宽高 200% / 300% 的伪元素加 \`scale(0.5)\` / \`scale(0.333)\`，配 \`border-radius\` 时要同比放大圆角。

**方案二：\`border: 0.5px\`** —— iOS 8+ 支持，部分安卓会舍入成 0 导致边框消失，需要特性检测兜底。

**方案三：\`box-shadow: inset 0 -1px 0 0 color\`** —— 简单，但阴影同样按 CSS 像素绘制，严格意义上没解决物理像素问题。

**方案四：整体缩放 viewport** —— \`initial-scale = 1 / dpr\` 并把 layout viewport 放大，全站 1px 就是 1 物理像素。代价是所有尺寸都要按放大后的稿子写，改造成本高，现在很少用。

**回答要点**：先讲清 DPR 与 CSS 像素的关系，再给方案与各自代价，比直接背"用 transform"更完整。`,
      followups: ['DPR 怎么获取？', '四边 1px 圆角怎么处理？', '为什么安卓上 0.5px 会消失？'],
      see: ['frontend/css-decorate', 'frontend/css-responsive'],
    },
    {
      id: 'fe-mobile-safe-area',
      question: '刘海屏和底部小黑条怎么适配？iOS 上还有哪些常见兼容问题？',
      level: '进阶',
      brief:
        'viewport-fit=cover 打开全面屏区域，再用 env(safe-area-inset-*) 给固定元素留白；iOS 还要处理输入框聚焦放大、fixed 与软键盘、日期解析等差异。',
      answer: `\`\`\`html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
\`\`\`

\`\`\`css
.tabbar {
  position: fixed; bottom: 0; left: 0; right: 0;
  padding-bottom: env(safe-area-inset-bottom);
}
.header { padding-top: env(safe-area-inset-top); }
/* 需要与自身内边距叠加时用 max() */
.sheet { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
\`\`\`

不写 \`viewport-fit=cover\` 时页面默认避开安全区，\`env()\` 取值为 0。

**iOS 高频兼容清单**：
- **输入框聚焦页面放大**：字号小于 16px 时 Safari 自动缩放。把输入框字号做到 16px 以上，不要禁用用户缩放。
- **软键盘与 fixed**：键盘弹出时 iOS 不缩小布局视口，底部 fixed 元素可能被顶飞。监听 \`visualViewport\` 的 \`resize\` 调整，或键盘弹出时改用文档流布局。
- **\`100vh\` 偏大**：用 \`100dvh\` / \`svh\`。
- **日期解析**：\`new Date('2026-01-01 10:00')\` 在 Safari 返回 Invalid Date，改用 \`2026-01-01T10:00\` 或时间戳。
- **滚动惯性**：老版本需要 \`-webkit-overflow-scrolling: touch\`；现代版本默认已有。
- **点击高亮与选中**：\`-webkit-tap-highlight-color: transparent\`、按需 \`user-select: none\`。
- **橡皮筋回弹**：\`overscroll-behavior: contain\` 阻止滚动链传导。`,
      followups: [
        'env() 和 constant() 的关系？',
        'visualViewport 能拿到什么信息？',
        '为什么不建议 user-scalable=no？',
      ],
      see: ['frontend/html-meta', 'frontend/css-responsive', 'frontend/cross-native'],
    },
    {
      id: 'fe-mobile-click',
      question: '移动端点击 300ms 延迟是怎么来的？点击穿透又是什么？',
      level: '进阶',
      brief:
        '延迟来自浏览器等待判断双击缩放；设置了 width=device-width 或 touch-action: manipulation 后现代浏览器已取消。穿透是遮罩关闭后合成的 click 落到了下层元素上。',
      answer: `**300ms 延迟**：早期移动浏览器要等一会儿才能判断用户是不是要双击放大页面，所以 \`click\` 延后约 300ms 派发。

现在的处理：
- 写了 \`<meta name="viewport" content="width=device-width">\`，Chrome 32+ / iOS 9.3+ 已自动取消延迟。
- 局部元素设 \`touch-action: manipulation\` 关闭双击缩放，同样消除延迟。
- \`FastClick\` 这类库属于历史方案，现代项目不需要，引入反而带来副作用。

**点击穿透**：手指在遮罩上 \`touchend\` 时立刻关闭遮罩，约 300ms 后浏览器按触点坐标合成 \`click\`，此时遮罩已消失，click 落到下层同位置的按钮上，表现为"关弹窗顺手触发了背后的按钮"。

**解法**（按推荐度）：
1. 统一只用 \`click\` 事件，不混用 touch 与 click。
2. 在 \`touchend\` 处理里 \`preventDefault()\`，阻止合成 click（需要 \`passive: false\`）。
3. 延迟一帧或 300ms 再移除遮罩，或先 \`pointer-events: none\` 再移除。

**顺带说清事件顺序**：\`touchstart → touchmove → touchend →（可能）mousedown → mouseup → click\`。在 \`touchstart\` 里 \`preventDefault\` 会连后续鼠标事件一起取消。`,
      followups: [
        'passive: true 时 preventDefault 会怎样？',
        '为什么 touchstart 里 preventDefault 影响更大？',
        'pointer 事件相比 touch 事件有什么优势？',
      ],
      see: ['frontend/dom-event', 'frontend/cross-desktop'],
    },
    {
      id: 'fe-mobile-scroll',
      question: '弹窗打开后背景还能滚动（滚动穿透）怎么解决？软键盘顶起页面怎么处理？',
      level: '深入',
      brief:
        '滚动穿透用 body 固定加滚动位置还原，或给弹窗设 overscroll-behavior: contain；软键盘用 visualViewport 监听尺寸变化，聚焦后把输入框滚进可视区。',
      answer: `**滚动穿透**，两种口径：

1. **body 固定法（最稳，兼容 iOS）**：打开时记录 \`scrollY\`，给 body 设 \`position: fixed; top: -scrollY; width: 100%\`；关闭时还原样式并 \`scrollTo(0, scrollY)\`。注意要保留滚动条宽度以免布局跳动。
2. **阻止滚动链**：弹窗内容区设 \`overscroll-behavior: contain\`，遮罩上 \`touchmove\` 时 \`preventDefault()\`（监听要 \`{ passive: false }\`）。现代浏览器优先用 \`overscroll-behavior\`，代码量小。

只写 \`body { overflow: hidden }\` 在 iOS Safari 上通常无效，这是这道题的关键区分点。

**软键盘问题**：
- Android 键盘弹出会缩小视口，触发 resize；iOS 不缩小布局视口，只改变视觉视口，\`fixed\` 元素容易错位。
- 统一用 \`window.visualViewport\` 的 \`resize\` / \`scroll\` 事件拿到真实可视高度，据此调整底部按钮或容器高度。
- 聚焦后调用 \`el.scrollIntoView({ block: 'center' })\`，或在 \`focus\` 后延迟一帧再滚，等键盘动画结束。
- 输入框不要放在 \`position: fixed\` 的底部条里；必要时键盘弹出期间把它切成静态布局。
- 收起键盘后页面可能残留偏移，\`blur\` 时 \`scrollTo(0, 0)\` 兜一下。

**验收**：这些问题必须在真机上验，模拟器与桌面 DevTools 的设备模拟都不复现键盘行为。`,
      followups: [
        '为什么 iOS 上 overflow: hidden 不管用？',
        'visualViewport 与 window.innerHeight 的差别？',
        '怎么保证弹窗关闭后回到原滚动位置？',
      ],
      see: ['frontend/dom-event', 'frontend/css-position', 'frontend/cross-native'],
    },
    {
      id: 'fe-mobile-debug',
      question: '移动端页面怎么调试？线上性能问题怎么定位到具体机型？',
      level: '进阶',
      brief:
        '安卓用 chrome://inspect 远程调试，iOS 用 Mac 上的 Safari Web 检查器；无设备时页面内注入 vConsole / eruda，抓包走代理。线上按机型与网络分组看 RUM 分位数据。',
      answer: `**真机调试**：
- Android：USB 连接 + 开启 USB 调试，桌面 Chrome 打开 \`chrome://inspect\`，可直接看 Elements / Console / Network / Performance。WebView 需要 App 侧开启调试开关。
- iOS：iPhone 设置里开启 Web 检查器，连 Mac 后用 Safari 的「开发」菜单调试。
- 微信 / 企业微信 WebView：用各自的开发者工具或注入调试面板。

**没有数据线时**：页面内引入 \`vConsole\` / \`eruda\`（只在测试环境或带 query 开关时启用），能看日志、请求、Storage 与元素。

**抓包与改包**：Charles / whistle / Proxyman 设代理并信任证书，可看 HTTPS、改响应、模拟弱网与延迟，用来复现接口异常与超时分支。

**线上性能定位**：
1. RUM 上报时带上机型、系统版本、DPR、网络类型（\`navigator.connection.effectiveType\`）、页面与版本。
2. 按这些维度分组看 LCP / INP / CLS 的 p75，找出是哪一类设备差。
3. 用 Performance 面板的 CPU 降速（4x / 6x）在桌面复现低端机的主线程压力。
4. 结合 Long Task 与堆快照定位到具体代码，再在真机上验证修复。

**部署侧**：静态资源上 CDN 并开启 Brotli，HTML 走协商缓存，带 hash 的资源长缓存；灰度发布后对比同一指标的分位数据再全量。`,
      followups: [
        '怎么在 CI 里拦住性能退化？',
        '弱网下怎么保证页面可用？',
        'WebView 与浏览器行为差异有哪些？',
      ],
      see: ['frontend/practice-debug', 'frontend/practice-deploy', 'frontend/performance-measure'],
    },
  ],
}