---
title: 账号、登录与 sudo
summary: '权限位决定谁能读写，账号体系决定"谁存在"。本文说明 /etc/passwd 与 /etc/shadow 的字段含义、useradd 与 usermod 的常用操作、sudoers 的写法与 sudo 日志、SSH 密钥登录与 sshd 加固，以及账号问题的排查顺序。'
category: ops
node: ops-linux-account
order: 9
level: 入门
tags: [Linux, 账号, sudo, SSH, 权限]
updated: 2026-12-13
terms: ['ssh']
sources:
  - title: Linux man-pages · passwd(5)
    url: https://man7.org/linux/man-pages/man5/passwd.5.html
    note: /etc/passwd 各字段的定义。
  - title: Linux man-pages · useradd(8)
    url: https://man7.org/linux/man-pages/man8/useradd.8.html
    note: 创建账号的参数与默认行为。
  - title: Linux man-pages · sudoers(5)
    url: https://man7.org/linux/man-pages/man5/sudoers.5.html
    note: sudo 规则语法、NOPASSWD 与命令限定的定义。
  - title: Linux man-pages · sshd_config(5)
    url: https://man7.org/linux/man-pages/man5/sshd_config.5.html
    note: SSH 服务端配置项的含义与默认值。
---

权限位回答"谁能读写这份数据"，账号体系回答"谁存在、谁属于哪一组"。文件属主是 `deploy`、属组是 `www-data` 这种配置，前提是先有这些账号与组。

## 账号存在哪里

账号信息在两个文件里：`/etc/passwd` 存身份，`/etc/shadow` 存密码哈希与有效期。

`/etc/passwd` 每行七个字段：

```text
app:x:1001:1001:应用账号:/home/app:/bin/bash
```

| 字段 | 含义 |
| --- | --- |
| `app` | 用户名 |
| `x` | 密码占位，真实哈希在 `/etc/shadow` |
| `1001` | uid，用户身份的数字标识 |
| `1001` | gid，主组 |
| `应用账号` | 注释字段 |
| `/home/app` | 家目录 |
| `/bin/bash` | 登录 shell |

uid 1000 以下通常是系统账号：`root` 是 0，`www-data`、`mysql` 这类服务账号也在这里。它们一般不用于登录，shell 常设为 `/usr/sbin/nologin` 或 `/bin/false`。判断"这是不是给人用的账号"，看 uid 与 shell 两列。

`/etc/shadow` 的第二个字段是密码哈希（`$6$` 开头是 SHA-512，`!` 或 `*` 表示禁止用密码登录），后面依次是最小改密间隔、最大有效期、警告期等。两个文件都不要手改，用 `useradd`、`usermod`、`passwd`、`chage` 这些命令。

## 创建与修改

```bash
useradd -m -s /bin/bash app          # 建账号并创建家目录
useradd -r -s /usr/sbin/nologin svc  # 系统账号: 不建家目录、不能登录
passwd app                           # 设置密码
groupadd dev                         # 建组
usermod -aG dev app                  # 把 app 追加进 dev 组
```

`-aG` 的 `-a` 不能省。不带 `-a` 时，`usermod -G` 会把用户的附加组整组替换成给定列表，原本在 `sudo`、`docker` 里的成员资格会被悄悄清掉。这是账号事故里最常见的一条。

删账号：

```bash
userdel -r app                   # 连家目录一起删
find / -xdev -uid 1001 -print    # 删之前先看它还拥有哪些文件
```

账号删除后 uid 会空出来，新建账号可能复用同一个 uid，原来那批文件就"变成别人的"。清理残留文件要赶在复用之前。

密码策略：

```bash
chage -l app          # 查看上次改密时间、最小与最大间隔、过期日
chage -M 90 app       # 90 天后必须改密
passwd -l app         # 锁定账号, 解锁用 passwd -u
```

## 查身份

```bash
id                 # 当前用户的 uid、gid 与全部附加组
id app             # 某个用户的身份
groups app         # 某个用户属于哪些组
who                # 当前登录的会话
last -n 20         # 最近的登录记录
```

排查"为什么这个进程没权限"时，先确认进程以谁运行，再看文件的属主与属组，最后才看权限位。身份对不上时，`chmod` 怎么改都不解决问题。

组变更要重新登录才生效：附加组列表在会话建立时就确定了，改完组之后当前 shell 里 `id` 仍然显示旧列表。退出重登，或用 `newgrp dev` 临时切换。

## sudo

`sudo` 让指定用户以 root 身份执行指定命令，并把"谁在什么时候做了什么"记进日志，比直接把 root 密码交出去安全得多。

规则写在 `/etc/sudoers` 与 `/etc/sudoers.d/` 里，必须用 `visudo` 编辑，它会在保存前校验语法。写错的话 `sudo` 会整体拒绝执行，而此时你可能正需要它。

```text
%wheel  ALL=(ALL) ALL
app     ALL=(ALL) NOPASSWD: /usr/bin/systemctl restart nginx
```

| 写法 | 含义 |
| --- | --- |
| `%wheel` | 以 `%` 开头表示组，规则对组内全部成员生效 |
| `ALL=(ALL)` | 任意来源主机、以任意用户身份 |
| 命令位的 `ALL` | 允许执行任意命令 |
| `NOPASSWD:` | 该条命令不要求输入密码 |
| `/usr/bin/systemctl restart nginx` | 只允许这一条命令，参数写死 |

管理组的名字两套发行版不一样：Debian 与 Ubuntu 用 `sudo` 组，RHEL、Rocky、AlmaLinux 用 `wheel` 组。把用户加进错误的组，等于没给权限。

日常用法：

```bash
sudo -l                          # 列出当前用户被允许执行的命令
sudo systemctl restart nginx     # 以 root 执行一条命令
sudo -i                          # 切到 root 的登录 shell, 环境变量一并换成 root 的
sudo -u www-data -H bash         # 以另一个用户身份开 shell
```

`su` 与 `su -` 的区别同理：`su` 只换身份、保留当前环境，`PATH` 还是普通用户的，常出现"找不到 `/sbin` 下的命令"；`su -` 会加载目标用户的登录环境。日常更推荐 `sudo -i`。

sudo 的记录在 `/var/log/auth.log`（Debian 系）或 `/var/log/secure`（RHEL 系）。"谁重启了服务"这类问题，先查这里。

## SSH 登录

密钥登录比密码安全，也更适合自动化。生成与分发：

```bash
ssh-keygen -t ed25519 -C "app@host"     # 生成密钥对, 私钥不要离开本机
ssh-copy-id app@host                    # 把公钥追加到目标机的 ~/.ssh/authorized_keys
```

没装 `ssh-copy-id` 时手工追加也一样，前提是对方已有一条能用的登录通道：

```bash
cat ~/.ssh/id_ed25519.pub | ssh app@host 'mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'
```

权限不对，sshd（SSH 服务端进程）会直接拒绝使用密钥，这是"配了密钥还是让我输密码"最常见的原因：

| 路径 | 要求 |
| --- | --- |
| 家目录 | 组与其他人不可写 |
| `~/.ssh` | `700` |
| `~/.ssh/authorized_keys` | `600` |

服务端加固改 `/etc/ssh/sshd_config`：

```text
PubkeyAuthentication yes
PasswordAuthentication no
PermitRootLogin no
AllowUsers app deploy
```

改之前先留一个已登录的会话不要关，否则配置写错会把自己锁在门外。改完先校验再重载：

```bash
sshd -t                       # 语法校验, 无输出即通过
systemctl reload sshd         # 重载配置, 不断开已有连接
```

Ubuntu 22.04 之后 `/etc/ssh/sshd_config` 顶部有 `Include /etc/ssh/sshd_config.d/*.conf`，这个目录里单独放的小配置（drop-in）会覆盖主文件里的同名项。改了没生效时，先看这个目录。

SSH 的协议流程、客户端配置与端口转发，见同章的《SSH：登录、密钥与端口转发》。

## 常见问题

- **提示 `app is not in the sudoers file`**：用户不在 `sudo`（Debian 系）或 `wheel`（RHEL 系）组里，用 `usermod -aG` 加进去并重新登录；
- **配了密钥仍要密码**：检查 `~/.ssh` 与 `authorized_keys` 权限、家目录是否给了组写权限、服务端是否开着 `PubkeyAuthentication`；
- **改完组权限没变**：重新登录，或用 `newgrp` 临时切换；
- **删除账号后文件归属错乱**：uid 被新账号复用，删除前先用 `find -uid` 清理；
- **root 能登录但普通用户不行**：`/etc/shadow` 里哈希为 `!` 或 `*`、shell 是 `nologin`、或账号被 `passwd -l` 锁了。

## 要点

- 账号身份在 `/etc/passwd`，密码哈希与有效期在 `/etc/shadow`，都别手改；
- `usermod -aG` 的 `-a` 不能省，否则附加组会被整组替换；
- 组变更要重新登录才生效，排查时先确认当前会话里的 `id`；
- `sudoers` 必须用 `visudo` 编辑，命令位写具体路径可以把提权范围收窄；
- sudo 日志在 `auth.log` 或 `secure`，是"谁做了什么"的依据；
- SSH 加固先留会话、`sshd -t` 校验、再 `reload`，注意 `sshd_config.d` 的覆盖。

下一篇讨论磁盘、文件系统与挂载。
