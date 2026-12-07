---
title: Flexbox：主轴、换行与弹性
summary: 'Flexbox 把容器内的子项排成一条主轴：flex-direction 定方向、justify-content 分配主轴空间、align-items 对齐单行交叉轴、align-content 处理多行，flex-wrap 控制换行。项目用 flex-grow、flex-shrink、flex-basis 决定如何伸缩，order 调整顺序，align-self 单独覆盖对齐。'
category: frontend
node: frontend-css-flex
order: 17
level: 入门
tags: [Flexbox, 主轴, flex-grow, align-content, 布局]
updated: 2026-12-07
mindmap: css-flex.mindmap.json
terms: []
sources:
  - title: MDN CSS Flexbox
    url: https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_flexible_box_layout
    note: 主轴、交叉轴、伸缩属性与对齐属性的完整说明。
  - title: MDN flex 属性
    url: https://developer.mozilla.org/zh-CN/docs/Web/CSS/flex
    note: flex 简写与 flex-grow、flex-shrink、flex-basis 的取值与计算规则。
  - title: web.dev Learn CSS
    url: https://web.dev/learn/css/flexbox/
    note: Flexbox 布局模式的入门讲解与可运行示例。
---

上一节说明了正常流如何排列元素，也提到 float 需要额外清除；这一节用 Flexbox 处理一维排列，也就是一行或一列内的对齐与空间分配。

Flex 的规则可以拆成两层：容器决定「这些项目怎么排、怎么分空间」，项目决定「自己占多大、能不能伸缩、怎么单独对齐」。下面先建立两条轴的概念，再逐个讲这两层上的属性。

## 两条轴与方向

Flex 容器内有两条互相垂直的轴。主轴(main axis)由 flex-direction 决定，项目沿主轴依次排列；交叉轴(cross axis)与主轴垂直。所有对齐属性都相对这两条轴，所以理解属性前先确认主轴方向。

主轴与交叉轴各有起点和终点，称为 main-start / main-end 与 cross-start / cross-end。`justify-content` 在主轴方向分配空间，`align-items` 在交叉轴方向对齐项目，方向感就来自这里。

flex-direction 的四个取值决定主轴朝哪、起点在哪：

| flex-direction | 主轴方向 | 主轴起点 | 交叉轴方向 |
|---|---|---|---|
| row（默认） | 水平向右 | 左 | 垂直向下 |
| row-reverse | 水平向左 | 右 | 垂直向下 |
| column | 垂直向下 | 上 | 水平向右 |
| column-reverse | 垂直向上 | 下 | 水平向右 |

`column` 把主轴转成竖直方向，移动端的卡片列表和固定底栏都依赖它。反向取值会让项目从终点开始排列，视觉顺序与 DOM 顺序相反，读屏软件和键盘焦点仍按 DOM 顺序，正文结构里不宜使用。

## 容器属性

给元素设置 `display: flex` 后它成为 Flex 容器，直接子元素成为 Flex 项目(flex item)。`display: inline-flex` 让容器本身作为行内元素参与外部排版，内部仍是 Flex 布局。项目被块级化，但内部布局方式不变。

### flex-direction

决定主轴方向，取值见上一节表格。容器默认一排水平排列，需要竖排时改成 `column`。

### flex-wrap

默认 `nowrap`，项目会被压缩挤在一行或一列内，可能溢出容器。改成 `wrap` 允许换行，`wrap-reverse` 让换行方向反过来（第一行排到底部）。只有发生换行时，多行之间的分布属性 `align-content` 才有意义。

### flex-flow

`flex-flow` 是 flex-direction 与 flex-wrap 的简写，顺序可换：

```css
.row-wrap {
  display: flex;
  flex-flow: row wrap; /* 等于 flex-direction: row; flex-wrap: wrap; */
}
```

### justify-content

沿主轴分配项目之间的空间与项目本身的位置，取值如下：

| 取值 | 效果 |
|---|---|
| flex-start（默认） | 项目靠主轴起点 |
| flex-end | 项目靠主轴终点 |
| center | 项目整体居中 |
| space-between | 首尾项目贴两端，剩余空间平均分到项目之间 |
| space-around | 每个项目两侧各留一份空间，项目之间是两端的两倍 |
| space-evenly | 项目之间、项目与两端之间的空间完全相等 |

space-between 与 space-evenly 的区别最容易混：前者两端没有空隙，后者两端也有空隙。需要「登录按钮推到最右」时，用 space-between 不如给按钮单独 `margin-left: auto` 灵活。

### align-items

沿交叉轴对齐单行项目，默认 `stretch`：

| 取值 | 效果 |
|---|---|
| stretch（默认） | 项目在交叉轴方向拉满容器高度 |
| flex-start | 靠交叉轴起点 |
| flex-end | 靠交叉轴终点 |
| center | 交叉轴居中 |
| baseline | 按项目内第一行文字的基线对齐 |

默认值 `stretch` 是很多「垂直居中失效」的根源：如果只有一个项目又想让它居中，光靠 stretch 会让它被拉满整列，看起来并没有居中；此时要显式写 `align-items: center`，项目才会在中间。等高栏之所以不需要额外声明高度，恰恰是因为 stretch 把同一行的项目都拉到了相同高度。

### align-content

`align-content` 控制多行之间的分布，只在 `flex-wrap: wrap` 且实际换行成多行时生效；单行时它不起作用，此时对齐交给 align-items。取值与 justify-content 类似：`stretch`（默认）、`flex-start`、`flex-end`、`center`、`space-between`、`space-around`。用骰子的九点布局时，靠 justify-content 分每行左右、靠 align-content 分三行上下。

## 项目属性

### order

`order` 是整数，默认 0，数值越小排列越靠前，可为负。它只改变视觉顺序，不改变 DOM 顺序，读屏与 Tab 顺序仍按源码。用来把某个次要元素排到末尾即可，重排正文结构时慎用。

### flex-grow

定义项目分配「剩余空间」的比例，默认 0，即不参与分配。这里的剩余空间指容器主轴尺寸减去所有项目 flex-basis（或内容尺寸）与 gap 之后的部分，并非按比例分总宽度。所有项目 flex-grow 都为 1 时，剩余空间均分；若分别为 1 和 2，后者多拿一倍。

### flex-shrink

定义空间不足时的收缩比例，默认 1，即所有项目一起按比例收缩。设为 0 表示该项目不收缩，常用于固定宽度的侧栏或图标。收缩量还与项目基准尺寸相关，大尺寸项目会被压得更多。

### flex-basis

定义项目在主轴上的初始尺寸，默认 `auto`，即回退到 width（主轴为 row）或 height（主轴为 column），没有显式尺寸时取内容尺寸。取值可以是长度（`200px`）、百分比或 `content`。

主轴为 row 时，flex-basis 优先于 width：同时写了 `width: 200px` 和 `flex-basis: 100px`，实际按 100px 起步。`flex-basis: 0` 与 `flex-basis: auto` 的差别在分配起点：前者从 0 开始再按 flex-grow 分剩余空间，后者先占内容宽度再分余额。

### flex 简写

`flex` 依次接收 flex-grow、flex-shrink、flex-basis，是最常用的写法：

| 写法 | 等价长写 | 含义 |
|---|---|---|
| flex: 1 | 1 1 0% | 项目平分剩余空间，起点为 0 |
| flex: auto | 1 1 auto | 先按内容宽度，再平分剩余空间 |
| flex: none | 0 0 auto | 尺寸完全由内容或 width 决定，不放大不收缩 |
| flex: initial | 0 1 auto | 默认值，可收缩不放大 |
| flex: 0 0 200px | 0 0 200px | 固定 200px，不放大也不收缩 |

想让侧栏固定 200px，用 `flex: 0 0 200px` 比只写 `width: 200px` 更可靠，因为后者仍可能被 flex-shrink 压缩。省略部分参数时，flex-shrink 默认 1、flex-basis 默认 0%（只有写 `flex: 1` 这类单值时如此），所以 `flex: 1` 才会等价于 `1 1 0%`。

### align-self

覆盖单个项目在交叉轴上的对齐，默认 `auto` 表示继承容器的 align-items。取值与 align-items 相同（含 stretch、flex-start、flex-end、center、baseline）。导航栏里让某个图标顶端对齐时，给它单独设 `align-self: flex-start` 即可，不影响其他项目。

## 用骰子练习对齐

骰子的点数是理解 justify-content、align-items、align-content 组合的好素材：点数越多，越需要「先分行、再分配」的思路。所有示例共用下面的骰子外壳与点样式：

```css
.dice {
  width: 100px;
  height: 100px;
  padding: 10px;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 8px;
  box-sizing: border-box;
}
.pip {
  width: 18px;
  height: 18px;
  background: #333;
  border-radius: 50%;
}
```

**一点：单点居中。** 同时用 justify-content 和 align-items 把一个点压到正中。只写 align-items: center 而漏掉 stretch 的影响时，单点会被拉长，所以两个方向都要交代清楚：

```css
.dice-1 {
  display: flex;
  justify-content: center;
  align-items: center;
}
```

**两点：对角分布。** 主轴用 space-between 拉开左右，交叉轴 center 保持垂直居中：

```css
.dice-2 {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
```

**三点：对角线。** 三个点在主轴上 space-between 占满左中右，交叉轴用 align-self 分别顶、中、底：

```css
.dice-3 {
  display: flex;
  justify-content: space-between;
}
.dice-3 .pip:first-child { align-self: flex-start; }
.dice-3 .pip:nth-child(2) { align-self: center; }
.dice-3 .pip:last-child  { align-self: flex-end; }
```

**四点与九点：换行加分布。** 每行放固定数量，用 flex-wrap 分行，justify-content 分每行左右，align-content 分多行上下。四点每行两个，九点每行三个：

```css
.dice-4, .dice-9 {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-content: space-between;
}
```

预期结果：一点居中、两点分列左右、三点落在对角线、四点与九点分别排成两行两列和三行三列，点与点间距均匀。这里能看出分工：justify-content 管每行内的左右，align-content 管行与行之间的上下，align-items 或 align-self 管单行内的垂直位置。

## 常见布局

**居中。** 一行声明让单个子元素在容器内水平垂直居中：

```css
.center {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}
```

**导航栏与自动推右。** 左侧链接靠拢，右侧按钮被 margin-left: auto 推到最右：

```html
<nav class="nav">
  <a href="/">首页</a>
  <a href="/docs">文档</a>
  <a href="/about">关于</a>
  <button class="login">登录</button>
</nav>
```

```css
.nav {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px 20px;
  border-bottom: 1px solid #ddd;
}
.nav .login {
  margin-left: auto;
}
```

预期结果：三个链接靠左，登录按钮贴最右，所有项目在交叉轴垂直居中。margin: auto 吃掉的那份空间由 flex 自动分配，比 justify-content 更适合只有一个元素要偏移的布局。

**等高分栏。** 默认 align-items: stretch 让同一行项目在交叉轴拉满，各栏高度自动相等；给每栏 flex: 1 即可分配宽度：

```css
.columns {
  display: flex;
  gap: 16px;
}
.columns > div {
  flex: 1;
  background: #f5f5f5;
  padding: 16px;
}
```

**输入框行。** label、输入框、按钮排成一行，输入框吃掉剩余宽度：

```css
.field-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.field-row input {
  flex: 1;         /* 撑满中间剩余空间 */
  min-width: 0;    /* 允许输入框收缩，配合下一节 */
}
```

**固定底栏。** 页面高度不足一屏时页脚仍贴底，中间内容区撑满剩余高度：外层用 column 且 min-height: 100vh，内容区 flex: 1：

```css
.page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.page main {
  flex: 1;
}
```

**卡片流式布局。** 卡片按最小 220px 自动换行、每行平分剩余空间，容器变窄时自动减少每行数量：

```css
.card-flow {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.card-flow .card {
  flex: 1 1 220px; /* 基准 220px，剩余空间参与放大 */
}
```

**圣杯三栏。** 页头、页脚固定，中间三栏自适应，主内容优先占满剩余宽度：

```html
<div class="holy">
  <header>页头</header>
  <div class="body">
    <nav>侧栏</nav>
    <main>主内容</main>
    <aside>右栏</aside>
  </div>
  <footer>页脚</footer>
</div>
```

```css
.holy {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.holy .body {
  display: flex;
  flex: 1;
  gap: 16px;
}
.holy main {
  flex: 1;
  min-width: 0;
}
.holy nav, .holy aside {
  flex: 0 0 180px;
}
```

body 用 flex: 1 占满页头页脚之外的高度，main 再占满三栏中的剩余宽度。这里的 min-width: 0 是必要配置，原因见下一节。

## 陷阱：min-width 与文字溢出

Flex 项目的 min-width 默认是 `auto`，含义是「不得小于内容的 min-content 尺寸」。当项目里有一长串不换行的文字或一个宽表格时，项目拒绝继续收缩，最终撑破容器并出现横向滚动条。这个行为与直觉相反：明明写了 flex: 1，项目却不听使唤地保持很宽。

```css
.card-row {
  display: flex;
  gap: 12px;
}
.card-row .title {
  flex: 1;
  min-width: 0;          /* 关键：允许收缩到内容宽度以下 */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

只写 flex: 1 时，white-space: nowrap 让文字的 min-content 宽度等于整行文字宽度，省略号不会出现；补上 min-width: 0 后，项目才允许收缩到内容宽度以下，省略号正常显示。这是 Flex 布局最常见的溢出原因，网格项目同理，可以用 minmax(0, 1fr) 处理。

竖直方向有同样的问题。一个 column 方向、需要内部滚动的容器，如果某段内容很长，容器会被撑高而不出现滚动条，此时要给该子项设 `min-height: 0`，让它在交叉轴（此处为竖直）上可以收缩。

## 小结

- Flex 是一维布局，主轴由 flex-direction 决定，反向取值会反转视觉顺序；
- 容器侧：justify-content 分配主轴空间，align-items 对齐单行交叉轴，align-content 处理换行后的多行分布，flex-flow 是 direction 与 wrap 的简写；
- 项目侧：flex-grow、flex-shrink、flex-basis 决定伸缩，flex: 1 等价于 1 1 0%，order 调顺序，align-self 单独覆盖对齐；
- 默认 align-items: stretch 会把项目拉满，需要居中时显式写 center；
- 项目无法收缩导致溢出时，检查 min-width: auto 并显式设为零，竖直方向对应 min-height: 0。
