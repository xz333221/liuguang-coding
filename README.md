# 流光 coding 知识库

按主题整理的编程知识库。每个知识点由三部分组成:**一张知识地图**、**一段可以动手的讲解**、**完整的正文**。
仓库里同时包含**前端站点**与**服务端**(站点托管、问答接口、模型配置)，部署目标是 <https://coding.flowdash.cn>。

早先那版课程落地页留档在 `/about`。

![知识库首页](docs/kb-home.png)

![知识点页](docs/kb-topic.png)

![动手讲解](docs/kb-demo.png)

## 现在有什么

知识文章目前 **418 篇**,分布在 7 个方向:

| 分类 | 状态 | 内容 |
| --- | --- | --- |
| 前端 | 可用 | 140 篇:HTML、CSS、JavaScript、DOM 与浏览器、工程化与 TypeScript、框架与数据、性能、测试、安全、可访问性、跨端与实战 |
| 后端 → Java | 可用 | 93 篇:语言基础、面向对象、集合、异常、泛型、反射、IO、并发、JVM 等 |
| 后端 → Python | 可用 | 62 篇:数据模型、迭代、函数、异常、并发、Web 与工程化 |
| 运维 | 可用 | 63 篇:Linux、网络排障、Nginx、容器、MySQL、Redis、Kafka、安全与容量 |
| 大数据 | 可用 | 40 篇:技术栈、HDFS、Spark、Flink、数仓、湖仓、CDC、调度、OLAP |
| AI | 可用 | 20 篇:生成机制、提示、RAG、工具调用、Agent、微调与成本 |
| 工程协作 | 可用 | 9 篇:Git 基础、分支协作与团队流程 |
| 产品设计 / UI 设计 | 筹备中 | 目录已留好,正文还没写 |
| 术语表 | 可用 | 218 个名词,每个一句人话 + 一句准确定义,见下 |
| 闯关游戏 | 可用 | 5 个题库 43 关 272 题的选择题闯关,见下 |
| 正文朗读 | 可用 | 服务端 Edge 音色优先、浏览器语音兜底;选中文字可就地复制或从这一段开始读,见下 |
| 站内搜索 | 可用 | 页头搜索框或 `⌘K` / `Ctrl+K`(输入框外按 `/` 也行):匹配标题、小节标题、标签、章节名、摘要、正文与代码里的类名;`?q=关键词` 可直接带参打开 |

### 能动手的部分

文章不再只有文字:每个知识点都可以带一层「实践」。

| 实践层 | 覆盖 | 怎么来的 |
| --- | --- | --- |
| 代码可运行 | 5 篇样板 | 代码块语言后加 `run` → Playground:HTML/CSS/JS 在沙箱 iframe 里跑,Python 走 Pyodide(点运行才加载) |
| 运行结果 + 逐步推演 | Java 10 篇 | 代码块加 `result` 挂预期输出;配 `steps` 可点下一步高亮源码行、显示变量快照 |
| 模拟终端 | 9 篇 | 代码块加 `terminal`:读者敲命令看回放(git、Shell、Nginx、Docker、MySQL、Redis、HDFS、Spark SQL) |
| 可调参数模拟器 | 7 篇 | `sim` 块:温度/top-p 采样、上下文窗口、事件循环、线程池、GC 分代、盒模型、Flex |
| 练一练 | 20 篇 | frontmatter 的 `quiz` 挂 1-3 道闯关题库的题,答错自动进现有错题本 |
| 徽章与筛选 | 全站 | 可运行 / 可推演 / 可回放 / 可调 / 有小测;分类页可勾「只看能动手的」 |

这些目前是样板,覆盖的是各方向最关键的文章;批量铺开是下一步。

每个分类页下面都挂着**站外权威资料**(一手文档、教材、课程)，出处集中在 `src/data/resources.ts`。

分类的开关、顺序、说明都写在 `src/data/catalog.ts` 一个文件里。每个分类有 `active`(正常)、`soon`(置灰，点进去是"还在整理"的空状态)、`hidden`(完全不出现)三种状态。

## 一个知识点由什么组成

```
src/content/knowledge/<分类>/<文件名>.md   → 正文(markdown) + frontmatter
public/mindmaps/<名字>.mindmap.json        → 知识地图(flow-mindmap 的导出文件)
```

两者通过 frontmatter 关联:

```yaml
---
title: 变量是一个名字
summary: 一句话摘要,列表页和页头都用它
category: python          # 必须是 catalog.ts 里的叶子分类 id
order: 1                  # 同分类内排序
level: 入门               # 入门 / 进阶 / 深入
tags: [内存模型, 引用]
updated: 2026-10-11
mindmap: python-variables.mindmap.json   # 可选
quiz: [py-variables-1, py-variables-2]   # 可选,挂闯关题库的题 id,渲染成「练一练」
terms: ["variable", "object", "identity"] # 可选,本篇要先交代清楚的名词,见「术语表」一节
sources:                                 # 可选,正文里说法的出处,会渲染成一节「参考资料」
  - title: Python 语言参考 · 数据模型
    url: https://docs.python.org/zh-cn/3/reference/datamodel.html
    note: 对象的身份、类型、值与可变性的准确定义。
---
```

正文写普通的 markdown 就行:标题会自动生成右侧目录,代码块由 Astro 的 Shiki 做双主题高亮(深浅各一套 token 颜色)。

### 实践层怎么写

不用写组件:在正文代码块的语言后加一个标记,或给 frontmatter 加一个字段,构建期就会把它变成可动手的部分。

| 写法 | 变成什么 |
| --- | --- |
| `js run` / `html run` / `python run` | Playground,可改可运行 |
| `java result` + 紧跟一个 `steps` 块 | 运行结果卡 + 逐步推演 |
| `bash terminal` + 紧跟一个 `commands` 块 | 模拟终端,命令回放 |
| `sim sampling` 等 | 可调参数模拟器,实现在 `src/lib/sim/` |

frontmatter 的 `quiz` 决定文章底部的「练一练」;可运行 / 可推演 / 可回放 / 可调 四类标记由正文在构建期统计,不需要手写。

## 术语表

站点有一张 **术语表**(`/glossary/`)，把知识点里出现的名词单独收在一处。每个名词都给两段解释，这是刻意的：

- **说人话** —— 一句话讲清它大概是个什么东西，允许用类比。读者卡住时看这段。
- **准确地说** —— 定义式的说法，跟一手文档对齐。读者要查准的时候看这段。

只写通俗会失真，只写专业就是这套内容原本的问题，所以两段都不能省。

![术语表](docs/kb-glossary.png)

![正文里的名词悬浮解释](docs/kb-term-tooltip.png)

名词数据在 `src/data/glossary/`，一个分组一个文件(`common` / `python` / `java` / `ai` / `algorithm`)，类型与汇总在 `index.ts`。一条记录长这样：

```ts
{
  id: 'sampling',              // 锚点 id，也是文章 frontmatter 里引用的 key，全站唯一
  term: '采样',
  en: 'sampling',
  aliases: ['抽样'],           // 正文里可能出现的其他写法，自动标注会一起匹配
  group: 'ai',
  plain: '按概率"抽签"决定这一步到底输出哪个词……',
  formal: '依概率分布随机抽取一个候选作为输出……',
  misread: '以为模型输出的就是概率最高那个词。',   // 可选
  related: ['temperature', 'decoding'],          // 可选
  see: 'ai/temperature-and-sampling',            // 可选，想深入看哪篇
  source: { title: '…', url: '…' },              // 可选，只用仓库里已在用的一手链接
  linkable: false,                                // 可选，太通用的词设成 false，不参与正文标注
}
```

### 文章里怎么用

frontmatter 写 `terms: ["采样对应的 id", ...]`(id 一律加引号，否则 YAML 会把 `null` 这类词解析成非字符串)，正文会自动标注：这些词在正文里**第一次**出现时变成带虚线底线的链接，悬停弹出那句「说人话」，点进去是术语表里的完整条目。

名词就在正文里就地解释，读到哪讲到哪 —— 不在文章开头另铺一屏卡片。

自动标注由 `src/lib/markdown-terms.ts` 实现，在构建期完成，产物里直接就是带链接的 HTML，不依赖客户端 JS。几条规则：

- 只标注 frontmatter 里声明过的名词，不在正文里瞎猜；
- 每个名词整篇只标第一次出现；
- 逐文本节点处理并**往上检查祖先**，行内代码、代码块、链接、标题底下的一律不碰（只看父节点是不够的，`**加粗**` 会把文本再包一层）；
- 拉丁字母开头的词要求词边界，免得 `token` 命中 `tokens`。

> Astro 7 默认的 markdown 引擎是 Sätteri，`markdown.remarkPlugins` 已经废弃(要用得额外装 `@astrojs/markdown-remark`)。所以这里的插件是 Sätteri 的 hast 插件，通过 `markdown.processor: satteri({ hastPlugins: [...] })` 注册，见 `astro.config.mjs`。

**改术语表后必须清构建缓存**：Astro 把渲染好的 markdown 缓存了两处 —— `node_modules/.astro/data-store.json` 和仓库根的 `.astro/data-store.json`。改插件、改 `astro.config.mjs`、增删或改名文章都不会让它失效，页面看着像没生效(旧的文章地址也会一直留着)。改完删掉这两处再构建。

## 闯关游戏

站点有一个 `/game/` 的闯关游戏，把知识点当关卡刷。目前四个题库:**AI 应用开发 / Python / Java / 算法**,各走各的解锁线。

- **一关一个主题**:AI 库从提示词、上下文与记忆,到检索、工具调用、多智能体与微调;Python 库从变量与对象、相等性、迭代协议,到装饰器、类、并发与内存;Java 库从相等性与基本类型这条最容易答错的线,到集合、面向对象、异常、泛型、并发与 JVM;算法库从复杂度分析,到排序、二分、递归回溯、动态规划、贪心、图与双指针。
- **题型都是选择题**:看术语选解释、看解释选术语、判断题、面试场景题。答完一题给一段解析，接得住追问的那种;能指回站内讲解的地方都挂了「查术语表 / 看讲解」。
- **答错进错题本**:答错的题自动收进来，答对一次就移出去，可以只刷错题。
- **逐关解锁 + 星级**:同一题库里上一关过了才开下一关，按历史最好正确率给 1~3 星;两个题库之间不互相锁。
- **进度双写**:`localStorage`(键 `lg-game:ai:v1`)常驻;登录之后再加一份到服务端 MySQL(按用户存)，换设备接着刷。登录那一刻两边合并、各取更优记录，之后每次进度变化防抖 800ms 推上去。没登录玩法照旧，只是换设备不同步。
- **键盘能加速**:`1`–`4` 选选项，回车下一题。

题目数据在 `src/data/game/`，一个题库一个文件(`ai.ts` / `python.ts` / `java.ts` / `algorithm.ts`)，类型与取数函数在 `types.ts` / `index.ts`;
`index.ts` 里的 `decks` 是题库清单，加第五个题库就在这里加一条。
界面是 React island(`src/components/game/GameApp.tsx`，`client:only` 挂载，进度读写都在浏览器侧)，样式在 `src/styles/game.css`。

## 内容来源与版权

- **正文都是自己写的**，依据是每篇末尾「参考资料」里列的一手文档(语言规范、官方 FAQ、库文档、原始论文)。事实与结论可以引用，成段的文字不搬。
- **站外资料只做索引**：每个分类的「站外权威资料」列在 `src/data/resources.ts`，是一组链接加一句"适合解决什么问题"，不转载内容。各家许可不同(MDN 正文是 CC-BY-SA，官方文档各有条款)，要复用请以原站声明为准。
- 页面里出现的**示例数据都标注了**：温度那篇的 logits 是演示用的样例，不是某个模型的真实输出;而正文里那张概率对照表是我们按公式实算的，可以自己复算。

## 朗读与选中文字

文章标题下面有个「朗读」。音频走服务端的 Edge 音色(`POST /api/tts`,按文本+音色缓存),服务端不可用时自动回退到浏览器自带的 `speechSynthesis`,只是音色改由系统决定。读的时候底部浮出一条迷你控制条:进度、暂停/继续、停止,可以拖着换位置(双击复位),当前段落会滚进视野并加一层浅色底。读完这一篇会自动跳到下一篇并接着读,这个行为可以在朗读条上关掉。

正文里选中任意文字,选区上方会浮出一条深色小工具条:

- **复制** —— 优先 `navigator.clipboard`,非安全上下文或权限被拒时退回临时 `textarea` + `execCommand`;成功后按钮短暂变成「已复制」。
- **朗读** —— 从选中文字所在的**那一段**开始读,不是从文章开头。选区只框住半句话也一样,起点落在哪段就从哪段的第一句起。之后用的是同一套朗读队列、段落高亮和自动续篇。

实现上分两个组件:`ReadAloud.vue` 负责队列与播放,对外暴露 `startFromElement(el)`;`SelectionToolbar.vue` 负责监听选区、定位浮条,点朗读时在 `window` 上派发 `kb-read-from` 事件(详情带选区起点所在的块),`ReadAloud` 接住后按元素反查块索引再播。走事件而不是拿组件实例,是因为两个 island 分别挂在 Astro 页面上,拿不到彼此的 `ref`。浮条只在选区起点位于 `#read .lg-prose` 内时出现,滚动、窗口缩放、清空选区、按 Esc 都会收起。

朗读文本不是直接拿 `textContent`,而是走 `lib/speech-text.ts` 的 `speechTextOf()`:术语的悬浮解释卡(`.lg-term-tip`,aria-hidden)、`<sup>` 脚注序号、mermaid/导图容器整段跳过;术语、加粗、行内代码前后补顿号/逗号当停顿,`<br>` 读成逗号,收尾再合并连续标点、清掉首尾悬挂的停顿符 —— 不然 TTS 会把「名字绑定把名字指向对象的操作」连成一串。表格单元格也走同一套跳过规则。单测在 `shots/scripts/verify-speech-text.mjs`(假 DOM,不用浏览器),真实页面验收在 `shots/scripts/verify-speech-text-page.mjs`。

## 常驻问答面板

右下角常驻一个「问一问」。打开后是从右侧滑出的窄栏(移动端整屏),页头的「问答」和文章标题下的「问这篇」都能把它拉出来。

- **文章跟着问题一起发出去**:当前文章的标题、摘要、正文原文作为请求级上下文注入 system 提示，不进对话历史。输入框里有个附件片子(X)可以摘掉,和 zen-gitsync 文件空间里那个文件片子一个意思。
- 对话按文章存在浏览器里(每篇一份,最多 40 条),面板开合状态也记在本机。
- 回答走 SSE 流式渲染,支持 Markdown(代码块、表格、加粗),回答过程中可以「停止」。

### 模型从哪儿来

面板「设置」里有一个下拉,分两组:

- **服务端（密钥不在浏览器）**：列出服务器上存着的模型(`GET /api/ai-model/models/saved`)。选中后请求只带一个 `modelId`,服务端自己去取密钥调模型 —— 这是部署后的正常用法,读者什么都不用配。
- **本机（浏览器直连用）**：本地兜底存的配置,带密钥直连模型接口。只在没接服务端时用得上(大多数官方接口会因跨域被拦)。

两条路都通过 **ai-model-form** 的 `<AddModelForm>` 来配置:供应商预设(OpenAI、DeepSeek、Moonshot、智谱、Qwen、MiniMax、Ollama、火山方舟等 22 个,带 logo 与中文)、模型列表自动拉取、连接测试、保存。表单原来依赖它的 Express 中间件,这里:

| 表单要的路由 | 部署后(同源服务) | 纯静态时(浏览器兜底) |
| --- | --- | --- |
| `GET /providers`、`GET /models?endpoint=`、`POST /test` | 走 `ai-model-form/server` 中间件 | 浏览器本地实现(列表与测连接受跨域限制) |
| `POST /models`、`GET /models/saved`、`DELETE /models/:id` | 走 `server/store.mjs`,落盘 + 只回掩码 | 存 localStorage |

不管哪条路,**仓库里都不放密钥**;面板只发送当前文章和你的问题。

### 按用户存(登录后)

登录用户在「设置 → 添加模型」里保存的配置进 MySQL 的 `model_configs` 表,按 `user_id` 隔离,密钥同样只放服务端;下拉里出现在「我的模型(云端)」组。匿名用户保存仍走全局落盘仓库,出现在「服务端公共」组 —— 两条路老行为都不变。问答时服务端按登录态解析:这个人自己的配置 > 全局仓库 > 环境变量兜底。

### 本地怎么验

```bash
node scripts/mock-llm.mjs    # 假模型接口:http://localhost:4399
```

- 只跑前端(`npm run dev`)时:面板「设置 → 添加模型」里接口地址填 `http://localhost:4399`,模型名随便填,走浏览器直连。
- 前后端一起跑(`npm run build && npm run dev:server`)时:访问 `http://127.0.0.1:8787`,在弹窗里存模型 —— 它落到 `server/data/models.json`,面板下拉里会出现在「服务端」那组。

假接口会把收到的请求记到 `tmp/mock-llm.log`,方便确认"文章被带上了""用的是哪个模型""密钥是谁加的"。

## 账号与数据存放

页头右上角是登录入口(所有页共用,弹窗在 `src/components/AuthDialog.tsx`)。邮箱 + 密码注册,密码用 scrypt 哈希(参数编进哈希串),登录态是服务端会话表里的一条 token(`lg_<用户id>_<随机>`),浏览器存 localStorage、请求带 `Authorization: Bearer`。退出登录即删会话,可失效;`GET /api/auth/me` 每次进页面校验一次。

MySQL 里四张表(`server/db.mjs` 启动时 `CREATE TABLE IF NOT EXISTS`,连不上后台每 5s 重试,站点照发):

| 表 | 存什么 |
| --- | --- |
| `users` | 邮箱(唯一)、scrypt 密码哈希、昵称 |
| `sessions` | 登录态 token → 用户 |
| `game_progress` | 闯关进度(JSON 列,一人一行) |
| `model_configs` | 按用户存的模型配置(含明文密钥,只服务端可见) |

连不上数据库时:静态站点、`/api/chat`、匿名模型配置全都照常;需要登录的接口回 503,`/api/health` 里 `db` 字段显示 `mysql` / `connecting` / `error`。

## 加一个知识点

1. **写正文**：在 `src/content/knowledge/<分类>/` 下新建 `<文件名>.md`，填好 frontmatter。文件名就是地址的最后一段(`/python/<文件名>/`)，所以要在全站唯一。
2. **画导图**：用 [flow-mindmap](https://github.com/xz333221/flow-mindmap) 画完，右键导出 JSON，存成 `public/mindmaps/<名字>.mindmap.json`，然后在 frontmatter 里写 `mindmap:`。
   - 节点文字尽量短(10 字以内)。面板是固定高度的，图越宽，自动缩放后字越小。
3. **加实践层**:给代码块加 `run` / `result` / `terminal`,或给 frontmatter 加 `quiz`,就能带上可运行、推演、模拟终端或练一练;语法见上文「实践层怎么写」。
   - 组件样式请用站内令牌(`var(--ink)` / `var(--line)` / `var(--accent)` 等)，这样深浅两套主题自动跟着变。
   - 动效记得在 `prefers-reduced-motion: reduce` 下关掉。
   - 参考现成的实现:`src/components/kb/` 下的 Playground / RunResult / Terminal,以及 `src/lib/sim/` 下的七个模拟器。
4. **补名词**：正文里凡是"上来就说它是什么"的词，先在 `src/data/glossary/` 对应分组的文件里补一条(两段解释都要写)，再把 id 填进这篇的 `terms:`。
   - 写 id 时打错字会让构建直接失败 —— 这是故意的，术语表漏一个词比页面静默少一节更容易发现。
   - 一个名词只写一次，多篇文章可以共用；`see` 指向最能讲清它的那篇。

## 加一个分类

改 `src/data/catalog.ts`：加一条记录，父分类用 `children` 带子分类。叶子分类会自动出现在导航、首页与路由里；`status: 'soon'` 的会置灰，`'hidden'` 的完全不出现。

## 加一个面试题方向

面试题不进分类树，单独挂在侧栏末尾(术语表、闯关游戏之后)，按方向分组。

1. **拆 JD**：在 `src/data/interview/<方向>/` 下建文件，把 JD 原文逐条抄进 `jd` 数组，再按主题拆成若干 `InterviewGroup`，每组的 `jd` 填它覆盖到第几条(从 1 起)。页顶的对照表就靠这个生成，漏了哪条一眼能看出来。
2. **写题**：每题三段都要写 —— `brief` 一句话答案(背诵用)、`answer` 展开讲解(markdown，理解用)、`followups` 可能的追问(抗压用)。`see` 填 `<分类>/<文件名>`，指向站内最能讲透这题的知识点。
3. **注册**：在 `src/data/interview/index.ts` 的 `interviewCategories` 里加一条，侧栏、首页卡片、路由与搜索索引会自动跟上。
   - `answer` 里的代码块走 `src/lib/markdown.ts`。marked 18 的 Parser 是同步的，异步高亮只能放在 `walkTokens` 里预算好，别在 renderer 里返回 Promise。

## 技术栈

| 项 | 选择 | 为什么 |
| --- | --- | --- |
| 站点框架 | Astro 7(static) | 一篇文章一页静态 HTML，正文不用等 JS |
| 知识地图 | flow-mindmap(Vue 3 island) | 现成的导图组件，`client:only="vue"` 挂载，只读预览模式 |
| 动手讲解 | 原生 HTML/CSS/JS(每个讲解一个 `.astro`) | 不引入框架，能继承站内令牌，浅色深色自动适配 |
| 正文名词标注 | Sätteri hast 插件(`src/lib/markdown-terms.ts`) | 构建期完成，产物直接是带链接的 HTML，不依赖客户端 JS |
| 落地页 `/about` | React island(早先那版) | 直接复用，只在这一页加载 |
| 账号 / 数据库 | Node 内置 crypto(scrypt)+ mysql2 | 不引 bcrypt/jsonwebtoken;会话落库可主动失效 |
| 样式 | Tailwind v4 + CSS 变量令牌 | 深浅两套主题共用一批语义变量 |
| 正文高亮 | Astro 内置 Shiki(双主题) | 代码块跟随主题切换 |

## 目录结构

```
astro.config.mjs            Astro 配置(集成、base、Shiki 双主题)
src/
  content.config.ts         内容集合定义(frontmatter 校验 + id 规则)
  content/knowledge/        正文 markdown,按分类分目录
  data/catalog.ts           分类树(顺序 / 状态 / 说明)
  data/resources.ts         各分类的站外权威资料索引
  data/game/                闯关题库(types / index / ai)
  data/interview/           面试题(types / index / frontend),按方向分目录
  lib/content.ts            取数据与拼地址的公共函数(含 withBase)
  lib/chat.ts               问答面板的配置、提示词与 SSE 流式读取
  lib/chat-models.ts        模型配置的存取 + 没部署中间件时的本地兜底后端
  lib/auth.ts               登录态:token 存取、/api/auth 封装、lg-auth 事件
  lib/game-sync.ts          闯关进度的云端存取与合并规则
  lib/softmax.ts            温度讲解用的计算,SSR 与浏览器共用
  demos/*.astro             动手讲解
  components/kb/            知识库界面(Sidebar / MindMapPanel / Toc / Breadcrumb …)
  components/chat/          常驻问答面板(React)+ 模型配置弹窗(Vue,内嵌 ai-model-form)
  components/game/          闯关游戏(React island)
  components/AuthButton.tsx 页头登录入口
  components/AuthDialog.tsx 登录/注册弹窗(全站一份,在 Base.astro)
  components/ui/, data/, lib/motion.ts, App.tsx   落地页那套(只在 /about 用)
  layouts/Base.astro        页面外壳(主题预置、颗粒层、跳转链接、登录弹窗)
  layouts/DocsLayout.astro  知识库外壳(头部、侧栏、页脚、问答面板)
  pages/                    路由:/、/[category]/、/[category]/[slug]/、/game、/glossary、/interview、/about、/404
  styles/global.css         设计令牌 + 全局基础样式
  styles/kb.css             知识库界面、正文排版与问答面板样式
  styles/game.css           闯关游戏界面
  styles/auth.css           登录/注册弹窗(直角双线框)
server/
  env.mjs                   入口第一个 import:把仓库根 .env 装进环境变量
  index.mjs                 Express 服务:静态站点 + /api/auth + /api/game + /api/chat + /api/ai-model
  db.mjs                    MySQL 连接池、建库建表、启动重试、DB_UNAVAILABLE
  auth.mjs                  scrypt 哈希、会话 token、requireAuth 中间件
  game.mjs                  闯关进度的服务端校验与合并
  chat.mjs                  问答接口(SSE 透传、限流、模型解析)
  store.mjs                 模型配置:全局落盘(0600)+ 按用户的 MySQL 表
deploy/
  liuguang-coding.service   systemd 单元示例(旧 Linux 机器,已下线,留档)
  nginx.conf.sample         coding.flowdash.cn 反代示例(SSE 关缓冲)
scripts/
  deploy-on-windows.ps1     现在的发布脚本:拉取 → 清缓存 → 构建 → 健康检查(Windows)
  deploy-on-server.sh       旧 Linux 发布脚本(依赖 bash + systemd,已下线,留档)
  mock-llm.mjs              假模型接口,本地验收
  check-live.mjs            线上/本地健康检查
  fetch-photos.mjs          拉落地页照片
public/mindmaps/            导图 JSON
public/photos/              落地页照片(来源见下)
```

## 设计约定

- **单一强调色**：全站只有琥珀色 `#e9a23b`。导图分支的多色来自 flow-mindmap 自带色板，属于图表本身。
- **圆角规则**：交互控件(按钮、输入、胶囊)一律 `rounded-full`；容器(卡片、图片、代码块、导图面板)一律 `18px`；行内代码 `6px`。
- **深浅两套主题**：默认深色(品牌基调)，页面加载前由 `Base.astro` 里的内联脚本定好，避免闪白；读者手动切过之后记在 `localStorage`。所有颜色都走语义令牌，组件里不写死色值。
- **动效必须有理由**：导图里的展开/缩放是交互本身，讲解里的位移与高亮用来指示"哪一行在动、哪个对象被改了"。`prefers-reduced-motion: reduce` 下全部关掉。

## 本地运行

```bash
npm install
npm run dev          # 只跑前端:http://localhost:4321
npm run build        # 构建站点到 dist/
npm run dev:server   # 只跑服务端:http://127.0.0.1:8787(先 build,否则没有静态站点)
npm run start        # 服务端:发 dist 静态站 + /api/* 接口
npm run check        # astro check:类型 + 模板检查
npm run lint         # oxlint
node scripts/mock-llm.mjs   # 假模型接口(监听 4399),本地验收用
```

前端与服务端分开跑时,在面板「设置」里把代理地址填成 `http://127.0.0.1:8787/api/chat`;
同源部署时用构建变量写死,读者什么都不用配。假接口会把收到的请求记到 `tmp/mock-llm.log`,方便确认"文章被带上了""用的是哪个模型"。

数据库连接信息放仓库根 `.env`(已 gitignore,见「账号与数据存放」);不配也能起服务,只是登录、云同步、按用户模型配置不可用,`/api/health` 的 `db` 字段会显示 `connecting`。

## 部署(coding.flowdash.cn)

一个 Node 进程同时负责两件事:发静态站点、发接口。nginx 只做反代。

```
coding.flowdash.cn ──nginx──> 127.0.0.1:8787  server/index.mjs
                                              ├── /*               站点(dist,带缓存头)
                                              ├── /api/auth/*      注册/登录/登出/me
                                              ├── /api/game/*      闯关进度(需登录)
                                              ├── POST /api/chat   问答,SSE 透传
                                              └── /api/ai-model/*  模型配置与预设
```

各路由归属:

| 路由 | 实现 | 说明 |
| --- | --- | --- |
| `POST /api/auth/register|login`、`POST /api/auth/logout`、`GET /api/auth/me` | `server/auth.mjs` | 邮箱 + scrypt 密码;会话 token 存 `sessions` 表,退出即删 |
| `GET/PUT /api/game/progress` | `server/auth.mjs` + `server/game.mjs` | 需登录;PUT 先按 `GameProgress` 形状校验再入库 |
| `POST /api/chat` | `server/chat.mjs` | 从模型仓库取端点与密钥去调模型,SSE 原样转发。**密钥不出服务端**;带来源白名单、每 IP 每小时限流(默认 60)、`max_tokens` 上限 |
| `POST/GET/DELETE /api/ai-model/models[/saved]` | `server/store.mjs` | 登录用户存 MySQL `model_configs`(按用户),匿名存全局落盘(`server/data/models.json`,权限 0600,已 gitignore),给浏览器只回掩码 |
| `GET /providers`、`GET /models?endpoint=`、`POST /test` | `ai-model-form/server` | 供应商预设、实时模型列表、连接测试,直接复用你那个中间件 |

首次部署(Windows,当前线上):

```powershell
git clone git@github.com:xz333221/liuguang-coding.git C:\workspace\github_workspace\liuguang-coding
cd C:\workspace\github_workspace\liuguang-coding
npm ci
copy .env.example .env      # 填 MySQL 连接;不配也能起,只是登录/云同步/用户模型不可用
npm run build
pm2 start server/index.mjs --name liuguang-coding   # 或直接 node server/index.mjs
```

nginx 侧只在 `conf/sites/coding.conf` 里反代到 `127.0.0.1:8787`,SSE 要关缓冲:

```nginx
location / {
  proxy_pass http://127.0.0.1:8787;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_buffering off;          # /api/chat 是 SSE,不关会攒着不发
  proxy_read_timeout 300s;
}
```

以后每次发布:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy-on-windows.ps1
```

这个脚本做六件事:检查工作区是否干净(dirty 就停下)→ `git pull --ff-only origin main` → 删掉 `node_modules\.astro\data-store.json`(不删的话 Astro 可能拿旧正文构建)→ `npm ci` → 带 `PUBLIC_CHAT_PROXY=/api/chat`、`PUBLIC_MODEL_API=/api/ai-model` 构建 → 请求 `/api/health`,服务没响应就先试 `pm2 restart`,再退到后台起 `node server/index.mjs`。日志落在 `logs\deploy-<时间戳>.log`。

常用开关:`-SkipInstall`(没改依赖时省三四分钟)、`-SkipBuild`、`-SkipHealth`、`-Port 8787`、`-AllowDirty`(带着本地改动发布)。`-AppDir` 不给时用脚本所在仓库。

> **旧 Linux 机器已下线**(2026-11)。`deploy/liuguang-coding.service`、`deploy/nginx.conf.sample` 与 `scripts/deploy-on-server.sh` 都依赖 systemd + bash,只作留档;在那台机器上跑会报 `'bash' 不是内部或外部命令`,第 4 步 `sudo systemctl restart` 也不存在。历史命令是 `APP_DIR=/opt/liuguang-coding bash scripts/deploy-on-server.sh`。

可选环境变量(Windows 上放仓库根 `.env`,不进仓库):

| 变量 | 用途 |
| --- | --- |
| `PORT` / `DATA_DIR` | 端口(默认 8787)、模型配置目录(默认 `server/data`) |
| `ALLOWED_ORIGIN` | 只有跨域部署才需要;同源留空 |
| `RATE_LIMIT` / `MAX_TOKENS` | 限流条数与单次回答上限 |
| `UPSTREAM_BASE_URL` / `UPSTREAM_API_KEY` / `DEFAULT_MODEL` | 仓库里一条模型都没有时的兜底 |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接(库默认 `liuguang_coding`,不存在会自动建)。本地和服务器都放仓库根 `.env`(模板见 `.env.example`,不进仓库) |

## 已知边界

- **问答要服务端在跑**:接口与站点同源,`/api/chat` 由 `server/index.mjs` 提供;纯静态托管(比如 GitHub Pages)只能用浏览器直连那一路,大多数官方接口会被 CORS 拦下。
- 模型配置存在服务器上(全局 `server/data/models.json` 或登录用户的 MySQL 行)或浏览器里,取决于你从哪条路径添加;**服务端那份含明文密钥,别提交、别备份到公开位置**。
- **登录态没有"记住我"之外的加固**:token 长期有效直到退出登录或删会话;没有双因素,没有密码找回(忘了密码目前只能重新注册一个邮箱)。会话表不会自动清理,量大之后需要定期删旧行。
- **搜索只覆盖知识文章**:索引按构建生成,包含标题、小节、标签、章节名、摘要、正文与代码标识符;术语表与闯关题库不在索引里。索引约 1 MB,第一次打开搜索面板时才拉取。
- **搜索是关键词匹配**:中文不做分词,多个关键词按「与」处理;同义词、拼音与错别字不会自动扩展。
- 知识文章目前 418 篇(前端 140、Java 93、Python 62、运维 63、大数据 40、AI 20、工程协作 9);产品设计 / UI 设计还是空的。
- **实践层目前是样板**:可运行 5 篇、Java 推演 10 篇、模拟终端 9 篇、可调模拟器 7 篇、练一练 20 篇;其余文章还是纯阅读,批量铺开是下一步。
- **运行结果、终端输出与推演快照都是示例,不在服务器上执行真实代码**:Java 的变量快照按代码手算;终端按完整命令字符串精确匹配回放,不模拟管道、通配符与真实 shell;顶部已标明「示例输出,以实际环境为准」。
- **模拟器是教学模型**:线程池不模拟任务完成回池,GC 用存活率近似可达性,事件循环是简化调度(未建模函数栈深度与 Node 阶段差异);用来理解机制,不用于复现线上数据。
- **Python Playground 依赖 CDN**:Pyodide 首次运行约 10 MB,断网时只有 Python 不可用,JS/HTML 不受影响。iframe 只有 `allow-scripts`,用户代码拿不到 localStorage/cookie(刻意的隔离)。
- 导图是构建前的静态 JSON,站内不能改图(要改用 flow-mindmap 编辑,再重新导出)。
- 站外资料是**人工挑选的索引**,不是自动抓取,也没有做链接存活检查。
- 手动切换主题/追加问答历史都只存本机浏览器,换设备不同步。
- `/about` 那版落地页用的课程、价格、学员信息都是演示数据,邮箱表单没有后端。
- 闯关游戏登录后进度同步到云端,不登录就只存在本机浏览器里;题库目前有 AI 应用开发、Python、Java、算法、工程实战五个。文章底部的「练一练」与游戏共用同一份错题本。

## 素材说明

`public/photos/` 下的照片来自 Unsplash(按 Unsplash License 免费使用)，只用在 `/about`，统一做了灰度加暖色双色调处理。品牌标记是自制几何图形。
