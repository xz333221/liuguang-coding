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

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 320" role="img" aria-label="row 与 column 两种排列下，主轴、交叉轴、起点与终点的位置关系">
    <defs>
      <marker id="flexAxisArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="308" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="40" font-size="12.5" fill="var(--muted)">flex-direction: row</text>
    <rect x="48" y="96" width="296" height="120" rx="12" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="64" y="130" width="80" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="156" y="130" width="80" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="248" y="130" width="80" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <line x1="48" y1="78" x2="344" y2="78" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#flexAxisArrow)" />
    <text x="196" y="70" font-size="12" fill="var(--accent)" text-anchor="middle">主轴 main axis</text>
    <text x="48" y="238" font-size="11.5" fill="var(--muted)">main-start 起点</text>
    <text x="344" y="238" font-size="11.5" fill="var(--muted)" text-anchor="end">main-end 终点</text>
    <line x1="364" y1="96" x2="364" y2="216" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#flexAxisArrow)" />
    <text x="376" y="160" font-size="12" fill="var(--accent)">交叉轴</text>
    <text x="48" y="258" font-size="11.5" fill="var(--muted)">cross-start 在上，cross-end 在下</text>
    <text x="432" y="40" font-size="12.5" fill="var(--muted)">flex-direction: column</text>
    <rect x="452" y="96" width="150" height="184" rx="12" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="477" y="112" width="100" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="477" y="168" width="100" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="477" y="224" width="100" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <line x1="616" y1="96" x2="616" y2="280" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#flexAxisArrow)" />
    <text x="630" y="192" font-size="12" fill="var(--accent)">主轴</text>
    <line x1="452" y1="78" x2="602" y2="78" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#flexAxisArrow)" />
    <text x="527" y="70" font-size="12" fill="var(--accent)" text-anchor="middle">交叉轴</text>
    <text x="452" y="302" font-size="11.5" fill="var(--muted)">main-start 在上方，main-end 在下方</text>
  </svg>
  <figcaption>主轴顺着项目排列的方向，交叉轴永远与它垂直；flex-direction 一换，两条轴一起旋转 90°。</figcaption>
</figure>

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

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 472" role="img" aria-label="justify-content 六种取值下，三个项目在主轴上的分布差异">
    <rect x="6" y="6" width="748" height="460" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">同一容器、同样三个项目，只改 justify-content</text>
    <text x="32" y="77" font-size="12.5" fill="var(--ink)">flex-start</text>
    <rect x="176" y="52" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="60" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="260" y="60" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="332" y="60" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="143" font-size="12.5" fill="var(--ink)">flex-end</text>
    <rect x="176" y="118" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="508" y="126" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="580" y="126" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="652" y="126" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="209" font-size="12.5" fill="var(--ink)">center</text>
    <rect x="176" y="184" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="338" y="192" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="414" y="192" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="490" y="192" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="275" font-size="12.5" fill="var(--ink)">space-between</text>
    <rect x="176" y="250" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="258" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="414" y="258" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="652" y="258" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="341" font-size="12.5" fill="var(--ink)">space-around</text>
    <rect x="176" y="316" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="234" y="324" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="414" y="324" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="594" y="324" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="407" font-size="12.5" fill="var(--ink)">space-evenly</text>
    <rect x="176" y="382" width="540" height="40" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="263" y="390" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="414" y="390" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="565" y="390" width="64" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
  </svg>
  <figcaption>两端是否留白是这几个值的关键区别：space-between 两端无空隙，space-around 两端各半份，space-evenly 两端与项目之间完全相等。</figcaption>
</figure>

space-between 与 space-evenly 的区别最容易混：前者两端没有空隙，后者两端也有空隙。需要「登录按钮推到最右」时，用 space-between 不如给按钮单独 `margin-left: auto` 灵活。

把方向、对齐和 flex-grow 一起调：尺寸是从真实布局里量出来的，能直接看到 grow 怎么把剩余空间分掉。

```sim flex
{ "direction": "row", "justify": "flex-start", "align": "stretch", "grow1": 1, "grow2": 2, "grow3": 0 }
```

项目 grow 都为 0 时 justify-content 的自由度最大；一旦有项目 grow，剩余空间先被按比例分走。

### align-items

沿交叉轴对齐单行项目，默认 `stretch`：

| 取值 | 效果 |
|---|---|
| stretch（默认） | 项目在交叉轴方向拉满容器高度 |
| flex-start | 靠交叉轴起点 |
| flex-end | 靠交叉轴终点 |
| center | 交叉轴居中 |
| baseline | 按项目内第一行文字的基线对齐 |

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 412" role="img" aria-label="align-items 五种取值下，三个不同高度项目在交叉轴上的对齐方式">
    <rect x="6" y="6" width="748" height="400" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">容器高 48px，三个项目高度分别是 20 / 32 / 44px</text>
    <text x="32" y="83" font-size="12.5" fill="var(--ink)">stretch（默认）</text>
    <rect x="176" y="54" width="540" height="48" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="54" width="70" height="48" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="270" y="54" width="70" height="48" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="352" y="54" width="70" height="48" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="149" font-size="12.5" fill="var(--ink)">flex-start</text>
    <rect x="176" y="120" width="540" height="48" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="120" width="70" height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="270" y="120" width="70" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="352" y="120" width="70" height="44" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="215" font-size="12.5" fill="var(--ink)">flex-end</text>
    <rect x="176" y="186" width="540" height="48" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="214" width="70" height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="270" y="202" width="70" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="352" y="190" width="70" height="44" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="281" font-size="12.5" fill="var(--ink)">center</text>
    <rect x="176" y="252" width="540" height="48" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="188" y="266" width="70" height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="270" y="260" width="70" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="352" y="254" width="70" height="44" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="347" font-size="12.5" fill="var(--ink)">baseline</text>
    <rect x="176" y="318" width="540" height="48" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <line x1="182" y1="352" x2="710" y2="352" stroke="var(--line-strong)" stroke-width="1" stroke-dasharray="4 4" />
    <rect x="188" y="332" width="70" height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="270" y="326" width="70" height="34" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="352" y="330" width="70" height="28" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="223" y="352" font-size="14" fill="var(--ink)" text-anchor="middle">Ag</text>
    <text x="305" y="352" font-size="18" fill="var(--ink)" text-anchor="middle">Ag</text>
    <text x="387" y="352" font-size="15" fill="var(--ink)" text-anchor="middle">Ag</text>
  </svg>
  <figcaption>align-items 管单行内每个项目在交叉轴上的位置；默认 stretch 会把项目拉满整行高度，所以「只有一个元素想居中」时要显式写 center。</figcaption>
</figure>

默认值 `stretch` 是很多「垂直居中失效」的根源：如果只有一个项目又想让它居中，光靠 stretch 会让它被拉满整列，看起来并没有居中；此时要显式写 `align-items: center`，项目才会在中间。等高栏之所以不需要额外声明高度，恰恰是因为 stretch 把同一行的项目都拉到了相同高度。

### align-content

`align-content` 控制多行之间的分布，只在 `flex-wrap: wrap` 且实际换行成多行时生效；单行时它不起作用，此时对齐交给 align-items。取值与 justify-content 类似：`stretch`（默认）、`flex-start`、`flex-end`、`center`、`space-between`、`space-around`。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="align-content 控制多行之间的上下分布，左图行距紧凑，右图首尾行贴住容器两端">
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">flex-wrap: wrap 后的两行，容器高 200px</text>
    <text x="32" y="70" font-size="12.5" fill="var(--ink)">align-content: flex-start</text>
    <rect x="32" y="82" width="320" height="200" rx="12" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="48" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="148" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="248" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="48" y="146" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="148" y="146" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="248" y="146" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="32" y="308" font-size="11.5" fill="var(--muted)">两行都挤在顶部，下方留出大块空白</text>
    <text x="408" y="70" font-size="12.5" fill="var(--ink)">align-content: space-between</text>
    <rect x="408" y="82" width="320" height="200" rx="12" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="424" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="524" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="624" y="98" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="424" y="230" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="524" y="230" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="624" y="230" width="88" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="408" y="308" font-size="11.5" fill="var(--muted)">首行贴顶、末行贴底，剩余空间分到行间</text>
  </svg>
  <figcaption>align-content 分的是行与行之间的空间，单行时完全不起作用；用骰子的九点布局时，靠它把三行分到上中下。</figcaption>
</figure>

## 项目属性

### order

`order` 是整数，默认 0，数值越小排列越靠前，可为负。它只改变视觉顺序，不改变 DOM 顺序，读屏与 Tab 顺序仍按源码。用来把某个次要元素排到末尾即可，重排正文结构时慎用。

### flex-grow

定义项目分配「剩余空间」的比例，默认 0，即不参与分配。这里的剩余空间指容器主轴尺寸减去所有项目 flex-basis（或内容尺寸）与 gap 之后的部分，并非按比例分总宽度。所有项目 flex-grow 都为 1 时，剩余空间均分；若分别为 1 和 2，后者多拿一倍。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="容器宽 600px，两个项目基准各 150px，剩余 300px 按 flex-grow 一比二分成 100 与 200">
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">容器 600px：两个项目 flex-basis 各 150px，剩余 300px 按 flex-grow 1 : 2 分配</text>
    <rect x="80" y="84" width="250" height="72" rx="8" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" />
    <rect x="330" y="84" width="350" height="72" rx="8" fill="var(--accent)" fill-opacity="0.12" stroke="var(--accent)" />
    <line x1="230" y1="76" x2="230" y2="164" stroke="var(--line-strong)" stroke-width="1" stroke-dasharray="4 4" />
    <line x1="480" y1="76" x2="480" y2="164" stroke="var(--line-strong)" stroke-width="1" stroke-dasharray="4 4" />
    <text x="155" y="114" font-size="12.5" fill="var(--ink)" text-anchor="middle">基准 150</text>
    <text x="280" y="114" font-size="12.5" fill="var(--ink)" text-anchor="middle">+100</text>
    <text x="405" y="114" font-size="12.5" fill="var(--ink)" text-anchor="middle">基准 150</text>
    <text x="580" y="114" font-size="12.5" fill="var(--ink)" text-anchor="middle">+200</text>
    <text x="205" y="176" font-size="11.5" fill="var(--muted)" text-anchor="middle">flex: 1 1 150px</text>
    <text x="505" y="176" font-size="11.5" fill="var(--muted)" text-anchor="middle">flex: 2 1 150px</text>
    <text x="205" y="196" font-size="12.5" fill="var(--ink)" text-anchor="middle">最终 250px</text>
    <text x="505" y="196" font-size="12.5" fill="var(--ink)" text-anchor="middle">最终 350px</text>
    <text x="80" y="238" font-size="12" fill="var(--muted)">剩余空间 = 600 − 150 − 150 = 300；1:2 即 100 与 200，加到各自基准上。</text>
    <text x="80" y="262" font-size="12" fill="var(--muted)">若 flex-basis 写成 0，项目就从 0 开始分，基准尺寸不再参与计算。</text>
  </svg>
  <figcaption>flex-grow 分的是扣掉基准与 gap 之后的剩余空间，并非把整行按比例切开；基准越大，最终宽度越大。</figcaption>
</figure>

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

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 270" role="img" aria-label="一到九点骰子的点数排布，展示 justify-content、align-self 与 align-content 的组合效果">
    <rect x="6" y="6" width="748" height="258" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <g fill="var(--canvas)" stroke="var(--line-strong)">
      <rect x="32" y="46" width="100" height="100" rx="14" />
      <rect x="154" y="46" width="100" height="100" rx="14" />
      <rect x="276" y="46" width="100" height="100" rx="14" />
      <rect x="398" y="46" width="100" height="100" rx="14" />
      <rect x="520" y="46" width="100" height="100" rx="14" />
      <rect x="642" y="46" width="100" height="100" rx="14" />
    </g>
    <g fill="var(--ink)">
      <circle cx="82" cy="96" r="7" />
      <circle cx="184" cy="68" r="7" /><circle cx="224" cy="124" r="7" />
      <circle cx="306" cy="68" r="7" /><circle cx="326" cy="96" r="7" /><circle cx="346" cy="124" r="7" />
      <circle cx="428" cy="68" r="7" /><circle cx="468" cy="68" r="7" /><circle cx="428" cy="124" r="7" /><circle cx="468" cy="124" r="7" />
      <circle cx="550" cy="66" r="7" /><circle cx="590" cy="66" r="7" /><circle cx="550" cy="96" r="7" /><circle cx="590" cy="96" r="7" /><circle cx="550" cy="126" r="7" /><circle cx="590" cy="126" r="7" />
      <circle cx="670" cy="66" r="7" /><circle cx="692" cy="66" r="7" /><circle cx="714" cy="66" r="7" /><circle cx="670" cy="96" r="7" /><circle cx="692" cy="96" r="7" /><circle cx="714" cy="96" r="7" /><circle cx="670" cy="126" r="7" /><circle cx="692" cy="126" r="7" /><circle cx="714" cy="126" r="7" />
    </g>
    <g font-size="12" fill="var(--muted)" text-anchor="middle">
      <text x="82" y="170">一点</text>
      <text x="204" y="170">两点</text>
      <text x="326" y="170">三点</text>
      <text x="448" y="170">四点</text>
      <text x="570" y="170">六点</text>
      <text x="692" y="170">九点</text>
    </g>
    <text x="32" y="208" font-size="12" fill="var(--muted)">一点：justify-content + align-items 双居中</text>
    <text x="32" y="232" font-size="12" fill="var(--muted)">三点：justify-content: space-between + align-self 上中下；多点：flex-wrap + align-content 分行分布</text>
  </svg>
  <figcaption>骰子是三个属性分工的最小练习场：justify-content 管每行左右，align-self 管单个垂直位置，align-content 管行与行之间。</figcaption>
</figure>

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

预期结果：三个链接靠左，登录按钮贴最右，所有项目在交叉轴垂直居中。margin: auto 占用的那份空间由 flex 自动分配，比 justify-content 更适合只有一个元素要偏移的布局。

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

**输入框行。** label、输入框、按钮排成一行，输入框占满剩余宽度：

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

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 330" role="img" aria-label="导航栏、圣杯三栏与固定底栏三种常见布局的骨架示意">
    <rect x="6" y="6" width="748" height="318" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="40" font-size="12.5" fill="var(--muted)">导航栏</text>
    <rect x="32" y="54" width="220" height="46" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="44" y="66" width="34" height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="86" y="66" width="34" height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="128" y="66" width="34" height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <rect x="210" y="66" width="30" height="22" rx="4" fill="var(--accent)" fill-opacity="0.35" stroke="var(--accent)" />
    <text x="32" y="124" font-size="11.5" fill="var(--muted)">按钮用 margin-left: auto 推右</text>
    <text x="276" y="40" font-size="12.5" fill="var(--muted)">圣杯三栏</text>
    <rect x="276" y="54" width="208" height="200" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="288" y="66" width="184" height="30" rx="4" fill="var(--accent)" fill-opacity="0.18" />
    <rect x="288" y="104" width="44" height="104" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.4" />
    <rect x="340" y="104" width="76" height="104" rx="4" fill="var(--accent)" fill-opacity="0.28" stroke="var(--accent)" stroke-opacity="0.5" />
    <rect x="424" y="104" width="48" height="104" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.4" />
    <rect x="288" y="216" width="184" height="26" rx="4" fill="var(--accent)" fill-opacity="0.18" />
    <text x="276" y="278" font-size="11.5" fill="var(--muted)">外层 column，中间 body 再 row</text>
    <text x="512" y="40" font-size="12.5" fill="var(--muted)">固定底栏</text>
    <rect x="512" y="54" width="216" height="200" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="524" y="66" width="192" height="30" rx="4" fill="var(--accent)" fill-opacity="0.18" />
    <rect x="524" y="104" width="192" height="106" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.4" />
    <text x="620" y="162" font-size="12" fill="var(--muted)" text-anchor="middle">main { flex: 1 }</text>
    <rect x="524" y="218" width="192" height="24" rx="4" fill="var(--accent)" fill-opacity="0.18" />
    <text x="512" y="278" font-size="11.5" fill="var(--muted)">中间撑满，页脚自然贴底</text>
  </svg>
  <figcaption>三种骨架的共同点：容器定方向，剩余空间交给 flex: 1 或 margin: auto 去占用，不需要算具体宽度。</figcaption>
</figure>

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

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 300" role="img" aria-label="不设 min-width 时文字撑破容器，设置 min-width 0 后省略号正常显示">
    <defs>
      <marker id="flexWarnArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--wrong)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="288" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="40" font-size="12.5" fill="var(--muted)">未设 min-width: 0</text>
    <rect x="32" y="54" width="340" height="70" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="44" y="66" width="70" height="46" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="122" y="86" font-size="12" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" fill="var(--ink)">一段非常长的标题文字一直不换行</text>
    <line x1="122" y1="96" x2="330" y2="96" stroke="var(--ink)" stroke-width="1.5" />
    <path d="M330 96 L392 96" stroke="var(--wrong)" stroke-width="2" marker-end="url(#flexWarnArrow)" />
    <text x="32" y="146" font-size="11.5" fill="var(--wrong)">项目拒绝收缩，撑破容器，出现横向滚动条</text>
    <text x="32" y="168" font-size="11.5" fill="var(--muted)">min-width 的默认值 auto 等于 min-content</text>
    <text x="408" y="40" font-size="12.5" fill="var(--muted)">设置 min-width: 0</text>
    <rect x="408" y="54" width="320" height="70" rx="10" fill="var(--canvas)" stroke="var(--line)" />
    <rect x="420" y="66" width="70" height="46" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="498" y="86" font-size="12" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" fill="var(--ink)">一段非常长的标题文字一…</text>
    <line x1="498" y1="96" x2="716" y2="96" stroke="var(--ink)" stroke-width="1.5" />
    <text x="408" y="146" font-size="11.5" fill="var(--muted)">允许收缩到内容宽度以下，省略号正常显示</text>
    <text x="408" y="168" font-size="11.5" fill="var(--muted)">overflow: hidden + text-overflow: ellipsis</text>
    <text x="32" y="216" font-size="12" fill="var(--muted)">竖直方向同理：column 容器里内容过长撑高、没有滚动条时，检查 min-height 是否被默认的 auto 限制。</text>
    <text x="32" y="240" font-size="12" fill="var(--muted)">记住这条：只要 flex 项目里有超长不换行内容，先给它补 min-width: 0。</text>
  </svg>
  <figcaption>只写 flex: 1 时，white-space: nowrap 让项目的最小宽度等于整行文字宽度；补上 min-width: 0 后省略号才会出现。</figcaption>
</figure>

只写 flex: 1 时，white-space: nowrap 让文字的 min-content 宽度等于整行文字宽度，省略号不会出现；补上 min-width: 0 后，项目才允许收缩到内容宽度以下，省略号正常显示。这是 Flex 布局最常见的溢出原因，网格项目同理，可以用 minmax(0, 1fr) 处理。

竖直方向有同样的问题。一个 column 方向、需要内部滚动的容器，如果某段内容很长，容器会被撑高而不出现滚动条，此时要给该子项设 `min-height: 0`，让它在交叉轴（此处为竖直）上可以收缩。

## 小结

- Flex 是一维布局，主轴由 flex-direction 决定，反向取值会反转视觉顺序；
- 容器侧：justify-content 分配主轴空间，align-items 对齐单行交叉轴，align-content 处理换行后的多行分布，flex-flow 是 direction 与 wrap 的简写；
- 项目侧：flex-grow、flex-shrink、flex-basis 决定伸缩，flex: 1 等价于 1 1 0%，order 调顺序，align-self 单独覆盖对齐；
- 默认 align-items: stretch 会把项目拉满，需要居中时显式写 center；
- 项目无法收缩导致溢出时，检查 min-width: auto 并显式设为零，竖直方向对应 min-height: 0。
