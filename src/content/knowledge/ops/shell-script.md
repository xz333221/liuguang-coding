---
title: 编写可维护的运维脚本
summary: '运维脚本在无人值守时运行，失败要靠退出码和日志说话。本文围绕失败即停、重复执行安全、并发互斥与可观测四个目标，讲清 set -euo pipefail 的边界、引号与原子写入、flock 锁与 trap 清理，并给出一个完整骨架与 shellcheck 检查方法。'
category: ops
node: ops-shell-script
order: 3
level: 进阶
tags: [Shell, 脚本, set -euo, trap, flock, shellcheck]
updated: 2026-12-21
terms: []
sources:
  - title: GNU Bash Manual · Shell Scripts
    url: https://www.gnu.org/software/bash/manual/html_node/Shell-Scripts.html
    note: 脚本执行、shebang 与退出状态。
  - title: GNU Bash Manual · The Set Builtin
    url: https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html
    note: -e、-u、pipefail 等选项的准确语义与例外。
  - title: Linux man-pages · flock(1)
    url: https://man7.org/linux/man-pages/man1/flock.1.html
    note: 文件锁的获取、非阻塞与等待参数。
  - title: ShellCheck
    url: https://www.shellcheck.net/
    note: Shell 脚本静态检查工具与常见规则。
---

在终端里敲一次性命令，写错了可以立刻重敲；到了运维脚本里，它多半由定时任务或发布流程在凌晨无人盯着时调用，出问题时现场只剩退出码和日志。可维护的运维脚本要同时满足四件事：出错能及时停下、错误能被看见、重复执行不制造副作用、并发运行时互不干扰。

```mermaid
flowchart TD
  A["解析参数并校验"] --> B["获取锁与准备临时目录"]
  B --> C["主流程"]
  C --> D{"失败?"}
  D -->|是| E["写日志，非 0 退出，trap 清理"]
  D -->|否| F["写日志，0 退出，trap 清理"]
```

## 入口：shebang 与严格模式

脚本第一行写 `#!/usr/bin/env bash`，让系统在 `PATH` 里找 bash，比写死 `/bin/bash` 更容易适应不同机器。直接执行脚本需要可执行权限（`chmod +x`）；用 `bash script.sh` 启动时 shebang 会被忽略，脚本实际跑在调用它的解释器下。

第二行通常是严格模式：

```bash
set -euo pipefail
```

三个选项各自解决一类静默失败：

- `-e`：命令返回非 0 就退出脚本。它有三类例外：出现在 `if` / `while` 条件里的命令、`&&` 或 `||` 左侧的命令、以 `!` 取反的命令都不会触发退出。也就是说，`set -e` 不是「任何错误都停」，写失败处理时不能只靠它。
- `-u`：引用未定义变量直接报错，提前暴露拼写错误。想要可选参数，用 `${1:-}` 给空串默认值。
- `-o pipefail`：管道的退出码取最后一环的非 0 返回值。没有它时，`false | true` 的退出码是 0，管道中间失败会被当成成功。

有两个和 `set -e` 配合时容易忽略的坑：

```bash
local count=$(grep -c 'ERROR' app.log)   # 错：local 的退出码是 0，grep 的失败被吞掉
local count
count=$(grep -c 'ERROR' app.log)         # 对：命令替换单独成句，失败能被 -e 捕获
```

还有 `set -o pipefail` 与 `| head` 的组合：下游读够就关闭管道，上游收到 `SIGPIPE` 退出（141），`pipefail` 会把这当成失败让脚本退出。确实允许提前结束时，用 `cmd | head -10 || true` 显式说明，而不是关掉整个 `pipefail`。

## 参数、默认值与退出码

位置参数用 `$1`、`$2` 读取。引用可选参数时在严格模式下必须写成带默认值的形式：

```bash
target="${1:-}"
days="${2:-7}"

if [[ -z "$target" ]]; then
  echo "用法: $0 <目录> [天数]" >&2
  exit 2
fi
if [[ ! -d "$target" ]]; then
  echo "目录不存在: $target" >&2
  exit 2
fi
if [[ ! "$days" =~ ^[0-9]+$ ]]; then
  echo "天数必须是正整数: $days" >&2
  exit 2
fi
```

`${var:-default}` 在变量未定义或为空时取默认值；`${var:=default}` 还会把默认值写回变量；`${var:?提示}` 在变量为空时直接报错并退出。三者的区别决定了「没有传参」时是静默兜底还是明确拒绝。

退出码要有区分度，调用方和监控才能判断问题性质：`0` 成功，`1` 执行失败，`2` 用法或参数错误。脚本里每个 `exit` 都应带上明确的码。需要支持 `-d 7` 这类选项时用 `getopts`，不必手写解析循环；不支持的选项交给 `getopts` 报错即可，不要悄悄忽略。

## 引用、变量与临时文件

Shell 在展开变量之后会按空白分词，再做通配符展开。不加引号的变量因此会把一个路径拆成多个参数，或者把 `*` 展开成当前目录的文件列表：

```bash
file="my file.txt"
rm $file        # 变成两个参数：my 和 file.txt
rm "$file"      # 一个参数：my file.txt
```

日常写法约定：

- 变量展开一律加双引号：`"$var"`、`"${var}"`；
- 传参时用 `"$@"`，它保留每个参数的边界；`$*` 会把参数用空格拼成一个字符串；
- 函数内的临时变量声明为 `local`，避免污染全局；常量用 `readonly`；
- 命令替换写成 `"$(command)"`，双引号防止输出里的空格和通配符被二次展开；
- 文件名可能以 `-` 开头时，在命令里加 `--` 结束选项解析：`rm -- "$file"`。

临时文件不要用固定的 `/tmp/job.tmp`，并发运行时会互相覆盖。用 `mktemp` 生成唯一路径，并放在最终文件所在的同一文件系统里，这样后面的 `mv` 才是原子重命名：

```bash
tmp_file="$(mktemp "${target}.tmp.XXXXXX")"
```

用 `trap` 保证脚本退出时即使失败也会清理临时文件，具体见下文「信号与清理」。

## 幂等：重复执行不制造新问题

幂等指的是同一脚本执行一次和执行多次，最终状态与副作用相同。定时任务补跑、发布失败重试、人工重复执行，都要求脚本经得起这种重复。

- **创建目录**：用 `mkdir -p`，目标是「存在且正确」，而不是「必须刚创建」。
- **写文件**：先写同目录下的临时文件，再 `mv` 覆盖目标。同一文件系统内的 `rename` 是原子操作，读取方要么看到旧内容，要么看到完整的新内容，不会读到写了一半的文件。
- **删除与清理**：删之前判断存在，`rm -f` 对不存在的文件不报错；清理临时目录用 `rm -rf -- "$tmp_dir"`。
- **修改配置**：先检查当前值是否已经是目标值，避免重复追加一行；需要修改时整文件重写比在末尾追加更容易保持幂等。
- **检查前置条件**：脚本开头检查依赖命令是否存在、目标目录是否可写，比执行到一半才失败更容易排查。

```bash
for cmd in install tar flock find mv; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "缺少命令: $cmd" >&2; exit 1; }
done
```

「先检查再创建」本身不是原子的：两个进程可能同时判断目录不存在，然后都去创建。需要严格互斥时，直接用 `mkdir` 的成功与否当锁，或者使用下面的 `flock`。

## 并发控制：flock

定时任务最常见的并发问题，是上一次执行还没结束，下一次又按时间启动了。两个实例同时写同一个文件、同时删同一批备份，轻则重复劳动，重则数据损坏。

`flock` 对文件加建议性锁，锁跟随文件描述符，进程退出（包括崩溃）时内核自动释放，所以不用处理「上次留下的锁文件清理」问题：

```bash
LOCK_FILE="/var/lock/${SCRIPT_NAME}.lock"

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  log WARN "已有实例在运行，跳过本次"
  exit 0
fi
```

`exec 9>...` 打开一个专属文件描述符并保持到脚本结束，`flock -n 9` 非阻塞尝试加锁，失败说明同一把锁正被另一个进程持有。`-w 10` 可以改成最多等待 10 秒。锁文件所在目录要对执行用户可写，权限不够时换到应用目录或 `/tmp` 下的固定路径。

锁文件本身**不要删除**。锁属于打开的文件描述符指向的 inode；如果持有锁的进程在退出前把路径删掉，后来者会创建一个新 inode 并再次成功加锁，互斥就失效了。留下一个空文件没有副作用。

至于加锁失败时返回 0 还是非 0，取决于业务期待：把「跳过本轮」当作正常现象就 `exit 0`，如果希望监控发现任务被频繁挤掉，就记一条明确的日志或返回非 0。

## 信号与清理

脚本退出前要做的清理（临时目录、后台子进程、半成品文件）统一放在 `EXIT` trap 里：

```bash
TMP_DIR=""

cleanup() {
  if [[ -n "$TMP_DIR" ]]; then
    rm -rf -- "$TMP_DIR"
  fi
}
trap cleanup EXIT
```

`EXIT` trap 在脚本正常结束、执行 `exit` 或收到可处理的信号退出时都会运行一次，`SIGKILL` 无法捕获。要点有两个：

- **`TMP_DIR` 用全局变量**。如果它是某个函数的 `local` 变量，函数返回后 trap 执行时变量已经不存在，`set -u` 会直接报错。
- **cleanup 里不要随意 `exit`**。trap 里调用 `exit` 会覆盖原来的退出码，让失败看起来像成功；只做清理，退出码由主流程决定。

默认情况下脚本收到 `SIGINT`/`SIGTERM` 会立即终止，可能跳过清理。需要优雅退出时，把信号转成正常退出：

```bash
trap 'exit 130' INT
trap 'exit 143' TERM
```

这样信号到达后先走到 `exit`，再由 `EXIT` trap 执行 `cleanup`，退出码也保留了「被哪个信号中断」的信息。

## 日志与可观测

无人值守的脚本，日志是唯一能还原现场的材料。日志至少包含时间、级别、消息三部分，写到 stderr，把 stdout 留给脚本可能产出的数据：

```bash
log() {
  printf '%s [%s] %s\n' "$(date '+%F %T')" "$1" "$2" >&2
}

log INFO "开始备份: $target"
```

几条约定：

- 开头记录入参与关键配置，结尾记录耗时或结果，失败时记录失败步骤和可复现的参数；
- 日志里不要出现密码、令牌、完整连接串；需要记录时只留脱敏后的形式；
- 由 cron 调用时把 stdout 与 stderr 一起重定向到日志文件（`>> /var/log/ops/backup.log 2>&1`），否则输出只会发给本地邮件而丢失；
- 日志交给 logrotate 或 systemd journal 轮转，避免长期运行写满磁盘。

## 完整骨架

把上面的约定拼起来，一个备份脚本的骨架如下。它演示了严格模式、参数校验、原子写入、锁、trap 清理与日志的配合：

```bash
#!/usr/bin/env bash
set -euo pipefail

readonly SCRIPT_NAME="$(basename "$0")"
readonly BACKUP_ROOT="/opt/backups"
readonly LOCK_FILE="/var/lock/${SCRIPT_NAME}.lock"
readonly KEEP_DAYS="${KEEP_DAYS:-7}"

TMP_DIR=""

log() {
  printf '%s [%s] %s\n' "$(date '+%F %T')" "$1" "$2" >&2
}

die() {
  log ERROR "$1"
  exit "${2:-1}"
}

cleanup() {
  if [[ -n "$TMP_DIR" ]]; then
    rm -rf -- "$TMP_DIR"
  fi
}
trap cleanup EXIT

main() {
  local src="${1:-}"
  [[ -n "$src" ]] || die "用法: $SCRIPT_NAME <目录>" 2
  [[ -d "$src" ]] || die "目录不存在: $src" 2
  [[ "$KEEP_DAYS" =~ ^[0-9]+$ ]] || die "KEEP_DAYS 必须是正整数" 2

  install -d "$BACKUP_ROOT"
  TMP_DIR="$(mktemp -d "$BACKUP_ROOT/.tmp.XXXXXX")"

  local stamp
  stamp="$(date '+%Y%m%d-%H%M%S')"
  log INFO "开始备份 $src"

  tar -czf "$TMP_DIR/$stamp.tar.gz" -C "$(dirname -- "$src")" "$(basename -- "$src")"
  mv -- "$TMP_DIR/$stamp.tar.gz" "$BACKUP_ROOT/$stamp.tar.gz"

  find "$BACKUP_ROOT" -maxdepth 1 -name '*.tar.gz' -mtime "+$KEEP_DAYS" -delete
  log INFO "完成: $BACKUP_ROOT/$stamp.tar.gz"
}

exec 9>"$LOCK_FILE"
flock -n 9 || { log WARN "已有实例在运行，跳过"; exit 0; }

main "$@"
```

几个设计点：临时目录建在 `BACKUP_ROOT` 下，保证 `mv` 是同一文件系统内的原子重命名；`find` 限定 `-maxdepth 1`，不会误碰临时目录里的文件；过期备份的清理条件写死在脚本里，而不是依赖人工记着删除。

## 静态检查

写完脚本先让工具检查，比上线后靠日志发现引号遗漏快得多：

```bash
bash -n deploy.sh           # 只检查语法，不执行
shellcheck deploy.sh        # 检查引号、条件判断、可移植性等问题
```

ShellCheck 会指出未加引号的变量（SC2086）、`cd` 没检查失败（SC2164）、用 `$?` 判断上一条命令等常见错误。把它放进 CI 或提交前的钩子，脚本改动就多了一道免费防线。需要临时看执行细节时用 `bash -x script.sh`，它会把每条展开后的命令打印出来，排查「变量到底变成了什么」很直接。

## 常见问题

- **不写 shebang**：用 `sh script.sh` 执行时，`[[ ]]`、数组、`pipefail` 都可能不可用。
- **`local x=$(cmd)` 吞掉失败**：声明与赋值分开写，或先判断命令结果再赋值。
- **`set -e` 下 `grep` 没匹配导致脚本退出**：无匹配返回 1 是 grep 的正常语义，放进 `if` 或用 `|| true` 明确允许。
- **`trap` 清理时变量为空**：trap 引用的变量要用全局变量，别用函数局部变量。
- **删掉 flock 锁文件**：删路径会让后来者锁到新 inode；锁文件留着即可。
- **临时文件用固定名字**：并发时互相覆盖，用 `mktemp`。
- **日志里打印了环境变量**：`env`、连接串、令牌会进日志，敏感信息要脱敏。

## 要点

- `set -euo pipefail` 暴露大多数静默失败，但 `-e` 有条件例外，关键步骤仍要显式检查；
- 参数校验放在主流程之前，退出码区分用法错误与执行失败；
- 变量一律加双引号，临时文件用 `mktemp`，写文件用临时文件加 `mv` 原子替换；
- 幂等让脚本可以安全重跑，并发互斥用 `flock`，锁文件不要删；
- `EXIT` trap 统一清理，清理函数引用全局变量且不要覆盖退出码；
- 日志写到 stderr 并重定向留档，用 `shellcheck` 与 `bash -n` 提前发现问题。

下一篇讨论定时任务：cron 与 systemd timer，看脚本如何按时间被可靠地触发，以及它们各自的环境特点。
