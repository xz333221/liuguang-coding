---
title: 文本处理：grep、sed 与 awk
summary: '日志与配置的处理大多落在三个工具上：grep 选行、sed 改行、awk 按列计算。本文说明三者的常用参数与易错点、find 与 xargs 的组合、jq 处理 JSON 的基本写法，以及什么时候该换成脚本。'
category: ops
node: ops-shell-text
order: 4
level: 入门
tags: [Shell, grep, sed, awk, find, jq]
updated: 2026-12-13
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

上一节的组合命令能完成"过滤、提取、排序、统计"，但一旦要按列计算、按条件改写、批量处理文件，就得把三个工具各自的用法摸清。分工记住三句：grep 选行，sed 改行，awk 按列算。

## grep：选行

| 参数 | 作用 |
| --- | --- |
| `-E` | 扩展正则，竖线、加号与括号不必转义 |
| `-F` | 固定字符串，不当正则处理，查找配置项最快 |
| `-i` | 忽略大小写 |
| `-v` | 反选，只看不匹配的行 |
| `-n` | 带行号 |
| `-c` | 只数匹配行数 |
| `-o` | 只输出匹配到的部分，配合 sort 与 uniq 做分布统计 |
| `-A 3`、`-B 3`、`-C 3` | 匹配行之后、之前、前后各带 3 行上下文 |
| `-r` 加 `--include='*.log'` | 递归目录，只看指定后缀 |
| `-l` | 只列文件名，不列内容 |
| `-q` | 不输出，只用退出码判断是否命中 |
| `-w` | 整词匹配，避免 `id` 命中 `uuid` |

```bash
grep -n 'ERROR' app.log                  # 带行号找错误
grep -c ' 500 ' access.log               # 数状态码 500 的行数
grep -A 5 'Exception' app.log            # 错误行后面带 5 行堆栈
grep -r --include='*.conf' 'listen' /etc/nginx/
grep -oE '"[0-9]+ms"' app.log | sort | uniq -c | sort -rn | head   # 耗时分布
```

易错点：

- 正则里的 `.` 匹配任意字符，`app.log` 会命中 `appXlog`，要匹配字面点写成 `\.`；
- `-o` 与 `-c` 一起用没有意义，`-c` 数的是行数；
- 脚本里判断"有没有命中"用 `-q` 配 `&&`，别用 `grep | wc -l` 再比较数字。

## sed：改行

sed 按"地址 + 命令"处理每一行，最常用的两个命令是 `s`（替换）和 `d`（删除）。

```bash
sed 's/old/new/' file            # 每行第一处
sed 's/old/new/g' file           # 每行全部
sed 's/old/new/2' file           # 每行第二处
sed '/^#/d' file                 # 删掉注释行
sed '1,10d' file                 # 删掉前 10 行
sed -n '5,10p' file              # 只打印 5 到 10 行
sed '/BEGIN/,/END/d' file        # 删掉两个标记之间的整段
sed -E 's/([0-9]+)\.log/\1.txt/' file   # -E 用扩展正则, 能用分组
```

原地修改要加 `-i`：

```bash
sed -i 's/127.0.0.1/0.0.0.0/' app.conf      # GNU sed 直接改文件
```

先不加 `-i` 跑一遍，确认输出符合预期再加。`-i` 会直接覆盖原文件，没有备份也没有确认。macOS 自带的 BSD sed 要写成 `sed -i '' ...`，与 GNU sed 不兼容；脚本要跨平台时，用 `sed ... file > tmp && mv tmp file` 这种通用写法。

## awk：按列算

awk 把每行拆成字段，默认按连续空白切分（字段数因此稳定），`-F` 可以指定分隔符。

```bash
awk '{print $1, $3}' access.log           # 取第 1、3 列
awk -F: '{print $1}' /etc/passwd          # 按冒号切, 取用户名
awk 'NR>1' data.csv                       # 跳过表头
awk '$5 > 500' access.log                 # 第 5 列大于 500 的行
awk '{sum += $5} END {print sum}' access.log                        # 求和
awk '{count[$1]++} END {for (ip in count) print count[ip], ip}' access.log | sort -rn   # 按 IP 计数
```

内置变量：`NR` 是当前行号，`NF` 是当前行的字段数，`$0` 是整行，`$NF` 是最后一列。`END` 块在全部行读完后执行一次，统计类需求都靠它。

关联数组那一条等价于 `sort | uniq -c`，但省掉了排序，在大文件上快很多；输出需要有序时再接 `sort -rn`。

`printf` 可以控制格式：

```bash
awk '{sum += $3} END {printf "total=%.2f\n", sum}' data.log
```

## find 与 xargs

```bash
find /var/log -name '*.log' -mtime +7 -print          # 7 天前的日志
find /var/log -size +100M -print                      # 超过 100M 的文件
find /data -type f -user app -print                    # 某个用户拥有的文件
find . -name '*.tmp' -exec rm {} +                    # 批量删除
find . -name '*.log' -print0 | xargs -0 grep -l 'ERROR'   # 文件名含空格时必须这样
```

两个要点：

- **`-print0` 配 `xargs -0`**：默认按换行分隔，文件名里有空格或换行就会被拆成两个参数，可能删错文件；
- **先 `-print` 核对再执行删除**：`find` 的条件写错时，`-delete` 不会给你反悔的机会。

`-exec {} +` 会把文件名攒成一批一次传给命令，`-exec {} \;` 则每个文件执行一次。批量压缩、批量改权限用 `+` 更省进程。

## jq：处理 JSON

JSON 不要用 grep 抠，结构一变就失效。jq 按路径取值：

```bash
jq '.status' app.json                                # 取字段
jq -r '.items[].id' app.json                         # -r 输出原始字符串, 去掉引号
jq '.items[] | select(.status == "error")' app.json  # 按条件筛选
jq '.items | length' app.json                        # 计数
jq -r '.items[] | "\(.id) \(.ms)ms"' app.json        # 拼成一行文本
curl -s http://127.0.0.1:8787/api/health | jq '.siteRev'
```

`select` 是 jq 的过滤写法，这里的 `|` 也是管道：左边输出一个对象，右边接着处理。日常用得最多的是"取数组里的某个字段"和"按条件筛出几条"。

## 组合示例

统计访问日志里各状态码的数量与占比：

```bash
awk '{code[$9]++; total++} END {for (c in code) printf "%s %d %.2f%%\n", c, code[c], code[c]*100/total}' access.log \
  | sort -k2 -rn
```

找出某个时间窗口内的慢请求：

```bash
grep -E '\[09/Dec/2026:10:1[0-9]' access.log \
  | awk '$NF > 1.0 {print $1, $7, $NF}' \
  | sort -k3 -rn \
  | head -20
```

## 什么时候换工具

- **文件很大**（几百 MB 以上）：先用 `grep -m` 或 awk 把范围收窄再统计，全量 `sort` 慢且吃内存；
- **数据有结构**（JSON、CSV、带表头的表格）：JSON 用 jq，CSV 用专门的工具或 Python，别用 `cut` 硬切，字段里含逗号就错位；
- **逻辑超过一屏**：awk 写超过一屏就很难读，改用 Python 脚本或 shell 函数；
- **排序变慢**：不需要本地化排序时加 `LC_ALL=C sort`，能快不少。

## 常见问题

- **`uniq -c` 没合并重复**：uniq 只合并相邻重复行，前面必须先 `sort`；
- **`sed -i` 改错文件**：先不加 `-i` 跑一遍看输出；
- **awk 字段数不对**：默认按连续空白切分；用 `-F','` 时空字段会保留成空列，字段数与直觉不同；
- **`xargs` 拆错文件名**：加 `-print0 | xargs -0`；
- **`.` 当通配符**：`grep 'app.log'` 会命中 `appXlog`，字面点要写 `\.`；
- **管道里 grep 命中但脚本判为失败**：grep 的退出码表示"是否命中"，没命中时是 1，配合 `set -o pipefail` 要留意。

## 小结

- grep 选行、sed 改行、awk 按列算，参数记常用的那几个就够；
- 统计类需求用 awk 的关联数组加 `END`，比 `sort | uniq -c` 快；
- 原地修改前先看输出，批量删除前先 `-print`；
- JSON 用 jq，文件名含空格用 `-print0 | xargs -0`；
- 逻辑超过一屏就换脚本，别把 awk 写成小程序。
