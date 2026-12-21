---
title: 文本处理：grep、sed 与 awk
summary: 'grep 决定哪些行留下，sed 按规则改写流，awk 把每行拆成字段再做计算。本文从三者的数据处理模型讲起，配以日志处理中的常见需求，说明 find 与 xargs 为何要用 NUL 分隔，以及什么时候该换成 jq 或 Python。'
category: ops
node: ops-shell-text
order: 2
level: 入门
tags: [Shell, grep, sed, awk, find, jq]
updated: 2026-12-21
terms: []
sources:
  - title: Linux man-pages · grep(1)
    url: https://man7.org/linux/man-pages/man1/grep.1.html
    note: 正则类型、上下文与计数等参数的定义。
  - title: Linux man-pages · sed(1)
    url: https://man7.org/linux/man-pages/man1/sed.1.html
    note: 替换、删除、地址范围与 -i 原地修改。
  - title: GNU Awk User's Guide
    url: https://www.gnu.org/software/gawk/manual/
    note: 字段、NR 与 NF、关联数组与 printf 的完整说明。
  - title: Linux man-pages · find(1)
    url: https://man7.org/linux/man-pages/man1/find.1.html
    note: 时间、大小、权限条件与 -print0、-exec 的行为。
  - title: jq Manual
    url: https://jqlang.org/manual/
    note: 路径、select、管道与输出格式。
---

日志和配置的处理大多落在 grep、sed、awk 三个工具上。三者的数据模型不同：grep 决定哪些行留下，sed 对每一行做规则改写，awk 把行拆成字段再做计算。先看问题落在「行」「文本片段」还是「列」上，再决定用谁。

## grep：按行筛选

grep 逐行读取输入，输出匹配的行。默认用基本正则（BRE），`+`、`?`、`|`、`()` 要写成 `\+`、`\?`、`\|`、`\(\)` 才有特殊含义；加 `-E` 切到扩展正则（ERE），写法和多数语言里的正则一致。

```bash
grep -n 'ERROR' app.log                      # 带行号
grep -c ' 500 ' access.log                   # 只数匹配行数
grep -A 5 'Exception' app.log                # 匹配行及其后 5 行，看堆栈
grep -B 3 -A 3 'timeout' app.log             # 前后各带 3 行上下文
grep -v '^#' /etc/nginx/nginx.conf           # 反选：去掉注释行
grep -r --include='*.conf' 'listen' /etc/nginx/   # 递归目录，只看指定后缀
grep -F 'a.b' file                           # 按字面字符串查找，不当正则
grep -w 'id' file                            # 整词匹配，不命中 uuid
grep -oE '"[0-9]+ms"' app.log | sort | uniq -c | sort -rn | head   # 只输出匹配片段再做分布
```

几个容易踩的点：

- 正则里的 `.` 匹配任意字符，找文件名 `app.log` 要写 `'app\.log'`，或者直接用 `-F 'app.log'` 按字面找。
- `-c` 数的是匹配的**行数**。一行里出现多次也只算一行；要数出现次数，用 `grep -o ... | wc -l`。
- 没有匹配时 grep 的退出码是 1，这不算执行出错，但在 `set -e` 脚本里会让脚本退出。判断「有没有」用 `if grep -q ...; then`，或接 `|| true`。
- 模式以 `-` 开头时会被当成选项，用 `-e '-foo'` 或 `--` 隔开。

## sed：按规则改写流

sed 也是逐行读入，对命中的行执行命令，默认把结果打印出来。它的核心结构是「地址 + 命令」：地址选出要处理的行，命令决定怎么改。最常用的是替换 `s`、删除 `d`、打印 `p`。

```bash
sed 's/127.0.0.1/0.0.0.0/' app.conf          # 每行第一处替换，输出到屏幕
sed 's/old/new/g' file                       # 每行全部替换
sed 's/old/new/2' file                       # 每行只换第二处
sed -n '5,10p' file                          # 只打印第 5 到 10 行
sed '/^#/d' file                             # 删掉注释行
sed '/BEGIN/,/END/d' file                    # 删掉两个标记之间的整段
sed -E 's/([0-9]+)\.log/\1.txt/' file        # 扩展正则分组，\1 引用第一组
```

地址可以是行号（`5`、`$` 表示最后一行）、正则（`/^#/`）或范围（`1,10`、`/BEGIN/,/END/`）；地址后面加 `!` 表示取反，例如 `sed '/^#/!d'` 只保留非注释行。

最后那个例子用 `-E` 打开扩展正则，`(...)` 才能作为分组，替换里的 `\1` 引用第一组捕获的内容。不加 `-E` 时分组要写成 `\(...\)`。

原地修改要加 `-i`。`-i` 会直接替换文件，没有确认步骤，改坏了无法撤回：

```bash
sed 's/127.0.0.1/0.0.0.0/' app.conf          # 先不加 -i 看输出
sed -i.bak 's/127.0.0.1/0.0.0.0/' app.conf   # 改文件，同时保留 app.conf.bak
```

`-i.bak` 会在替换前留一份备份。GNU sed 和 macOS 自带的 BSD sed 在 `-i` 的写法上不兼容（BSD 要求写成 `sed -i ''`），跨平台脚本用 `sed ... file > tmp && mv tmp file` 更稳妥。

sed 擅长一行以内的文本变换和按行删除；它不擅长按列计算，也不擅长跨行统计——需要求和、分组、按字段判断时换 awk。

## awk：把每行拆成字段

awk 的写法是 `模式 { 动作 }`：对每条记录（默认一行）按字段分隔符拆分，模式成立就执行动作。`BEGIN` 块在读取之前执行一次，`END` 块在全部读完后再执行一次，统计类任务都靠它。

默认的字段分隔符是连续空白：行首空格会被忽略，多个空格算一个分隔符，所以 `$1` 就是第一列，不会被空字段挤偏。`-F` 可以换成别的分隔符。

```bash
awk '{print $1, $7}' access.log                  # 打印第 1、7 列
awk -F: '{print $1}' /etc/passwd                 # 按冒号切分，取用户名
awk 'NR > 1' data.csv                            # 跳过表头
awk '$9 == 500 {print $1, $7}' access.log        # 状态码为 500 的请求
awk '{sum += $10} END {print sum}' access.log    # 累加字节数
awk '{count[$1]++} END {for (ip in count) print count[ip], ip}' access.log | sort -rn
```

常用的内置变量只有这几个：`NR` 当前行号，`NF` 当前行的字段数，`$0` 整行，`$NF` 最后一列；`FS` 是输入分隔符，`OFS` 是 `print` 用逗号连接字段时插入的分隔符（默认空格）。

倒数第二条里的 `count[$1]++` 是关联数组：以 IP 为键在内存里直接计数，读完后再遍历输出。它和 `sort | uniq -c` 的区别在于是否排序：awk 计数是 O(n) 的哈希累加，不需要把整个文件排序；代价是内存占用随不同键的数量增长，而且 `for (ip in count)` 的输出顺序不确定，要排序仍然得再接 `sort`。日志有几百万行但 IP 只有几千个时，awk 的优势明显。

需要控制输出格式时用 `printf`：

```bash
awk '{sum += $10} END {printf "total=%.2f MB\n", sum / 1024 / 1024}' access.log
```

用 `-F','` 处理 CSV 时要注意，单字符分隔符下连续逗号会保留空字段，`$3` 可能不是你以为的那一列；CSV 里还有引号内逗号时，awk 的简单切分就不够了，该换 Python 的 `csv` 模块。

## find 与 xargs：文件路径也是数据流

`find` 遍历目录，把满足条件的路径逐行写到 stdout，因此可以接进管道交给其他工具。它的条件默认是「与」的关系，`-o` 表示「或」，用括号分组时要转义。

```bash
find /var/log -name '*.log' -mtime +7 -print           # 超过 7 天没修改的日志
find /var/log -size +100M -print                       # 大于 100 MB 的文件
find /data -type f -user app -print                    # app 用户拥有的普通文件
find . -name '*.tmp' -print                            # 先核对范围
find . -name '*.tmp' -delete                           # 确认无误再删
find . -name '*.log' -print0 | xargs -0 grep -l 'ERROR'   # 文件名含空格也能正确处理
```

`xargs` 从 stdin 读入文本，按空白拆成参数列表去执行命令。默认的分隔符是空白和换行，文件名里一旦有空格，`a b.log` 会被拆成两个参数，传给 `rm` 就是删错文件。`-print0` 让 find 用 NUL 字符分隔路径，`xargs -0` 按 NUL 读取，这是两者配合的标准写法。

`find` 自带的 `-exec` 也能执行命令：`-exec cmd {} +` 把一批路径拼在命令末尾一次性执行，`-exec cmd {} \;` 每找到一个文件就执行一次。前者少创建进程，批量改权限、批量压缩时更快：

```bash
find /var/lib/app -type f -exec chmod 644 {} +
```

删除类操作先跑一遍 `-print` 看清范围，再换成 `-delete`。`-delete` 不会询问，条件写错就是直接删掉，没有撤销机会。

## jq：结构化数据按路径取值

JSON 有嵌套和转义，用 grep、sed 去抠字段，遇到换行或结构变化就会失效。jq 是专门处理 JSON 的过滤器，`.` 表示当前输入，`|` 把左边的输出交给右边的表达式：

```bash
jq '.status' app.json                                # 取字段
jq -r '.items[].id' app.json                         # 展开数组并输出原始字符串（去掉引号）
jq '.items[] | select(.status == "error")' app.json  # 按条件筛选对象
jq '.items | length' app.json                        # 数组长度
jq -r '.items[] | "\(.id) \(.ms)ms"' app.json        # 拼成一行行文本
curl -s http://127.0.0.1:8787/api/health | jq '.siteRev'
```

`.[]` 展开数组元素，`select(条件)` 只放行条件为真的元素，`-r`（raw output）让字符串不带双引号输出，方便继续交给 Shell 处理。jq 里的 `|` 和 Shell 管道不是同一个东西：它连接的是 jq 表达式，数据始终是 JSON 值，直到输出时才变成文本。

## 组合起来：两个日志需求

统计各状态码的数量与占比，输出按次数倒序：

```bash
awk '{code[$9]++; total++} END {for (c in code) printf "%s %d %.2f%%\n", c, code[c], code[c]*100/total}' access.log \
  | sort -k2 -nr
```

找出某个时间窗口内耗时超过 1 秒的慢请求（前提是 `log_format` 里把 `$request_time` 放在最后一列）：

```bash
grep -E '\[09/Dec/2026:10:1[0-9]' access.log \
  | awk '$NF > 1.0 {print $1, $7, $NF}' \
  | sort -k3 -nr \
  | head -20
```

第二条用 `$NF` 而不是写死列号，正是为了不依赖日志格式的具体列数；只要 `$request_time` 在最后，字段怎么增减都不受影响。反过来，如果日志格式变了而脚本里写的是 `$9`，统计结果会安静地算错，这类脚本要配合日志样例做验证。

## 什么时候换工具

- **文件很大**：先用 `grep -m` 限定匹配条数，或用 awk 在流式读取时聚合，避免把几百万行全部 `sort`；`sort` 数据量超过内存会落临时文件。
- **数据有结构**：JSON 用 jq，CSV 用 Python 的 `csv` 或 pandas。字段里可能含分隔符时，`cut`、`awk -F` 都会错位。
- **逻辑超过一屏**：awk 里写上百行程序很难读、也没法写单元测试，改用 Python 或拆成 Shell 函数。
- **需要稳定排序速度**：不依赖本地化排序规则时用 `LC_ALL=C sort`，按字节比较，通常比默认 locale 快不少。
- **需要解析嵌套文本**：sed 的 hold space 能实现跨行状态机，但可读性极差，不适合写进维护脚本。

## 常见问题

- **`uniq -c` 没合并重复**：`uniq` 只合并相邻行，前面必须先 `sort`。
- **`grep 'app.log'` 命中了 `appXlog`**：`.` 是正则通配符，字面点写 `\.` 或用 `-F`。
- **`-o` 配 `-c` 想数出现次数**：`-c` 数行数，数出现次数用 `grep -o ... | wc -l`。
- **`sed -i` 改错文件**：先不加 `-i` 跑一遍，或加 `-i.bak` 留备份；跨平台注意 BSD 写法。
- **`awk -F','` 字段错位**：连续逗号保留空字段，含引号逗号的 CSV 需要专门的解析器。
- **`xargs` 拆错文件名**：输入侧用 `-print0`，xargs 侧加 `-0`。
- **管道里 grep 没匹配导致脚本退出**：grep 无匹配返回 1，配合 `pipefail` 时放进 `if` 或允许失败。

## 要点

- grep 选行、sed 改行、awk 拆字段计算，先判断问题形状再选工具；
- grep 默认 BRE，`-E` 切扩展正则，字面查找用 `-F`；无匹配时退出码为 1；
- sed 的结构是地址加命令，`-i` 原地修改前先预览或留备份；
- awk 是「模式 + 动作」，`BEGIN` / `END` 与关联数组覆盖大多数统计需求，输出顺序不确定时再接 `sort`；
- 文件名流用 `find -print0 | xargs -0`；JSON 交给 jq；
- 逻辑变复杂、数据有引号嵌套或需要测试时，换 Python 脚本。

下一篇讨论怎么写可维护的运维脚本：把这些命令组合放进一个无人值守的脚本里，需要处理失败、重复执行和并发。
