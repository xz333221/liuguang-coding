---
title: 排查命令与常用参数
summary: '线上 JVM 出问题时，先按症状选工具：jps 找进程，jstack 看线程与锁，jstat 看 GC 趋势，jmap 与 jcmd 取堆信息与 dump。本文说明每条命令能回答什么问题、输出怎么读，以及线上必配的 OOM dump 与 GC 日志参数。'
category: java
node: java-jvm-tools
order: 64
level: 深入
tags: [jstack, jmap, jstat, jcmd, Arthas, OOM, 排查]
updated: 2026-12-21
mindmap: java-jvm-tools.mindmap.json
terms: ["garbage-collection", "runtime"]
sources:
  - title: Oracle JDK · Troubleshooting Guide（监控与排查工具）
    url: https://docs.oracle.com/en/java/javase/21/troubleshoot/
    note: jps/jstack/jmap/jstat/jinfo 的官方用法。
  - title: Arthas 官方文档
    url: https://arthas.aliyun.com/doc/
    note: 在线诊断 dashboard/thread/trace/watch 的参照。
---

CPU 飙高、内存持续上涨、线程卡死或接口变慢时，应用日志往往看不出原因，需要直接观察 JVM 内部状态。JDK 自带的排查工具分工很明确：先找到进程，再看线程、堆或 GC，每一步都回答一个具体问题。关键不是命令写法，而是读懂每种输出在说什么。

```mermaid
flowchart LR
  A["jps 找进程 pid"] --> B["jstack 线程栈"]
  A --> C["jstat GC 统计"]
  A --> D["jmap / jcmd 堆与 dump"]
  A --> E["jinfo 参数"]
  B --> F["CPU 高 / 死锁 / 阻塞"]
  C --> G["判断 GC 压力与泄漏"]
  D --> H["MAT 分析 dump"]
  I["Arthas"] --> J["dashboard / thread / trace / watch"]
```

## jps：先拿到进程号

```bash
jps -l        # 列出 Java 进程的 pid 与主类或 jar 路径
jps -v        # 同时打印传给 JVM 的启动参数
```

后续所有工具都要以 pid 为目标。`jps` 只列出当前用户的 Java 进程；进程属于其他用户或处在容器独立 PID 命名空间时看不到，需要换到对应用户或进入容器执行。

## 线程问题：jstack 与线程状态

`jstack` 打印某个时刻所有线程的调用栈，排查 CPU 高、死锁与请求卡住都从它开始：

```bash
jstack <pid>           # 打印所有线程栈
jstack -l <pid>        # 附加锁信息（ownable synchronizers 与等待的锁）
```

**CPU 飙高**时，需要找到具体是哪条线程在消耗 CPU：

```bash
top -Hp 12345                    # 找到占用最高的线程，记下它的操作系统 tid
printf '%x\n' 12378              # 把 tid 转成十六进制，得到 0x3062
jstack -l 12345 | grep -A 25 'nid=0x3062'
```

`jstack` 输出里的 `nid` 是十六进制的线程号，和 `top -Hp` 看到的十进制 tid 对得上才能定位到栈。这样就能看到是业务循环、正则回溯还是 GC 线程在烧 CPU。

**死锁与阻塞**看线程状态：

- `BLOCKED`：等待获取 `synchronized` 监视器锁，堆栈里会显示等待哪个对象，持有者是谁；
- `WAITING` / `TIMED_WAITING`：调用 `wait()`、`park()`、`sleep()` 等主动等待，要结合堆栈看它在等什么；
- 死锁：`jstack -l` 末尾会直接打印 `Found one Java-level deadlock` 及涉及的线程与锁。

需要注意，`jstack` 能发现的只是 JVM 层面的锁死锁；等待数据库连接、HTTP 响应、Redis 锁导致的线程堆积，线程状态同样是 `WAITING` 或 `TIMED_WAITING`，要回到堆栈里看它停在哪个客户端调用上。

新版本 JDK 也可以用 `jcmd <pid> Thread.print`，内容与 `jstack` 等价。

## GC 与内存趋势：jstat

`jstat` 按固定间隔打印 GC 统计，适合观察趋势而不是抓某一瞬间：

```bash
jstat -gcutil <pid> 1000 10    # 每 1000ms 打印一次，共 10 次
```

输出各列的含义：

| 列 | 含义 |
| --- | --- |
| `S0`、`S1`、`E`、`O`、`M` | 两个 Survivor、Eden、Old、Metaspace 的当前使用百分比 |
| `YGC`、`YGCT` | 从进程启动至今的 Young GC 次数与累计耗时（秒） |
| `FGC`、`FGCT` | Full GC 次数与累计耗时（秒） |
| `GCT` | 所有 GC 的累计耗时 |

读法是看**变化趋势**：`FGC` 持续增长说明 Full GC 频繁；如果每次 Full GC 后 `O`（老年代使用率）仍然居高不下，多半是对象晋升太快或存在内存泄漏；`YGCT` 与 `GCT` 的比例过高，说明分配速率快、GC 吃掉了大量 CPU。单看某一行的使用率没有太大意义，因为对象本来就是边分配边回收的。

## 堆与对象：jmap、jcmd

怀疑内存占用异常时，先看堆里到底有哪些对象：

```bash
jmap -heap <pid>                       # 堆各分区大小与使用情况概览
jmap -histo <pid> | head -20           # 对象直方图，按占用字节排序取前几
jmap -histo:live <pid>                 # 只统计存活对象，会先触发一次 Full GC
jmap -dump:live,format=b,file=heap.hprof <pid>   # 导出存活对象堆快照
```

`jmap -histo:live` 和 `-dump` 都会触发 Full GC 并短暂停应用，堆越大停顿越久、dump 文件越大（可能等于整个堆的大小）。线上执行前先确认磁盘余量、挑低峰期，优先用不触发 GC 的 `jmap -histo` 看个大概。`jcmd` 提供了等价且更统一的入口：

```bash
jcmd <pid> GC.heap_info
jcmd <pid> GC.class_histogram
jcmd <pid> GC.heap_dump /data/dump/heap.hprof
```

拿到的 `.hprof` 文件用 MAT（Eclipse Memory Analyzer）分析。常用的三个视图是：**Histogram** 看哪类对象占用最多字节；**Dominator Tree** 找支配树里保留内存最大的对象，判断谁真正占着内存；**Leak Suspects / Path to GC Roots** 沿着引用链找到是哪个集合或类加载器一直持有对象。只盯着对象数量多没用，要看谁阻止了它们被回收。

## 查看与修改参数：jinfo

```bash
jinfo -flags <pid>               # 当前实际生效的 JVM 参数
jinfo -sysprops <pid>            # 系统属性
jcmd <pid> VM.flags -all         # 全部参数（含默认值与实验性参数）
```

排查前先确认进程实际用了哪些参数，比对着启动脚本猜要可靠（可能有多层启动脚本或环境变量覆盖）。少数标志支持在运行中动态修改，例如 `jinfo -flag +HeapDumpOnOutOfMemoryError <pid>`；是否可改取决于该标志在 JVM 中是否标记为 manageable，改不生效时以重启后的启动参数为准，不要把动态修改当成常规操作。

## 线上必备的启动参数

要想出事之后有材料可分析，dump 和 GC 日志必须提前打开：

```text
-Xms2g -Xmx2g
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/data/dump/
-Xlog:gc*:file=/data/log/gc.log:time,uptime,level,tags:filecount=5,filesize=20m
```

- `-Xms` 与 `-Xmx` 设为相同，避免运行期反复扩缩堆造成抖动；
- `HeapDumpOnOutOfMemoryError` 在 OOM 发生时自动导出堆快照，配合 `HeapDumpPath` 指定有足够空间的目录；没有它，OOM 之后进程重启，现场就没了；
- `-Xlog:gc*` 是 JDK 9 起的统一日志参数，输出时间、运行时长、级别与标签，并按 20 MB 一个文件轮转保留 5 个；JDK 8 使用 `-XX:+PrintGCDetails -XX:+PrintGCDateStamps -Xloggc:/data/log/gc.log` 并配合外部轮转；
- 容器里运行时，JVM 默认可能按宿主机内存计算堆上限，要显式设 `-Xmx` 或使用 `-XX:MaxRAMPercentage`，并确保堆加上元空间、线程栈、直接内存后不超出容器 limit。

## Arthas：不停机的在线诊断

Arthas 通过 attach 到运行中的 JVM 提供交互式诊断，适合不方便重启、需要反复观察的场景。常用命令：

```bash
arthas-boot.jar          # 启动后选择进程；或 java -jar arthas-boot.jar <pid>
```

- `dashboard`：线程、内存、GC、运行时概览；
- `thread -n 3`：最忙的三个线程及其栈；`thread -b`：找阻塞其他线程的线程；
- `trace com.example.OrderService create`：查看方法调用链上每个节点的耗时；
- `watch com.example.OrderService create '{params, returnObj, throwExp}'`：观察入参、返回值与异常；
- `jad com.example.OrderService`：反编译已加载的类，确认线上跑的到底是不是以为的那版代码。

Arthas 的增强会在内存里修改字节码，对性能有少量影响；生产使用应限制访问权限，观察完用 `stop` 退出，避免长期挂着。

## 按症状选工具

| 症状 | 第一步 | 接着看 |
| --- | --- | --- |
| CPU 持续很高 | `top -Hp <pid>` 找 tid，转十六进制查 `jstack` | 业务热点栈、Arthas `thread -n` |
| 内存持续上涨 / OOM | `jstat -gcutil` 看老年代与 Full GC 趋势 | `jmap -histo`，确认泄漏后低峰期 dump + MAT |
| 接口无响应、线程堆积 | `jstack -l` 看 BLOCKED / 死锁 / 卡住的位置 | 连接池、下游依赖、Arthas `trace` |
| GC 次数或停顿异常 | `jstat` 与 GC 日志对照时间轴 | 调堆大小与收集器，或排查对象晋升与泄漏 |
| 怀疑参数不对或行为不符预期 | `jinfo -flags`、`jcmd VM.flags` | 对照启动脚本、配置中心与环境变量 |

## 常见问题

- **`jstack` 里的 nid 对不上 tid**：`nid` 是十六进制，先 `printf '%x\n'` 转换。
- **`jmap -histo:live` 导致接口抖动**：它会触发 Full GC；线上先用不带 `live` 的 `-histo`，dump 放在低峰期。
- **OOM 之后什么线索都没留下**：没有配 `HeapDumpOnOutOfMemoryError`，也没有 GC 日志；要提前打开。
- **GC 日志无限增长**：JDK 9+ 用 `filecount` 与 `filesize` 轮转，JDK 8 交给 logrotate。
- **线程 WAITING 以为是 JVM 锁死锁**：线程可能在等数据库或下游，顺着堆栈看它停在哪个调用。
- **`jps` 看不到进程**：进程属于其他用户或运行在独立容器里，用 `ps -ef | grep java` 或进入容器查。

## 要点

- 排查顺序是先定症状再选工具：进程用 jps，线程用 jstack，GC 趋势用 jstat，堆与对象用 jmap/jcmd；
- CPU 高的关键是把 tid 转成十六进制匹配 jstack 的 nid；
- 死锁只在 JVM 锁层面能被 jstack 直接发现，等下游的表现是普通 WAITING 栈；
- `jstat` 看趋势不看单行：FGC 持续增长且 Full GC 后老年代不降，多为泄漏或晋升过快；
- dump 与 `-histo:live` 会触发 STW，线上操作要评估影响；MAT 看支配树与 GC Roots 引用链；
- OOM 自动 dump 与轮转的 GC 日志要提前配置，否则事后无材料可查。

本篇是 JVM 章的最后一篇。下一章进入工程化与构建：从 Maven 与 pom.xml 开始，看依赖、构建与测试如何串起来。
