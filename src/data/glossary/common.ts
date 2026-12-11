import type { Term } from './types'

/**
 * 通用:不管写哪种语言都会碰到的底层概念。
 * 顺序是刻意的,从"最基本的三样东西"往下排。
 */
export const commonTerms: Term[] = [
  {
    id: 'object',
    term: '对象',
    en: 'object',
    group: 'common',
    plain:
      '程序里一个"有身份、有类型、有内容"的东西。数字 1、字符串 "hi"、一个列表、一个函数，全都是对象。',
    formal:
      '运行期存在的一块数据实体，带三个属性:身份（identity，创建后不变）、类型（type，决定它能参与哪些操作）、值（value，可能变也可能不变）。',
    related: ['identity', 'type', 'value'],
    source: { title: 'Python 语言参考 · 数据模型', url: 'https://docs.python.org/zh-cn/3/reference/datamodel.html' },
  },
  {
    id: 'identity',
    term: '身份',
    en: 'identity',
    group: 'common',
    plain:
      '问的是"是不是同一个东西"。两个人同名同姓长得还像，也可能是两个人 —— 身份管的就是这件事，跟内容像不像无关。',
    formal:
      '对象在内存中的唯一标识，在对象的整个存活期内保持不变。Python 里 id() 返回它、is 比较它;Java 里 == 对引用类型比较它。',
    misread: '以为身份和值是一回事。两个列表内容完全一样，值相等，但仍是两个对象、两个身份。',
    related: ['value', 'reference'],
  },
  {
    id: 'value',
    term: '值',
    en: 'value',
    group: 'common',
    linkable: false,
    plain: '问的是"内容一不一样"。两份内容相同的名单是同一个值，但可以是两张纸。',
    formal: '对象所承载的数据内容。值相等（== / equals）与身份相同（is）是两件独立的事。',
    related: ['identity', 'mutable-immutable'],
  },
  {
    id: 'type',
    term: '类型',
    en: 'type',
    group: 'common',
    linkable: false,
    plain: '这个东西属于哪一类，决定了它能干什么、不能干什么。列表能 append，数字不能。',
    formal: '决定对象支持哪些操作、如何解释其内存表示的元数据。对象一旦创建，类型不会改变。',
    related: ['object', 'mutable-immutable'],
  },
  {
    id: 'variable',
    term: '变量',
    en: 'variable',
    aliases: ['变量盒子'],
    group: 'common',
    plain:
      '一个名字，这个名字贴在某个对象上。赋值就是把这个名字挪到另一个对象上去，原来那个对象一点没动。',
    formal:
      '命名空间中的一个条目，其值为对某个对象的引用。重新赋值只改变这个条目的指向，不修改对象本身。',
    misread: '把变量想成"装东西的盒子"，于是以为 b = a 是"把 a 的内容倒进 b"，进而推不出"改 b 会影响 a"。',
    related: ['binding', 'reference', 'namespace'],
  },
  {
    id: 'binding',
    term: '绑定',
    en: 'binding',
    group: 'common',
    plain: '名字与对象之间的关联。a = [1, 2] 就是让名字 a 指向那个列表对象。',
    formal: '名字与实体之间的关联。绑定可以被重新建立（重新赋值），也可以被作用域限制可见范围。',
    related: ['variable', 'namespace'],
  },
  {
    id: 'reference',
    term: '引用',
    en: 'reference',
    group: 'common',
    plain: '指向对象的引用。复制引用后，两个名字仍指向同一个对象。',
    formal:
      '指向对象的间接值，通过它访问目标对象。复制引用不复制对象，因此经任一引用做的就地修改，对另一方都可见。',
    related: ['identity', 'in-place', 'pass-by-value'],
  },
  {
    id: 'namespace',
    term: '命名空间',
    en: 'namespace',
    group: 'common',
    plain: '名字的存放处。同一个名字出现在两个命名空间里，是两个互不干扰的名字，不会相互覆盖。',
    formal:
      '名字到对象的映射表。Python 里模块级名字在 globals()、函数内名字在 locals();Java 里包名承担类似的分隔作用。',
    related: ['binding', 'variable'],
  },
  {
    id: 'protocol',
    term: '协议',
    en: 'protocol',
    group: 'common',
    plain:
      '一套约定好的方法或行为。对象只要满足约定，就能被其他代码统一调用 —— 双方无需知道彼此的具体类型。',
    formal:
      '由一组方法或行为约定构成的接口规范。实现方满足约定即可被统一调用，调用方无需关心具体类型。Python 的迭代协议、Java 的 equals 约定都属于这一类。',
    related: ['syntax-sugar', 'iteration-protocol'],
  },
  {
    id: 'syntax-sugar',
    term: '语法糖',
    en: 'syntactic sugar',
    group: 'common',
    plain: '更简洁的书写形式。它不带来新能力，只是缩短常见写法，展开后等价于更基础的结构。',
    formal:
      '不引入新语义、只提供更简洁书写的语法形式，展开后等价于更基础的结构。例如 for x in xs 展开为 iter() / next() 循环。',
    misread: '以为语法糖背后有额外机制。它只是简写，理解展开后的形式就够了。',
    related: ['protocol', 'runtime'],
  },
  {
    id: 'runtime',
    term: '运行时',
    en: 'runtime',
    group: 'common',
    plain: '程序实际执行的那段时间，以及支撑执行的环境。很多问题只在运行时才暴露。',
    formal:
      '程序执行期间由语言实现提供的执行环境与支撑系统（内存管理、类型信息、标准库等）。与之相对的是编译期。',
    related: ['compile-time', 'garbage-collection'],
  },
  {
    id: 'source-code',
    term: '源码',
    en: 'source code',
    aliases: ['源代码'],
    group: 'common',
    plain:
      '人写的、还能改的那份文本，比如一个 .java 文件。它更接近写在纸上的菜谱，CPU 拿到手也不会照着做。',
    formal:
      '由人编写的程序文本，需经编译或解释后才成为可执行的表示。Java 里指 .java 文件，由 javac 翻译成字节码。',
    misread: '把源码当成"程序本身"。真正跑起来的是编译或解释之后的产物，源码是给人读、给人改的那一版。',
    related: ['compiler', 'bytecode', 'compile-time'],
  },
  {
    id: 'machine-code',
    term: '机器码',
    en: 'machine code',
    group: 'common',
    plain:
      'CPU 真正认识的一串二进制指令。同一段活儿，换成另一种 CPU，指令的编号可能就全变了。',
    formal:
      '可由处理器直接执行的二进制指令序列，编码与具体指令集架构（x86-64、ARM64 等）绑定，因此为一种平台编译的机器码不能在另一种平台直接运行。',
    misread: '以为 .class 就是机器码。.class 是字节码，JVM 还要解释或即时编译，才变成 CPU 能执行的机器码。',
    related: ['interpreter', 'compiler', 'bytecode', 'jit'],
  },
  {
    id: 'interpreter',
    term: '解释器',
    en: 'interpreter',
    group: 'common',
    plain:
      '一边读程序一边干活的程序。读到一行就执行一行，像有人照着菜谱现做，不提前把成品做出来。',
    formal:
      '逐条读取源码或字节码并立即执行的语言实现，不生成独立的目标文件。与编译器相对;JVM 的执行引擎里就包含一个字节码解释器。',
    misread: '把解释器和编译器当成两种语言的分界。Java 两个都用:先编译成字节码，再解释执行，热点代码还会即时编译。',
    related: ['compiler', 'bytecode', 'jvm'],
  },
  {
    id: 'compiler',
    term: '编译器',
    en: 'compiler',
    group: 'common',
    plain:
      '把一种写法翻译成另一种写法的程序。javac 干的就是把 .java 翻译成 .class 这件事。',
    formal:
      '把某种语言写成的程序翻译为另一种表示（目标代码、字节码或另一门语言）的程序。javac 将 Java 源码编译为 JVM 字节码。',
    related: ['source-code', 'bytecode', 'compile-time'],
  },
  {
    id: 'compile-time',
    term: '编译期与运行期',
    en: 'compile time / runtime',
    aliases: ['编译期', '运行期'],
    group: 'common',
    plain:
      '源码被翻译为目标代码的阶段叫编译期，程序实际执行的阶段叫运行期。同一句代码在两个阶段的结果可能不同，这是很多反直觉现象的来源。',
    formal:
      '编译期是源码被翻译为目标代码的阶段，常量折叠、类型检查在此发生;运行期是程序执行的阶段，变量取值、动态派发在此发生。',
    related: ['constant-folding', 'runtime'],
  },
  {
    id: 'constant-folding',
    term: '常量折叠',
    en: 'constant folding',
    group: 'common',
    plain:
      '编译器在编译期把能确定的表达式先计算好。写 "hel" + "lo"，编译产物里已经是 "hello" —— 与直接写 "hello" 等价。',
    formal:
      '编译期对由常量构成的表达式求值并替换为结果，属于常量传播的一种。折叠产生的是同一个常量对象，因此可能与运行期拼接的结果身份不同。',
    related: ['compile-time'],
  },
  {
    id: 'literal',
    term: '字面量',
    en: 'literal',
    group: 'common',
    plain: '代码里直接写出来的那个值。42、"hello"、[1, 2, 3] 都是字面量。',
    formal:
      '源码中直接表示固定值的记法。内容相同的字面量在不同语言里可能被复用（驻留）也可能每次新建，这直接决定了 == 的结果。',
    related: ['string-pool', 'constant-folding'],
  },
  {
    id: 'hashing',
    term: '哈希',
    en: 'hashing',
    group: 'common',
    plain:
      '把任意内容映射为一个固定长度的数字，用来快速定位。基本约定:内容相同，算出的数字必须相同。',
    formal:
      '把对象映射为固定长度整数（哈希值）的函数。约定:equals 相等则哈希值必须相等;不同对象哈希值相同称为哈希冲突，是允许的。',
    related: ['hash-table', 'hash-collision'],
  },
  {
    id: 'hash-table',
    term: '哈希表',
    en: 'hash table',
    aliases: ['散列表'],
    group: 'common',
    plain: '用哈希算出的位置直接定位元素，不必逐个遍历。平均情况下一次定位，因此查找很快。',
    formal:
      '通过哈希函数把键映射到桶的字典结构。平均查找 O(1)、最坏 O(n)，需要处理哈希冲突并在装载因子过高时扩容。',
    related: ['hashing', 'hash-collision', 'big-o'],
  },
  {
    id: 'stack-and-heap',
    term: '栈与堆',
    en: 'stack and heap',
    aliases: ['调用栈'],
    group: 'common',
    plain:
      '栈保存当前执行位置与局部变量，随函数调用自动分配与释放;堆存放创建的对象，由垃圾回收器管理。',
    formal:
      '栈是后进先出的调用帧区域，存放局部变量与返回地址，随调用自动分配释放;堆是动态内存区域，对象在此分配，由垃圾回收或手动释放管理。',
    related: ['call-stack', 'garbage-collection'],
  },
  {
    id: 'garbage-collection',
    term: '垃圾回收',
    en: 'garbage collection',
    aliases: ['GC'],
    group: 'common',
    plain: '不再被引用的对象，由运行时自动回收，不需要手动释放。',
    formal:
      '自动识别并回收不再可达的对象所占内存的机制。Python 用引用计数加循环检测，Java 用可达性分析。',
    related: ['reference-counting', 'stack-and-heap'],
  },
  {
    id: 'pass-by-value',
    term: '值传递与引用传递',
    en: 'pass-by-value / pass-by-reference',
    aliases: ['值传递', '引用传递'],
    group: 'common',
    plain:
      '函数调用时参数的传递方式:复制一份传入，还是把原对象直接传入。Python 和 Java 都是复制一份 —— 只不过复制的可能是指向对象的引用。',
    formal:
      '值传递复制实参的值，引用传递传递实参本身。Java 与 Python 均为值传递;对引用类型而言复制的是引用，所以被调方就地修改对象调用方看得见，重新绑定形参则看不见。',
    misread: '看到"函数里改了列表，外面也变了"就以为 Java / Python 是引用传递。修改的始终是对象，引用本身没有改变。',
    related: ['reference', 'in-place'],
  },
  {
    id: 'in-place',
    term: '就地修改',
    en: 'in-place',
    group: 'common',
    plain: '直接在原对象上修改，不创建新对象。因此持有该对象的其他引用也会看到变化。',
    formal:
      '在原对象上直接修改内容的操作，执行完对象还是原来那一个。这类方法通常返回 None / void，以免调用方误以为拿到了新对象。',
    related: ['reference', 'mutable-immutable'],
  },
  {
    id: 'sse',
    term: 'SSE',
    en: 'Server-Sent Events',
    aliases: ['服务器发送事件'],
    group: 'common',
    plain:
      '服务器单向把消息推给浏览器，走一条一直不结束的普通 HTTP 连接。浏览器只管收，服务端有新内容就往下写。',
    formal:
      'WHATWG HTML 规范里的服务器发送事件:客户端发起 GET 请求，服务端以 text/event-stream 持续返回事件流，浏览器按 data / event / id / retry 字段解析。',
    misread: '以为它和 WebSocket 一样能双向通信。SSE 只有服务端到客户端这一个方向。',
    related: ['protocol', 'event-source', 'websocket'],
    source: {
      title: 'MDN · 使用服务器发送事件',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events',
    },
  },
  {
    id: 'event-source',
    term: 'EventSource',
    en: 'EventSource',
    aliases: ['EventSource API'],
    group: 'common',
    plain:
      '浏览器自带的 SSE 客户端对象。new EventSource(url) 连上之后，服务器每推一条消息它就触发一次事件，连接断了会自己重连。',
    formal:
      'WHATWG HTML 定义的接口:以 GET 请求建立 text/event-stream 连接，把 data / event / id / retry 字段解析成事件;断线后按 retry 的间隔重连，并带上 Last-Event-ID。',
    misread:
      '以为它能发任意请求、也能双向通信。它只支持 GET、不能自定义请求头，而且只能收服务端的推送。',
    related: ['sse', 'websocket'],
    source: {
      title: 'MDN · EventSource',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/EventSource',
    },
  },
  {
    id: 'websocket',
    term: 'WebSocket',
    en: 'WebSocket',
    aliases: ['WebSocket 协议'],
    group: 'common',
    plain:
      '一次 HTTP 握手之后，这条连接升级成常开的通道，客户端和服务端随时都能互发消息。',
    formal:
      'RFC 6455 定义的协议:客户端用 HTTP Upgrade 请求升级，服务端返回 101 Switching Protocols 后改用帧(frame)格式传输，连接保持全双工。',
    misread: '以为它和 SSE 一样只是服务端单向推送。WebSocket 是双向的，两个方向都能主动发。',
    related: ['sse', 'protocol', 'event-source'],
    source: {
      title: 'RFC 6455 · WebSocket',
      url: 'https://www.rfc-editor.org/rfc/rfc6455',
    },
  },
  {
    id: 'api',
    term: 'API',
    en: 'Application Programming Interface',
    aliases: ['应用程序接口'],
    group: 'common',
    plain:
      '别人写好、你直接调用的一层接口。它规定"你能传什么、它会返回什么"，但把实现挡在门后 —— 门后怎么转你不用管。',
    formal:
      '一组预先定义、供调用方使用的接口约定:函数签名、请求与响应格式、错误码与调用约束。调用方依赖约定而不是实现，实现可以在不破坏约定的前提下替换。',
    misread: '把 API 等同于"HTTP 接口"。HTTP + JSON 只是常见的一种形态，库的函数、系统调用、语言层面的协议同样是 API。',
    related: ['protocol', 'rest', 'rpc'],
    source: {
      title: 'MDN · API',
      url: 'https://developer.mozilla.org/zh-CN/docs/Glossary/API',
    },
  },
  {
    id: 'url',
    term: 'URL',
    en: 'Uniform Resource Locator',
    aliases: ['统一资源定位符', '网址'],
    group: 'common',
    plain:
      '一个资源的"门牌号":协议、域名、端口、路径、查询参数拼在一起，告诉浏览器去哪找、拿什么。',
    formal:
      '统一资源定位符:按 scheme://host:port/path?query#fragment 的语法标识资源位置;WHATWG URL 标准规定了各部分的解析规则与百分号编码。',
    misread: '把 URL 和 URI 混为一谈。URI 是更宽的标识符概念，URL 是其中"能定位到位置"的那一类。',
    related: ['dns', 'http-2'],
  },
  {
    id: 'html',
    term: 'HTML',
    en: 'HyperText Markup Language',
    aliases: ['超文本标记语言'],
    group: 'common',
    plain:
      '网页的骨架语言:用一个个标签说明"这是标题、这是段落、这是链接"，浏览器照着搭出结构。',
    formal:
      'WHATWG 维护的超文本标记语言:以元素与属性描述文档结构与语义，浏览器解析成 DOM 树后再渲染。它管结构与语义，不管样式和行为。',
    misread: '以为 HTML 是编程语言。它没有变量、分支和循环，只是标记语言;页面逻辑要交给 JavaScript。',
    related: ['dom', 'css'],
    source: {
      title: 'MDN · HTML',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTML',
    },
  },
  {
    id: 'css',
    term: 'CSS',
    en: 'Cascading Style Sheets',
    aliases: ['层叠样式表'],
    group: 'common',
    plain:
      '给网页"化妆"的规则表:哪个元素什么颜色、多大字号、放在哪，一条条写清楚。',
    formal:
      '层叠样式表:由选择器与声明块组成的规则集合，按来源、优先级与书写顺序层叠出最终计算样式;现代布局主要靠 Flexbox 与 Grid。',
    misread:
      '以为 CSS 只是"配色"。层叠、继承、盒模型与包含块共同决定最终布局，改一个属性没生效，往往是优先级或包含块的问题。',
    related: ['html', 'dom'],
    source: {
      title: 'MDN · CSS',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/CSS',
    },
  },
  {
    id: 'dom',
    term: 'DOM',
    en: 'Document Object Model',
    aliases: ['文档对象模型'],
    group: 'common',
    plain:
      '浏览器把 HTML 变成的一棵节点树。每个标签、每段文字都是树上的节点，JavaScript 通过它读取和修改页面。',
    formal:
      'W3C / WHATWG 定义的编程接口:把文档表示为带层级的节点树，提供查询、遍历、修改节点的方法与事件模型。DOM 是内存中的对象模型，不是 HTML 源码本身。',
    misread:
      '以为改 DOM 就等于改 HTML 文件。DOM 只活在当前页面内存里，刷新后会按原始 HTML 重建;要改源码得落到服务端或构建产物。',
    related: ['html', 'css'],
    source: {
      title: 'MDN · Document Object Model',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Document_Object_Model',
    },
  },
  {
    id: 'json',
    term: 'JSON',
    en: 'JavaScript Object Notation',
    aliases: ['JavaScript 对象表示法'],
    group: 'common',
    plain:
      '一种人和机器都能读的文本格式，用 {}、[] 和键值对表示结构化数据。接口传参、配置文件里到处都是它。',
    formal:
      'RFC 8259 定义的轻量数据交换格式:只支持对象、数组、字符串、数字、布尔与 null 六种值;键必须用双引号，不允许注释与尾随逗号。',
    misread:
      '以为 JSON 就是 JavaScript 对象字面量。JSON 是它的子集:键必须双引号，不能有函数和 undefined，也不能写注释。',
    related: ['serialization'],
    source: {
      title: 'RFC 8259 · JSON',
      url: 'https://www.rfc-editor.org/rfc/rfc8259',
    },
  },
  {
    id: 'sql',
    term: 'SQL',
    en: 'Structured Query Language',
    aliases: ['结构化查询语言'],
    group: 'common',
    plain:
      '和关系数据库说话的语言:查什么、改什么、按什么条件，用一句声明讲清楚，数据库自己决定怎么执行。',
    formal:
      '关系数据库的声明式查询语言，标准由 ISO/IEC 9075 维护，分为 DDL、DML、DCL 等子集。它描述"要什么结果"，执行计划由优化器决定。',
    misread:
      '以为 SQL 各数据库完全通用。标准之外各家都有方言，分页、日期函数、窗口函数细节最容易在迁移时踩坑。',
    related: ['acid', 'orm', 'jdbc'],
  },
  {
    id: 'tcp',
    term: 'TCP',
    en: 'Transmission Control Protocol',
    aliases: ['传输控制协议'],
    group: 'common',
    plain:
      '互联网上"保证送到、按顺序到"的运输方式:丢了的包会重传，乱序的会排好，像一条可靠的管道。',
    formal:
      'RFC 9293 定义的面向连接传输层协议:三次握手建连，序号与确认保证有序可靠，滑动窗口做流量控制，拥塞控制调节发送速率。',
    misread:
      '以为 TCP 保证"消息边界"。它是字节流:一次 send 可能被拆成多段，多次 send 也可能粘在一起，应用层要自己定长度或分隔符。',
    related: ['http-2', 'tls'],
    source: {
      title: 'RFC 9293 · TCP',
      url: 'https://www.rfc-editor.org/rfc/rfc9293',
    },
  },
  {
    id: 'tls',
    term: 'TLS',
    en: 'Transport Layer Security',
    aliases: ['传输层安全'],
    group: 'common',
    plain:
      '给网络连接加一把只有双方能开的锁:密码、支付信息在传输路上被加密，中间人看到的是乱码。',
    formal:
      'IETF 定义的加密协议(当前主流 1.3):握手阶段用非对称算法协商密钥并验证证书，之后用对称加密传输数据并做完整性校验。HTTPS 就是 HTTP over TLS。',
    misread:
      '以为装了证书就等于"网站安全"。TLS 只保护传输过程;服务端被入侵、业务漏洞、证书配置错误都不在它的防护范围内。',
    related: ['http-2', 'dns'],
    source: {
      title: 'RFC 8446 · TLS 1.3',
      url: 'https://www.rfc-editor.org/rfc/rfc8446',
    },
  },
  {
    id: 'dns',
    term: 'DNS',
    en: 'Domain Name System',
    aliases: ['域名系统'],
    group: 'common',
    plain:
      '互联网的电话簿:把 example.com 这样的名字翻译成 IP 地址，浏览器才能找到服务器。',
    formal:
      '分布式的分层命名系统:从根、顶级域到权威服务器逐级查询，返回 A / AAAA / CNAME / MX 等记录，结果按 TTL 缓存。默认走 UDP 53 端口，响应过大或区域传送时改用 TCP。',
    misread:
      '以为 DNS 只做"域名变 IP"。它还承载邮件路由(MX)、别名(CNAME)、服务发现(SRV)与安全策略(TXT)等信息。',
    related: ['ttl', 'cdn'],
    source: {
      title: 'RFC 1035 · DNS',
      url: 'https://www.rfc-editor.org/rfc/rfc1035',
    },
  },
  {
    id: 'cdn',
    term: 'CDN',
    en: 'Content Delivery Network',
    aliases: ['内容分发网络'],
    group: 'common',
    plain:
      '把内容提前复制到离用户近的机房，用户从"隔壁"取，而不是每次都回源站。图片、视频、静态资源最常这么干。',
    formal:
      '由边缘节点与调度系统组成的内容分发网络:DNS 或 anycast 把请求导向较近节点，缓存命中直接返回，未命中回源;通过 TTL 与刷新接口控制一致性。',
    misread:
      '以为挂上 CDN 就一定更快。命中率低、回源慢、缓存键设计不当，都可能让它变成多绕一跳。',
    related: ['dns', 'ttl'],
    source: {
      title: 'MDN · CDN',
      url: 'https://developer.mozilla.org/en-US/docs/Glossary/CDN',
    },
  },
  {
    id: 'http-2',
    term: 'HTTP/2',
    en: 'HTTP/2',
    aliases: ['HTTP2'],
    group: 'common',
    plain:
      'HTTP 的第二代:在一条 TCP 连接上同时跑很多请求，头部压缩，服务端还能主动推资源，缓解 HTTP/1.1 的队头阻塞。',
    formal:
      'RFC 9113 定义的应用层协议:二进制分帧、多路复用、HPACK 头部压缩、流优先级与流量控制。它仍跑在 TCP 上，TCP 层的队头阻塞要靠 HTTP/3(QUIC)解决。',
    misread:
      '以为 HTTP/2 一定比 HTTP/1.1 快。它减少连接数与头部开销，但单请求延迟、后端处理与 TLS 握手仍占大头，小站点收益可能不明显。',
    related: ['tcp', 'tls'],
    source: {
      title: 'RFC 9113 · HTTP/2',
      url: 'https://www.rfc-editor.org/rfc/rfc9113',
    },
  },
  {
    id: 'cors',
    term: 'CORS',
    en: 'Cross-Origin Resource Sharing',
    aliases: ['跨源资源共享', '跨域'],
    group: 'common',
    plain:
      '浏览器的一条跨域放行规则:前端在 A 域名，想读 B 域名的接口，B 必须在响应里明确说"我允许 A 来读"。',
    formal:
      '基于 HTTP 头的浏览器安全机制:跨源请求时浏览器自动带上 Origin，服务端用 Access-Control-Allow-Origin / Methods / Headers 等响应;非简单请求先发 OPTIONS 预检。',
    misread:
      '以为 CORS 是服务端"拦截"了请求。请求通常已经到达服务端，是浏览器看到响应缺少放行头后，拒绝把结果交给页面脚本。',
    related: ['xss', 'csrf'],
    source: {
      title: 'MDN · 跨源资源共享(CORS)',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/CORS',
    },
  },
  {
    id: 'ssr',
    term: 'SSR',
    en: 'server-side rendering',
    aliases: ['服务端渲染'],
    group: 'common',
    plain:
      '页面先在服务器上拼好 HTML 再发给浏览器，用户更快看到内容;前端框架随后接手，让页面变得可交互。',
    formal:
      '服务端渲染:请求到达时由服务端执行组件树生成 HTML 响应，浏览器先渲染静态内容，再下载脚本完成 hydration(水合)绑定事件。',
    misread:
      '以为 SSR 就不需要 JavaScript。首屏 HTML 有了，但交互仍靠客户端脚本水合;水合失败，页面就只是"能看不能点"。',
    related: ['spa', 'html', 'dom'],
    source: {
      title: 'MDN · SSR',
      url: 'https://developer.mozilla.org/en-US/docs/Glossary/SSR',
    },
  },
  {
    id: 'spa',
    term: 'SPA',
    en: 'single-page application',
    aliases: ['单页应用'],
    group: 'common',
    plain:
      '整站只有一个 HTML 页面，点链接时由前端路由换掉内容，不再整页刷新，体验更像桌面应用。',
    formal:
      '单页应用:首次加载后由客户端路由接管导航，通过 History API 或 hash 切换视图，数据走异步请求;代价是首屏与 SEO 需要额外处理(SSR / 预渲染)。',
    misread:
      '以为 SPA 就是"不刷新页面"。不刷新只是表象，关键是路由、状态与数据加载都由客户端负责，服务端只提供静态文件与接口。',
    related: ['ssr', 'dom'],
    source: {
      title: 'MDN · SPA',
      url: 'https://developer.mozilla.org/en-US/docs/Glossary/SPA',
    },
  },
  {
    id: 'ci',
    term: 'CI',
    en: 'Continuous Integration',
    aliases: ['持续集成'],
    group: 'common',
    plain:
      '每次提交都自动跑一遍构建和测试，让"能不能合进去"在几分钟内就有答案，而不是等发布前才发现坏了。',
    formal:
      '持续集成实践:成员频繁把改动合入主干，每次合入由流水线自动完成构建、静态检查与测试，失败立即反馈;常与持续交付/部署(CD)连用。',
    misread:
      '以为 CI 就是"有个流水线"。没有频繁合入、没有快速反馈、测试长期红灯，流水线只是把问题往后推。',
    source: {
      title: 'Martin Fowler · Continuous Integration',
      url: 'https://martinfowler.com/articles/continuousIntegration.html',
    },
  },
  {
    id: 'typescript',
    term: 'TypeScript',
    en: 'TypeScript',
    aliases: ['TS'],
    group: 'common',
    plain:
      '给 JavaScript 加了一层类型检查的语言:写代码时就告诉你参数传错了，编译后仍然是普通 JavaScript。',
    formal:
      'Microsoft 开发的开源语言:JavaScript 的超集，增加静态类型、接口、泛型等语法，经 tsc 或打包器转译(类型擦除)后运行在 JS 引擎上。',
    misread:
      '以为类型检查能保证运行时正确。类型只覆盖编译期能证明的部分，any、类型断言和外部数据仍可能在运行时出错。',
    source: {
      title: 'TypeScript 手册 · TypeScript for JavaScript Programmers',
      url: 'https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html',
    },
  },
  {
    id: 'ide',
    term: 'IDE',
    en: 'Integrated Development Environment',
    aliases: ['集成开发环境'],
    group: 'common',
    plain:
      '把写代码、跳转、补全、调试、跑测试塞进同一个窗口的工具，省得在编辑器和命令行之间来回切。',
    formal:
      '集成开发环境:编辑器、语言服务(补全 / 跳转 / 诊断)、构建与调试器集成在同一界面;与"编辑器 + 插件"的边界正越来越模糊。',
    misread:
      '以为 IDE 越重越好。工具的价值在反馈速度和项目适配，轻量编辑器配好语言服务，很多场景比全量 IDE 更顺手。',
    related: ['compiler'],
  },
  {
    id: 'orm',
    term: 'ORM',
    en: 'Object-Relational Mapping',
    aliases: ['对象关系映射'],
    group: 'common',
    plain:
      '在对象和数据库表之间做翻译:类对应表、对象对应行，让你用写代码的方式增删改查，而不是手拼 SQL。',
    formal:
      '对象关系映射:把关系模型中的表、行、外键映射为类、实例与关联，提供查询与持久化 API;代价是复杂查询、N+1 与懒加载等行为需要额外理解。',
    misread:
      '以为用了 ORM 就不用懂 SQL。它最终仍会生成 SQL，索引、连接与执行计划决定性能，出问题时必须能看懂它发了什么。',
    related: ['sql', 'jdbc'],
    source: {
      title: 'Martin Fowler · OrmHate',
      url: 'https://martinfowler.com/bliki/OrmHate.html',
    },
  },
  {
    id: 'xss',
    term: 'XSS',
    en: 'Cross-Site Scripting',
    aliases: ['跨站脚本'],
    group: 'common',
    plain:
      '攻击者把一段脚本塞进你的页面，别的用户一打开就替攻击者执行了:偷 cookie、改页面、冒用身份都可能。',
    formal:
      '跨站脚本攻击:应用把不可信输入当 HTML / JS 输出，导致脚本在受害者浏览器、站点的源下执行。分存储型、反射型与 DOM 型，防御以按上下文输出编码、CSP 与 HttpOnly 为主。',
    misread:
      '以为过滤 <script> 就够了。事件属性、URL 里的 javascript:、DOM 拼接、SVG 都能执行脚本;要按输出上下文编码，而不是靠黑名单。',
    related: ['csrf', 'cors'],
    source: {
      title: 'OWASP · Cross Site Scripting (XSS)',
      url: 'https://owasp.org/www-community/attacks/xss/',
    },
  },
  {
    id: 'csrf',
    term: 'CSRF',
    en: 'Cross-Site Request Forgery',
    aliases: ['跨站请求伪造'],
    group: 'common',
    plain:
      '用户已经登录了 A 站，攻击者在 B 站偷偷发起一个指向 A 站的请求，浏览器自动带上 A 的 cookie，A 就以为是用户本人操作。',
    formal:
      '跨站请求伪造:攻击者诱导已认证用户的浏览器向目标站点发送状态变更请求，利用浏览器自动附带凭据的特性冒用身份。防御包括 SameSite Cookie、CSRF Token 与校验 Origin。',
    misread:
      '以为 CSRF 能读到响应数据。它通常只借用户的身份"发请求"，读不到跨源响应;能读数据的是 XSS 或 CORS 配置错误。',
    related: ['xss', 'cors'],
    source: {
      title: 'OWASP · Cross Site Request Forgery',
      url: 'https://owasp.org/www-community/attacks/csrf',
    },
  },
  {
    id: 'jwt',
    term: 'JWT',
    en: 'JSON Web Token',
    aliases: ['JSON Web Token'],
    group: 'common',
    plain:
      '一张带签名的通行证:把用户身份和过期时间写进 JSON，服务端签个名，之后客户端每次出示，服务端验签即可，不用每次查 session。',
    formal:
      'RFC 7519 定义的令牌格式:由 header.payload.signature 三段 Base64URL 组成，签名保证未被篡改;payload 只是 Base64 编码，默认可被解码，不能放敏感信息。',
    misread:
      '以为 JWT 是加密的。签名只防篡改、不防窥探;要保密得用 JWE，并且必须校验 alg、exp 与签发方，别接受 none。',
    source: {
      title: 'RFC 7519 · JWT',
      url: 'https://www.rfc-editor.org/rfc/rfc7519',
    },
  },
  {
    id: 'rest',
    term: 'REST',
    en: 'representational state transfer',
    aliases: ['RESTful', '表述性状态转移'],
    group: 'common',
    plain:
      '一种用 HTTP 的姿势来设计接口的风格:用 URL 表示资源，用 GET / POST / PUT / DELETE 表示动作，服务端不保存客户端状态。',
    formal:
      'Fielding 提出的分布式系统架构风格:以资源为中心，统一接口(方法语义、自描述消息、HATEOAS)，无状态交互，可缓存、可分层;满足这些约束的接口才叫 RESTful。',
    misread:
      '以为"URL 里带名词 + 返回 JSON"就是 REST。方法语义、状态码、无状态与缓存约束才是核心，很多所谓 REST API 实际只是 RPC over HTTP。',
    related: ['api', 'rpc', 'json'],
    source: {
      title: 'Fielding · Architectural Styles and the Design of Network-based Software Architectures',
      url: 'https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm',
    },
  },
  {
    id: 'rpc',
    term: 'RPC',
    en: 'Remote Procedure Call',
    aliases: ['远程过程调用'],
    group: 'common',
    plain:
      '像调用本地函数一样调用另一台机器上的函数:客户端拿到一个假的本地函数，一调用就把参数打包发过去，等结果回来。',
    formal:
      '远程过程调用:把跨进程、跨主机的调用封装成本地调用形式，负责序列化、传输、超时与错误映射。gRPC、Thrift、Dubbo 都属于这一族，与资源风格的 REST 相对。',
    misread:
      '以为 RPC 一定比 REST 快。性能取决于序列化、连接复用与网络往返;RPC 的代价是耦合更紧，跨语言与调试门槛更高。',
    related: ['rest', 'api'],
  },
  {
    id: 'acid',
    term: 'ACID',
    en: 'Atomicity, Consistency, Isolation, Durability',
    group: 'common',
    plain:
      '事务的四条底线:要么全做要么全不做、数据始终合法、并发之间互不干扰、提交后断电也不丢。',
    formal:
      '事务的四个保证:原子性(全有或全无)、一致性(约束在事务前后成立)、隔离性(并发事务的可串行化程度由隔离级别决定)、持久性(提交后落盘)。',
    misread:
      '以为 ACID 等于"强一致分布式"。单机事务满足 ACID，不代表多副本系统全局强一致;跨库、跨服务还要额外的一致性方案。',
    related: ['sql'],
  },
  {
    id: 'hdfs',
    term: 'HDFS',
    en: 'Hadoop Distributed File System',
    aliases: ['Hadoop 分布式文件系统'],
    group: 'common',
    plain:
      'Hadoop 的大硬盘:把文件切成块分散存到多台机器上，一台坏了还有副本，适合一次写、多次读的大文件。',
    formal:
      'Hadoop 分布式文件系统:主从架构，NameNode 管理元数据，DataNode 存数据块(默认 128 MB、三副本);为顺序读写与大吞吐优化，不适合大量小文件和低延迟随机写。',
    misread:
      '以为 HDFS 能当普通文件系统用。它不支持随意修改文件中间内容，小文件会压垮 NameNode 元数据，低延迟场景应换对象存储或本地盘。',
    source: {
      title: 'Hadoop · HDFS Architecture',
      url: 'https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html',
    },
  },
  {
    id: 'qps',
    term: 'QPS',
    en: 'Queries Per Second',
    aliases: ['每秒查询数'],
    group: 'common',
    plain: '每秒能处理多少个请求，衡量系统吞吐的常用尺子。',
    formal:
      '每秒查询数:单位时间内完成的请求数量。与并发数、平均延迟满足 Little 定律的近似关系:并发 ≈ QPS × 平均延迟，所以 QPS 高不代表单请求快。',
    misread:
      '把 QPS 和并发数混为一谈。QPS 是速率的"流量"，并发是同时在处理的数量;用 QPS 估容量必须一起看延迟分布。',
    related: ['observability'],
  },
  {
    id: 'ttl',
    term: 'TTL',
    en: 'Time To Live',
    aliases: ['生存时间', '过期时间'],
    group: 'common',
    plain:
      '一份缓存或一条 DNS 记录还能活多久。时间一到就作废，下次要重新取或重新解析。',
    formal:
      '生存时间:DNS 记录中由权威服务器给出的缓存秒数(RFC 2181)，也是缓存系统里键的过期时长;设得长命中率高但更新慢，设得短则相反。',
    misread:
      '以为 TTL 越短越实时。每次过期都会回源，短 TTL 会把流量放大到源站，还可能因为解析抖动带来额外延迟。',
    related: ['dns', 'cdn'],
    source: {
      title: 'RFC 2181 · Clarifications to the DNS Specification',
      url: 'https://www.rfc-editor.org/rfc/rfc2181',
    },
  },
  {
    id: 'utf-8',
    term: 'UTF-8',
    en: 'UTF-8',
    aliases: ['UTF8', 'UTF'],
    group: 'common',
    plain:
      '把 Unicode 字符编号变成字节的一种编码:英文占 1 字节、中文通常 3 字节，并且和 ASCII 完全兼容。',
    formal:
      'RFC 3629 定义的可变长 Unicode 编码:用 1–4 字节表示一个码点，ASCII 范围保持单字节;是 Web 与多数系统的默认文本编码。',
    misread:
      '以为"UTF-8 中文就是 2 字节"。UTF-8 里常用汉字一般是 3 字节，2 字节是 GBK 之类的特点。',
    related: ['json'],
    source: {
      title: 'RFC 3629 · UTF-8',
      url: 'https://www.rfc-editor.org/rfc/rfc3629',
    },
  },
  {
    id: 'utc',
    term: 'UTC',
    en: 'Coordinated Universal Time',
    aliases: ['协调世界时'],
    group: 'common',
    plain:
      '全世界共用的时间基准，比北京时间晚 8 小时。它不带时区、不带夏令时，用来在系统之间对齐时间最省事。',
    formal:
      '协调世界时:以原子时为基础、通过闰秒与地球自转对齐的时间标准，偏移写作 UTC±00:00;它本身不是时区，但常被当作零时区时间使用。',
    misread:
      '把 UTC 和 GMT 当成完全等同。日常精度下两者一致，但 UTC 是原子时标准，GMT 是基于天文观测的时区名;存储时间应统一存 UTC，展示时再按用户时区换算。',
    related: ['timezone'],
  },
]
