---
title: 定时任务：cron 与 systemd timer
summary: '脚本在终端能跑、放进 crontab 就失败，多半是环境不同造成的。本文先讲清 cron 的最小环境与日志去向，再说明 systemd timer 的日历语法、补跑与随机延迟，以及并发、超时和时区的处理方式。'
category: ops
node: ops-shell-cron
order: 4
level: 进阶
tags: [cron, systemd timer, 定时任务, flock]
updated: 2026-12-21
terms: []
sources:
  - title: crontab(5) Manual
    url: https://man7.org/linux/man-pages/man5/crontab.5.html
    note: crontab 字段、环境与执行语义。
  - title: systemd.timer Manual
    url: https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html
    note: OnCalendar、Persistent 与随机延迟。
  - title: systemd.time Manual
    url: https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html
    note: 日历表达式语法与 systemd-analyze calendar 的校验方式。
---

在终端里执行正常的脚本，写进 crontab 后却没有按预期运行，问题通常不在脚本本身，而在环境：cron 不会启动你的交互式 Shell，没有 `~/.bashrc` 里设置的 `PATH`、别名、代理和环境变量，工作目录也不是脚本所在目录。把定时任务理解成「在不带个人配置的干净环境里按时间执行」，大部分诡异现象都能解释。

```mermaid
flowchart LR
  A["时间触发"] --> B{"调度器"}
  B -->|cron| C["最小环境启动命令"]
  B -->|systemd timer| D["按单元配置启动 service"]
  C --> E["脚本自行写日志"]
  D --> F["stdout / stderr 进 journal"]
```

## cron：五个时间字段与最小的环境

用户级的定时任务用 `crontab -e` 编辑，每行由五个时间字段加一条命令组成：

```text
# 分 时 日 月 周   命令
0 2 * * *          /opt/ops/backup.sh >> /var/log/ops/backup.log 2>&1
*/5 * * * *        /opt/ops/check.sh
30 3 1 * *         /opt/ops/monthly.sh
0 9-18 * * 1-5     /opt/ops/report.sh
```

字段含义依次是分钟（0-59）、小时（0-23）、日（1-31）、月（1-12）、星期（0-7，0 和 7 都表示周日）。写法支持：

- `*`：任意值；
- `1,15`：列举多个值；
- `1-5`：范围；
- `*/5`：步长，每 5 个单位。

日期字段里有两个容易记错的地方。一是「日」和「周」同时被限定成具体值（都不是 `*`）时，常见 cron 实现按「或」处理，只要满足其中一个就触发；想表达同时满足，需要把条件写进命令里判断。二是命令部分里的 `%` 会被 cron 当成换行符，`date +%F` 会截断命令，必须写成 `date +\%F` 或放进脚本里。

环境方面，cron 启动命令时：

- `PATH` 通常只有 `/usr/bin:/bin` 这类系统路径，`node`、`python3`、`/usr/local/bin` 下的程序往往找不到，在脚本里设置 `PATH` 或用绝对路径；
- 工作目录是用户家目录，脚本里用相对路径会找不到文件，先 `cd` 到目标目录或用绝对路径；
- 只加载 crontab 文件顶部定义的少量环境变量，`~/.bashrc` 里的导出不会生效；需要时写 `EnvironmentFile` 类的包装脚本，或在 crontab 里显式赋值；
- 命令的输出会尝试通过本地邮件发给用户，服务器通常没有邮件服务，结果就是没有输出也没有告警。标准做法是显式重定向到日志文件。

查看和管理：

```bash
crontab -l                  # 列出当前用户的定时任务
crontab -e                  # 编辑
crontab -r                  # 删除当前用户的全部任务，慎用
```

系统级任务放在 `/etc/crontab` 或 `/etc/cron.d/` 下，格式比用户级多一个「以哪个用户运行」的字段，不要和 `crontab -e` 的格式混用。

要确认任务到底有没有被触发，查调度器日志而不是猜：

```bash
journalctl -u cron --since '02:00'      # Debian / Ubuntu
journalctl -u crond --since '02:00'     # RHEL 系
grep CRON /var/log/syslog | tail -20
```

## 用干净环境复现问题

遇到「手动能跑、cron 失败」，先让脚本在 cron 的环境里跑一遍：

```bash
env -i HOME="$HOME" PATH="/usr/bin:/bin" /bin/sh -c '/opt/ops/backup.sh'
```

`env -i` 清空继承来的环境变量，只保留指定的几项，能复现找不到命令、变量为空、工作目录不对等问题。更直接的办法是临时加一条每分钟执行的任务，把 cron 实际看到的环境写到文件里对比：

```text
* * * * * env > /tmp/cron-env.txt 2>&1
```

拿到真实环境后，在脚本开头补齐需要的 `PATH`、加载配置文件，问题就固定下来了，不必依赖某台机器上碰巧存在的配置。

## systemd timer：把任务交给服务管理器

systemd 的定时任务由一对单元组成：一个 `Type=oneshot` 的 service 负责执行，一个 timer 负责按时间触发。两者同名时 timer 默认触发同名 service，也可以显式写 `Unit=`。

```ini
# /etc/systemd/system/backup.service
[Unit]
Description=Nightly backup
After=network-online.target

[Service]
Type=oneshot
User=ops
EnvironmentFile=-/etc/ops/backup.env
ExecStart=/opt/ops/backup.sh
TimeoutStartSec=30min
```

```ini
# /etc/systemd/system/backup.timer
[Unit]
Description=Run backup every day at 02:00

[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=10min
Unit=backup.service

[Install]
WantedBy=timers.target
```

启用与检查：

```bash
systemd-analyze calendar '*-*-* 02:00:00'   # 校验表达式并看下次触发时间
systemctl daemon-reload
systemctl enable --now backup.timer
systemctl list-timers --all
systemctl start backup.service              # 手动触发一次，走的路径和定时相同
journalctl -u backup.service -n 50
```

`EnvironmentFile` 路径前的 `-` 表示文件不存在时不报错，适合允许缺省的本地配置。

与 cron 相比，timer 解决了几类实际问题：

- **补跑**：`Persistent=true` 在机器关机期间错过了计划时间，开机后会补跑一次；对每天凌晨执行的任务，笔记本或夜间停机的服务器需要它。
- **随机延迟**：`RandomizedDelaySec` 把触发时间打散，多台机器共享一个下游时不会在同一秒同时发起，避免瞬时压力。默认的精度是 1 分钟，需要更准时可以调小 `AccuracySec`。
- **日志与依赖**：输出自动进 journal，可加 `After=`、`Wants=` 声明依赖，也可用 `MemoryMax=`、`CPUQuota=` 限制资源。
- **环境声明**：`Environment=`、`EnvironmentFile=`、`User=`、`WorkingDirectory=` 都写在单元文件里，和脚本放在一起可查可审。

需要注意 systemd 同样不会加载你的 Shell 配置：`ExecStart` 要写绝对路径，需要管道、重定向、通配符时写成 `ExecStart=/bin/bash -c '...'` 或放进脚本，不要直接写带 Shell 语法的命令。`OnCalendar` 默认按系统时区计算，先 `timedatectl` 确认系统时区，跨时区业务在脚本里明确处理。

## 并发与超时

定时任务不一定每次都能按时跑完。cron 不阻止重叠：上一个实例还在处理，下一个触发时间到了照样启动。两个进程同时写一个临时文件、同时清理同一批数据，就会出现偶发失败。

防止重叠用 `flock`：

```bash
flock -n /var/lock/backup.lock /opt/ops/backup.sh
```

`flock` 以非阻塞方式拿锁，拿不到就立即退出，退出码非 0；进程结束后锁自动释放，不需要清理锁文件。也可以把加锁逻辑写进脚本（见上一篇），让脚本记录「本轮被跳过」再决定是否告警。

防止任务卡死占用资源，要加超时。cron 侧用 `timeout`：

```bash
timeout 30m /opt/ops/backup.sh
```

命令超时后返回 124，便于日志和告警区分。systemd 侧在 service 里设置 `TimeoutStartSec=30min`，超时由 systemd 终止整个服务并记为失败。

对于执行失败要不要自动重试，要看任务是否幂等。脚本已经做成可重复执行的，让下一次调度自然补上通常比立刻重试更安全，避免在下游已经过载时叠加流量。

## 选型

| 场景 | 选择 |
| --- | --- |
| 单机简单周期任务、临时脚本 | cron |
| 需要日志留存、依赖声明、资源限制 | systemd timer |
| 停机期间错过的任务要补跑 | systemd timer（`Persistent=true`） |
| 多台机器同时执行同一任务 | timer 加 `RandomizedDelaySec`，脚本内再 `flock` |
| 任务之间有依赖关系、需要重试与可视化 | 外部调度系统 |
| 容器里执行周期任务 | 外部调度器或 Kubernetes CronJob |

容器内不建议塞 cron：容器的主进程退出容器就结束，cron 作为后台进程不便收集日志；多副本时每个副本都会各自跑一份，任务被重复执行。这类需求交给集群的调度能力更合适。

## 排查顺序

定时任务没按预期执行时，按「有没有触发 → 环境对不对 → 权限够不够 → 输出去哪了」的顺序查：

1. 查调度器日志，确认计划时间点有没有启动这条任务；没有则检查 crontab 语法、时间字段与 `%` 转义。
2. 手动用 cron 的环境执行脚本，看是否复现；重点查 `PATH`、工作目录、环境变量和命令绝对路径。
3. 检查执行用户是否具备目录与日志文件的写权限，脚本是否有可执行权限、shebang 是否正确。
4. 检查输出与日志：没有重定向时输出可能随邮件失败而丢失；systemd 任务看 `journalctl -u` 与 `systemctl status`。
5. 确认是否被 `flock` 锁挡住而静默跳过，或多实例重叠导致互相干扰。
6. 核对系统时区与预期时间，服务器常用 UTC，业务按本地时间写计划会差出时区偏移。

## 常见问题

- **终端能跑、cron 找不到命令**：cron 的 `PATH` 很短，脚本里设置 `PATH` 或用绝对路径。
- **脚本读相对路径文件失败**：cron 工作目录是家目录，先 `cd` 或全部用绝对路径。
- **命令里有 `%` 被截断**：cron 把未转义的 `%` 当换行，写成 `\%` 或放进脚本。
- **没有任何日志也没有告警**：输出默认走邮件，需要显式 `>> log 2>&1` 或交给 journal。
- **任务偶尔并发执行**：加 `flock`，并在脚本里记录被跳过的轮次。
- **每天凌晨的任务偶尔漏跑**：机器夜间关机，用 systemd timer 的 `Persistent=true` 补跑。
- **按日和周同时设置后触发变频繁**：两个字段同时限定时按「或」匹配，需要同时满足时在脚本里判断。

## 要点

- cron 在不带个人配置的最小环境里执行任务，`PATH`、工作目录与环境变量都要在脚本或任务里显式给出；
- cron 命令里的 `%` 要转义，输出要重定向到日志，调度日志能确认任务是否触发；
- 复现问题用 `env -i` 模拟干净环境，或在 crontab 里临时打印 `env`；
- systemd timer 由 oneshot service 加 timer 组成，支持补跑、随机延迟、日志进 journal 与资源限制；
- 并发用 `flock`，超时用 `timeout` 或 `TimeoutStartSec`，失败重试前先确认任务幂等；
- 容器内不要塞 cron，多副本会重复执行，交给外部调度器或 CronJob。

下一篇进入网络与排障，从 DNS 与域名解析开始，看服务不可达时如何按链路逐层定位。
