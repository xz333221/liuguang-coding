import type { InterviewGroup } from '../types'

/** HTML 与语义化:JD 第 2、7 条 */
export const htmlGroup: InterviewGroup = {
  id: 'fe-html',
  name: 'HTML 与语义化',
  intro: '标签选得对不对，决定了浏览器、搜索引擎和屏幕阅读器能不能读懂这个页面。',
  jd: [2, 7],
  questions: [
    {
      id: 'fe-html-semantics',
      question: '什么是 HTML 语义化？你在项目里怎么落地，能带来什么实际收益？',
      level: '基础',
      brief:
        '用能表达内容含义的标签描述结构，让机器不靠 class 名也能读懂页面；收益是 SEO、可访问性和可维护性三件事一起变好。',
      answer: `**判断标准**：把 CSS 全部去掉，页面结构还能不能读通。读得通就是语义化到位了。

落地时按内容职责选标签：

- 页面骨架用 \`header\` / \`nav\` / \`main\` / \`aside\` / \`footer\`，一个页面只有一个 \`main\`。
- 标题层级 \`h1\`→\`h6\` 按大纲递进，不为了字号大小跳级；字号交给 CSS。
- 独立可分发的内容块用 \`article\`（一条评论、一张商品卡），有主题的分段用 \`section\` 并配标题。
- 按钮用 \`button\`，跳转用 \`a href\`。用 \`div\` 假装按钮，就要自己补 \`role\`、\`tabindex\`、回车与空格键响应，还拿不到原生焦点管理。
- 表格数据用 \`table\` + \`th scope\`，布局用 Flex / Grid。
- 图片写 \`alt\`；纯装饰图写 \`alt=""\` 让读屏跳过。

**收益**：搜索引擎与读屏软件依赖标签和地标（landmark）建立页面大纲，语义化直接影响抓取质量与键盘 / 读屏可用性；对人来说，标签本身就是文档，减少一层"这个 class 是干什么的"的追溯成本。`,
      followups: [
        'section 和 div 的区别是什么？什么时候 section 可以换成 div？',
        '为什么给 div 加 role="button" 仍然不够？',
        '怎么用工具验证语义化和可访问性？',
      ],
      see: ['frontend/html-semantics', 'frontend/a11y-semantics', 'frontend/html-text'],
    },
    {
      id: 'fe-html-doctype',
      question: 'DOCTYPE 有什么作用？标准模式和怪异模式的区别在哪？',
      level: '基础',
      brief:
        'DOCTYPE 声明触发浏览器的标准模式；缺失或写成旧式声明会进入怪异模式，盒模型和行内布局按老 IE 的兼容规则走。',
      answer: `HTML5 只需要一行 \`<!DOCTYPE html>\`，写在文档第一行，前面不能有注释或空行之外的内容。它不是标签，作用是选择解析模式：

| 模式 | 触发条件 | 主要差异 |
| --- | --- | --- |
| 标准模式 | \`<!DOCTYPE html>\` | 盒模型、行盒与表格按规范计算 |
| 怪异模式 | 无 DOCTYPE 或旧式声明 | \`width\` 含 padding 与 border，行内元素撑高行为等按 quirks 规则 |
| 有限怪异模式 | 部分过渡型声明 | 少数表格行为保留旧规则 |

用 \`document.compatMode\` 判断当前模式，返回 \`CSS1Compat\`（标准）或 \`BackCompat\`（怪异）。

实际排查场景：老页面重构后布局整体偏移，先确认 DOCTYPE 有没有在构建 / 模板拼接时被挤掉。`,
      followups: ['怪异模式下盒模型具体怎么算？', '为什么 DOCTYPE 前面多输出一个空行可能出问题？'],
      see: ['frontend/html-document', 'frontend/css-box'],
    },
    {
      id: 'fe-html-script-loading',
      question: 'script、script async、script defer 有什么区别？分别用在哪？',
      level: '进阶',
      brief:
        '普通 script 阻塞 HTML 解析；async 下载不阻塞、下载完立刻执行，顺序不保证；defer 下载不阻塞、解析完按文档顺序执行。',
      answer: `三者的差别只在"什么时候下载、什么时候执行"：

- **普通 \`<script src>\`**：解析到它就停下 HTML 解析，下载并执行完再继续。放在 \`head\` 会明显推迟首屏。
- **\`async\`**：并行下载，下载完立即抢占主线程执行，执行时仍会打断解析。多个 async 脚本的执行顺序取决于谁先下载完。
- **\`defer\`**：并行下载，等到 HTML 解析完成、\`DOMContentLoaded\` 之前，按文档中的先后顺序执行。
- **\`type="module"\`**：默认具备 defer 行为，同样按依赖顺序执行；加 \`async\` 则变成下载完即执行。

**选型**：有依赖关系、要操作 DOM 的业务代码用 \`defer\`（或模块）；独立第三方脚本（埋点、监控）用 \`async\`；内联脚本没有下载阶段，\`async\` / \`defer\` 对它无效。

另外两个属性常被一起问：\`fetchpriority\` 调整资源优先级，\`crossorigin\` 让跨域脚本的错误能拿到完整堆栈而不是 \`Script error.\`。`,
      followups: [
        'DOMContentLoaded 和 load 的触发时机差别？',
        '为什么内联 script 加 defer 不生效？',
        'defer 脚本里能安全操作它后面才出现的 DOM 吗？',
      ],
      see: ['frontend/browser-parse', 'frontend/performance-loading'],
    },
    {
      id: 'fe-html-meta',
      question: '移动端页面的 meta viewport 怎么写？各字段是什么意思？',
      level: '基础',
      brief:
        '标准写法是 width=device-width, initial-scale=1；它把布局视口对齐到设备宽度，避免移动端按 980px 桌面视口缩放渲染。',
      answer: `\`\`\`html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
\`\`\`

- \`width=device-width\`：布局视口宽度等于设备理想视口宽度（CSS 像素）。
- \`initial-scale=1\`：初始缩放比为 1，同时也在部分浏览器里确定布局视口宽度，横竖屏切换时表现更一致。
- \`viewport-fit=cover\`：允许内容延伸到刘海与圆角区域，配合 \`env(safe-area-inset-*)\` 留白。
- \`user-scalable=no\` / \`maximum-scale=1\` 会禁用缩放，损害低视力用户的可用性，iOS 10 之后 Safari 直接忽略；不要为了"防止输入框聚焦放大"而禁缩放，正确做法是把输入框字号做到 16px 以上。

**三个视口要分清**：布局视口（layout viewport，CSS 百分比与媒体查询的参照）、视觉视口（visual viewport，用户当前看到的区域）、理想视口（ideal viewport，设备推荐的 CSS 宽度）。双指缩放改变的是视觉视口。`,
      followups: [
        '为什么 iOS 上输入框聚焦会自动放大页面？',
        'window.innerWidth 和 document.documentElement.clientWidth 有什么区别？',
        '刘海屏的安全区怎么留？',
      ],
      see: ['frontend/html-meta', 'frontend/css-responsive'],
    },
    {
      id: 'fe-html-responsive-image',
      question: '响应式图片怎么做？srcset、sizes、picture 各解决什么问题？',
      level: '进阶',
      brief:
        'srcset 提供多个候选源，sizes 告诉浏览器图片的显示宽度，浏览器据此挑最合适的一张；picture 用于按条件换不同裁切或格式。',
      answer: `\`\`\`html
<img
  src="hero-800.jpg"
  srcset="hero-400.jpg 400w, hero-800.jpg 800w, hero-1600.jpg 1600w"
  sizes="(max-width: 600px) 100vw, 600px"
  width="800" height="450"
  alt="产品外观"
  loading="lazy" decoding="async">
\`\`\`

- \`srcset\` 的 \`w\` 描述符是图片真实像素宽度，浏览器结合 \`sizes\` 算出的显示宽度和设备 DPR 选源。用 \`x\` 描述符则只按 DPR 选，适合固定尺寸图标。
- \`sizes\` 只描述布局宽度，不影响实际渲染尺寸，写错会导致选源偏大或偏小。
- \`picture\` + \`source media\` 用于艺术指导（窄屏换竖版裁切），\`source type\` 用于 AVIF / WebP 降级。
- 写上 \`width\` / \`height\` 或 \`aspect-ratio\`，浏览器才能提前占位，避免图片加载完成后把正文顶下去（CLS）。
- 首屏主图不要 \`loading="lazy"\`，它会推迟 LCP；改用 \`fetchpriority="high"\`。`,
      followups: ['CLS 是怎么算的？', 'AVIF / WebP 怎么做降级？', '懒加载的兼容兜底怎么写？'],
      see: ['frontend/performance-media', 'frontend/performance-metrics'],
    },
    {
      id: 'fe-html-form',
      question: '原生表单能力和校验怎么用？什么时候该自己写校验？',
      level: '进阶',
      brief:
        '优先用 type、required、pattern 等原生约束加正确的 label 关联，拿到键盘类型、自动填充和免费的可访问性；复杂业务规则再补自定义校验。',
      answer: `原生能力先吃干净：

- \`type="email|tel|number|search|date"\` 决定移动端弹哪种键盘，\`inputmode\` 可以在不改类型的前提下单独指定键盘，\`enterkeyhint\` 改回车键文案。
- \`autocomplete\` 写对（\`name\`、\`email\`、\`current-password\`、\`one-time-code\`）才能触发浏览器与系统验证码自动填充。
- \`label for\` 或把 input 包在 label 里，点击文字即可聚焦，读屏也能念出字段名。
- 约束校验：\`required\` / \`pattern\` / \`min\` / \`max\` / \`step\`，配合 \`:user-invalid\` 只在用户交互过后提示；\`setCustomValidity()\` 接自定义规则，\`form.checkValidity()\` 与 \`reportValidity()\` 手动触发。
- 提交拦截监听 \`form\` 的 \`submit\` 事件并 \`preventDefault()\`，这样回车提交也能覆盖到；只监听按钮 \`click\` 会漏。

**边界**：前端校验只负责即时反馈，服务端必须重新校验一遍——前端代码和请求都可以被绕过。跨字段联动、异步查重（用户名是否已存在）这类规则用 JS 写，并处理请求竞态。`,
      followups: [
        '为什么前端校验不能替代服务端校验？',
        '受控组件和非受控组件在表单里怎么选？',
        '异步校验的请求竞态怎么处理？',
      ],
      see: ['frontend/html-table-form', 'frontend/dom-form', 'frontend/framework-form'],
    },
  ],
}

/** CSS 布局与页面架构:JD 第 2、7 条 */
export const cssGroup: InterviewGroup = {
  id: 'fe-css',
  name: 'CSS 布局与页面架构',
  intro: '盒模型、包含块、层叠上下文这三条线，决定了绝大多数"样式为什么不生效"。',
  jd: [2, 7],
  questions: [
    {
      id: 'fe-css-box',
      question: '标准盒模型和 IE 盒模型的区别？box-sizing 项目里怎么统一？',
      level: '基础',
      brief:
        'content-box 的 width 只含内容，border-box 的 width 含内容加 padding 加 border；项目里统一 border-box，宽度更符合直觉。',
      answer: `- \`box-sizing: content-box\`（默认）：\`width\` = 内容宽度，实际占位 = width + padding + border。
- \`box-sizing: border-box\`：\`width\` = 内容 + padding + border，加 padding 不会把元素撑宽。

统一写法：

\`\`\`css
*, *::before, *::after { box-sizing: border-box; }
\`\`\`

两种模型都不包含 \`margin\`，margin 永远算在盒子外面。

**常见追问点**：\`border-box\` 下如果 padding 加 border 超过了设定的 width，内容区会被压到 0，元素实际宽度反而大于 width；给固定宽容器塞大 padding 时要注意。`,
      followups: ['margin 是否算进 offsetWidth？', 'offsetWidth / clientWidth / scrollWidth 分别是什么？'],
      see: ['frontend/css-box'],
    },
    {
      id: 'fe-css-bfc',
      question: 'BFC 是什么？怎么触发，能解决哪些实际问题？',
      level: '进阶',
      brief:
        'BFC 是一块独立的块级布局区域，内部布局不影响外部；常用 overflow: hidden 或 display: flow-root 触发，用来包住浮动、阻止外边距合并、避免被浮动元素覆盖。',
      answer: `**触发条件**（记住常用的几个）：根元素；\`float\` 非 none；\`position: absolute / fixed\`；\`display: inline-block / flow-root / table-cell / flex / grid\`；\`overflow\` 非 visible（且不传播到视口）；\`contain: layout / content / paint\`。

**三个用途**：

1. **清除浮动**：父元素成为 BFC 后，计算高度时会把浮动子元素算进去，解决高度塌陷。推荐 \`display: flow-root\`，语义明确且没有副作用。
2. **阻止外边距合并**：相邻兄弟或父子之间的垂直 margin 会合并，把其中一个包进独立 BFC 即可隔开。
3. **不与浮动重叠**：BFC 区域不会与外部浮动元素交叠，可用于自适应两栏布局。

**副作用提醒**：\`overflow: hidden\` 会裁掉溢出内容（下拉菜单、tooltip 常被切），也会成为滚动容器影响 \`position: sticky\`。所以清浮动优先 \`flow-root\`。

Flex / Grid 容器的子项之间不发生 margin 合并，很多老问题在新布局里自然消失。`,
      followups: [
        '外边距合并的三种场景分别是什么？',
        'clearfix 伪元素方案的原理？',
        '为什么 overflow: hidden 会让 sticky 失效？',
      ],
      see: ['frontend/css-flow', 'frontend/css-modern-layout'],
    },
    {
      id: 'fe-css-center',
      question: '水平垂直居中有哪几种实现？各自适用什么场景？',
      level: '基础',
      brief:
        '容器可控就用 Flex 或 Grid 一行搞定；脱离文档流的浮层用 absolute + transform；单行文字用 line-height。',
      answer: `\`\`\`css
/* 1. Flex:最通用,子元素尺寸未知也行 */
.parent { display: flex; align-items: center; justify-content: center; }

/* 2. Grid:最短写法 */
.parent { display: grid; place-items: center; }

/* 3. 绝对定位 + transform:不需要知道子元素宽高 */
.child { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }

/* 4. 绝对定位 + margin auto:需要子元素有确定宽高 */
.child { position: absolute; inset: 0; margin: auto; width: 200px; height: 100px; }
\`\`\`

**选型**：常规布局用 Flex / Grid；弹窗、气泡这类浮层用方案 3；单行文本垂直居中用 \`line-height\` 等于容器高度。

**坑**：方案 3 的 \`translate(-50%)\` 在宽高为奇数时会产生半像素，文字可能发虚，对清晰度敏感的场景改用方案 4 或 Flex；\`transform\` 还会创建层叠上下文与包含块，影响内部 \`fixed\` 子元素的定位基准。`,
      followups: ['transform 为什么会让内部 fixed 元素定位变化？', '半像素模糊怎么规避？'],
      see: ['frontend/css-flex', 'frontend/css-grid', 'frontend/css-transform'],
    },
    {
      id: 'fe-css-flex-basis',
      question: 'flex: 1 展开是什么？flex-basis 和 width 谁说了算？',
      level: '进阶',
      brief:
        'flex: 1 等于 flex-grow: 1 / flex-shrink: 1 / flex-basis: 0%；主轴上 flex-basis 优先于 width，只有 flex-basis: auto 时才回退去看 width。',
      answer: `常用缩写展开：

| 写法 | grow | shrink | basis | 含义 |
| --- | --- | --- | --- | --- |
| \`flex: initial\` | 0 | 1 | auto | 按内容尺寸，可压缩 |
| \`flex: 1\` | 1 | 1 | 0% | 忽略内容，按比例均分剩余空间 |
| \`flex: auto\` | 1 | 1 | auto | 先按内容占位，再分剩余空间 |
| \`flex: none\` | 0 | 0 | auto | 完全刚性 |

所以 \`flex: 1\` 的多个子项宽度相等，\`flex: auto\` 的宽度会因内容长短而不同——这是"两栏为什么没对齐"的常见原因。

**优先级**：主轴方向上 \`flex-basis\` 覆盖 \`width\`（\`basis: auto\` 时读取 \`width\`）。交叉轴上的尺寸仍由 \`height\` / \`align-*\` 决定。

**必知的坑**：flex 子项的 \`min-width\` 默认是 \`auto\`，意味着不会压缩到小于内容的最小尺寸。长文本或 \`white-space: nowrap\` 的内容会撑破容器，导致 \`text-overflow: ellipsis\` 失效。解法是给子项加 \`min-width: 0\`（纵向滚动容器则是 \`min-height: 0\`）。`,
      followups: [
        'flex-shrink 的收缩量是按什么比例分配的？',
        '为什么 ellipsis 在 flex 子项里不生效？',
        'flex 子项的 min-width: auto 具体指什么尺寸？',
      ],
      see: ['frontend/css-flex'],
    },
    {
      id: 'fe-css-grid-vs-flex',
      question: 'Grid 和 Flex 怎么选？什么时候必须用 Grid？',
      level: '进阶',
      brief:
        'Flex 是一维布局，按内容分配一条轴；Grid 是二维布局，先定义轨道再放内容。需要行列同时对齐时用 Grid。',
      answer: `**判断方法**：布局是由内容撑出来的，还是先有格子再往里填？前者 Flex，后者 Grid。

- 导航条、按钮组、图文左右排布 → Flex，内容长度不定时更自然。
- 卡片墙、表单标签与控件对齐、仪表盘、整页骨架 → Grid，行列能同时约束。

Grid 的几个高价值能力：

\`\`\`css
/* 自动响应式卡片墙,不写媒体查询 */
.cards { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }

/* 整页骨架,配 grid-template-areas 一眼看懂结构 */
.page {
  display: grid;
  grid-template: "head head" auto "side main" 1fr "foot foot" auto / 240px 1fr;
  min-height: 100dvh;
}
\`\`\`

\`auto-fill\` 会保留空轨道，\`auto-fit\` 会把空轨道折叠成 0 让现有项拉满——卡片数量少时两者表现差别明显。

两者可以嵌套：外层 Grid 定骨架，内层 Flex 排内容。`,
      followups: ['auto-fill 和 auto-fit 的区别？', 'fr 单位和百分比的区别？', 'subgrid 解决什么问题？'],
      see: ['frontend/css-grid', 'frontend/css-modern-layout'],
    },
    {
      id: 'fe-css-specificity',
      question: 'CSS 选择器优先级怎么算？!important 和 @layer 呢？',
      level: '进阶',
      brief:
        '按 (行内, id, 类/属性/伪类, 元素/伪元素) 四元组逐位比较，高位相同才看低位；@layer 的层顺序在优先级之前生效，!important 会反转层顺序。',
      answer: `**四元组**：行内样式记作 (1,0,0,0)；每个 id 加 (0,1,0,0)；每个类、属性选择器、伪类加 (0,0,1,0)；每个元素名、伪元素加 (0,0,0,1)。逐位比较，\`#a\` 永远赢过任意多个类。通配符 \`*\`、组合器 \`> + ~\` 不贡献权重。

**特殊函数**：\`:is()\` / \`:not()\` / \`:has()\` 取参数里最高的权重；\`:where()\` 权重恒为 0，适合写"容易被覆盖的默认样式"。

**完整层叠顺序**（从弱到强）：来源与重要性 → \`@layer\` 层顺序 → 选择器优先级 → 文档出现顺序。也就是说，后声明的层里的低权重规则，能赢过先声明层里的高权重规则；未分层的普通样式强于所有分层样式。

\`!important\` 提升重要性等级，并且**反转层顺序**：先声明的层里的 important 反而更强，这让基础层能守住不可被业务覆盖的约束。

**工程建议**：不要靠堆选择器和 \`!important\` 打补丁。用低权重默认层 + 业务层 + 覆盖层分层，或者用组件作用域 / CSS Modules 从根上避免竞争。`,
      followups: [
        ':where() 适合用在什么场景？',
        '@layer 怎么帮第三方样式库做兜底覆盖？',
        '内联样式一定赢吗？什么情况下会输？',
      ],
      see: ['frontend/css-cascade', 'frontend/css-selector', 'frontend/css-layer'],
    },
    {
      id: 'fe-css-stacking',
      question: 'z-index 设了很大却不生效，可能是什么原因？',
      level: '深入',
      brief:
        'z-index 只在同一个层叠上下文内比较；父级创建了层叠上下文并压在下面时，子元素再大的 z-index 也翻不过去。',
      answer: `**排查顺序**：

1. **元素是否可定位**：\`z-index\` 只对 \`position\` 非 static 的元素、以及 flex / grid 子项生效。给普通 static 元素写 z-index 无效。
2. **是否被父级的层叠上下文困住**：层叠上下文之间整体比较，子元素不能跨出去。常见"意外创建者"：
   - \`position: relative / absolute\` 且 \`z-index\` 非 auto
   - \`position: fixed / sticky\`（无条件创建）
   - \`opacity\` 小于 1
   - \`transform\` / \`filter\` / \`backdrop-filter\` / \`perspective\` / \`clip-path\` / \`mask\` 非 none
   - \`will-change\` 声明了上述任一属性
   - \`isolation: isolate\`、\`contain: paint\`、\`mix-blend-mode\` 非 normal
   - flex / grid 子项且 z-index 非 auto
3. **同上下文内的排序规则**：负 z-index → 块级盒 → 浮动 → 行内 → z-index: auto / 0 → 正 z-index；同级同值时后来者在上。

**典型场景**：给动画元素加了 \`transform\` 或 \`opacity\`，它的子级弹窗就被压在其他内容下面。解法是把弹窗提到公共祖先之外（React / Vue 的 teleport / portal），或者去掉不必要的层叠上下文创建者。

**工程约定**：把 z-index 收成一组语义令牌（dropdown / sticky / modal / toast），禁止手写魔法数字。`,
      followups: [
        '为什么 will-change: transform 也会影响层叠？',
        'teleport / portal 除了层叠还解决什么问题？',
        'opacity: 0.99 和 opacity: 1 有什么隐藏差异？',
      ],
      see: ['frontend/css-layer', 'frontend/css-position', 'frontend/css-transform'],
    },
    {
      id: 'fe-css-position',
      question: 'position 各个值怎么定位？absolute 和 fixed 的包含块分别是谁？',
      level: '基础',
      brief:
        'absolute 相对最近的非 static 祖先，fixed 相对视口；但祖先有 transform / filter / contain 时会改写成包含块，fixed 也会跟着它走。',
      answer: `- \`static\`：默认值，按常规流排，\`top/left\` 与 \`z-index\` 无效。
- \`relative\`：仍在常规流中占位，只做视觉偏移，常用来当绝对定位的参照。
- \`absolute\`：脱离常规流，包含块是最近的 \`position\` 非 static 祖先的 padding box；找不到则相对初始包含块。
- \`fixed\`：包含块通常是视口，滚动不动。
- \`sticky\`：常规流内占位，滚到阈值后在**最近的滚动祖先**内粘住。

**包含块被改写的情况**（面试高频）：祖先元素有 \`transform\`、\`perspective\`、\`filter\`、\`backdrop-filter\`、\`will-change\` 声明这些属性、或 \`contain: paint / layout\` 时，它会成为 \`absolute\` 与 \`fixed\` 后代的包含块。于是"给父级加了个动画，全屏遮罩变成只覆盖父级"。

**sticky 失效的三个常见原因**：没写 \`top/bottom\` 阈值；某个祖先设了 \`overflow: hidden / auto / scroll\` 改变了滚动容器；父容器高度不足，没有可粘滞的滚动区间。`,
      followups: [
        'sticky 在 overflow: auto 的容器里为什么失效？',
        'absolute 元素的包含块是 padding box 还是 content box？',
        '怎么用 contain 提升性能，代价是什么？',
      ],
      see: ['frontend/css-position'],
    },
    {
      id: 'fe-css-units',
      question: 'px、em、rem、vw、% 分别相对谁？响应式方案怎么选？',
      level: '进阶',
      brief:
        'px 是 CSS 参考像素；em 相对自身字号（用于 font-size 时相对父级）；rem 相对根字号；vw/vh 相对视口；% 相对包含块的对应尺寸。',
      answer: `**易错点**：

- \`em\` 用在 \`font-size\` 上相对父元素字号，用在其他属性上相对**自身**计算后的字号，嵌套时会逐层放大。
- \`%\` 的参照对象随属性变化：\`width\` 参照包含块宽度，\`height\` 参照包含块高度（父级高度 auto 时百分比高度失效），\`padding\` / \`margin\` 的上下方向也参照**宽度**。
- \`vw\` 含滚动条宽度，桌面端 \`100vw\` 可能比可用宽度大而产生横向滚动；用 \`100%\` 或 \`100dvw\` 更稳。
- 移动端地址栏收起会改变视口高度，\`100vh\` 会溢出；用 \`100dvh\`（动态视口）或 \`svh\` / \`lvh\`。

**响应式选型**：

| 方案 | 做法 | 适用 |
| --- | --- | --- |
| 流式 + 断点 | Flex / Grid + 媒体查询 | 内容与布局都要重排的站点，首选 |
| rem 缩放 | 按视口宽度改根字号 | 视觉稿等比还原的活动页 |
| vw 直算 | 尺寸写成 vw 或 \`clamp()\` | 单页海报式 H5 |
| 容器查询 | \`@container\` 按组件容器宽度切换 | 组件在多处复用、宽度不由视口决定 |

\`clamp(最小值, 理想值, 最大值)\` 做流式字号最省事，且能守住可读性下限；纯 vw 字号在超宽屏会失控。`,
      followups: [
        '为什么 padding-top 的百分比参照宽度？',
        '100vh 在 iOS Safari 上为什么不准？',
        '容器查询和媒体查询的取舍？',
      ],
      see: ['frontend/css-unit-color', 'frontend/css-responsive'],
    },
    {
      id: 'fe-css-architecture',
      question: '大型项目的 CSS 怎么组织，避免样式互相污染和覆盖战？',
      level: '深入',
      brief:
        '分三层：设计令牌层定变量、基础层定重置与默认、组件层各自作用域；再配命名约定和 @layer 固定覆盖顺序。',
      answer: `**分层**：

1. **令牌层**：颜色、间距、圆角、字号、层级全部收成 CSS 自定义属性。深浅主题只换令牌值，组件不动。
2. **基础层**：reset / normalize、排版默认、全局可访问性规则。用 \`:where()\` 写成零权重，方便组件覆盖。
3. **组件层**：每个组件的样式只影响自己。作用域方案任选其一并全站统一——CSS Modules、Vue \`scoped\`、CSS-in-JS、或 BEM 命名约定。

**覆盖顺序显式化**：

\`\`\`css
@layer reset, base, components, utilities;
\`\`\`

层顺序先于选择器权重，第三方库塞进靠前的层，业务样式自然覆盖，不用堆 \`!important\`。

**几条经验**：

- 组件不写外边距，间距由父容器用 \`gap\` 决定，组件才能任意复用。
- 不写死宽高，用 \`min/max\` 与内容驱动，避免调用方到处覆盖尺寸。
- 状态用 \`data-*\` 属性表达（\`[data-state="open"]\`），语义清晰且便于测试定位。
- 深浅主题、动效开关这类横切关注点走令牌与媒体查询，不在每个组件里各写一遍。
- 定期跑一次无用样式检测；重构时先删死代码，再谈优化。`,
      followups: [
        'scoped 样式的原理是什么？有什么限制？',
        'CSS 变量和 Sass 变量的区别？',
        '怎么安全地覆盖第三方组件库样式？',
      ],
      see: ['frontend/css-architecture', 'frontend/style-solution', 'frontend/style-token', 'frontend/css-variable'],
    },
  ],
}