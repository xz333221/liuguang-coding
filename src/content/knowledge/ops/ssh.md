---
title: SSH：登录、密钥与端口转发
summary: 'SSH 把远程登录、文件传输与端口转发装进一条加密连接。本文说明连接与认证流程、known_hosts、密钥与 ssh-agent、客户端配置、本地/远程/动态转发、sshd 加固与常见报错。'
category: ops
node: ops-ssh
order: 4
level: 进阶
tags: [SSH, 密钥, 端口转发, sshd, 排障]
updated: 2026-12-15
terms: ['ssh']
sources:
  - title: OpenBSD manual · ssh(1)
    url: https://man.openbsd.org/ssh.1
    note: 客户端命令、认证方式、端口转发与调试参数的官方说明。
  - title: OpenBSD manual · ssh_config(5)
    url: https://man.openbsd.org/ssh_config.5
    note: 客户端配置项，包括 Host、ProxyJump 与 IdentitiesOnly。
  - title: OpenBSD manual · sshd_config(5)
    url: https://man.openbsd.org/sshd_config.5
    note: 服务端认证、转发与超时相关配置项。
  - title: RFC 4253 · SSH Transport Layer Protocol
    url: https://www.rfc-editor.org/rfc/rfc4253
    note: 版本交换、密钥交换与主机密钥的协议定义。
---

SSH 是一条加密的远程通道：登录服务器、传文件、把内网端口映射出来，都走同一个 TCP 连接。它替代的是 telnet、rsh、rcp 这些明文工具；默认端口 22，但端口号不是安全边界。

## 一次连接发生了什么

SSH 连接分两段：先建立加密通道，再确认「你是谁」。

```mermaid
sequenceDiagram
  participant C as 客户端
  participant S as 服务端
  C->>S: TCP 连接（默认 22）
  C->>S: 版本号交换
  C->>S: 密钥交换（DH / ECDH）
  S-->>C: 主机公钥 + 签名
  Note over C: 核对 known_hosts 里的主机指纹
  C->>S: 用户认证（公钥 / 密码）
  S-->>C: 认证通过，进入会话
```

第一段解决「信道不能被偷听、不能被篡改」。双方用 Diffie-Hellman（一种密钥协商算法，两边在不传输密钥本身的前提下算出同一个会话密钥）交换出临时密钥，之后的通信都用它加密。

第二段解决「对面是不是我要登录的那台机器、我有没有权限」。客户端先核对服务端的主机密钥，再用自己的用户密钥或密码认证。

## 主机密钥与 known_hosts

第一次连接某台机器时，SSH 会问：

```text
The authenticity of host 'example.com (203.0.113.10)' can't be established.
ED25519 key fingerprint is SHA256:...
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

输入 yes 后，主机公钥被写进 `~/.ssh/known_hosts`。以后再连，客户端用它确认对面还是同一台机器。

出现 `Host key verification failed` 或 `REMOTE HOST IDENTIFICATION HAS CHANGED` 时，先别删 known_hosts。可能是服务器重装、换了 IP，也可能是中间人攻击。到控制台核对指纹：

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub   # 在服务器上
ssh-keyscan -t ed25519 example.com | ssh-keygen -lf -   # 从客户端取并算指纹
```

两边一致，再用 `ssh-keygen -R example.com` 删掉旧记录重连；不一致就停下来查网络。

## 用户认证：密码与密钥

密码认证简单，但会被爆破，也无法自动化。生产环境通常只留公钥。

生成密钥对：

```bash
ssh-keygen -t ed25519 -C "app@host"   # 私钥 ~/.ssh/id_ed25519，公钥是同目录的 .pub
```

把公钥装到服务器：

```bash
ssh-copy-id app@host
```

没装 ssh-copy-id 时手工追加：

```bash
cat ~/.ssh/id_ed25519.pub | ssh app@host 'mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'
```

服务端对权限很敏感：家目录不能被组和其他人写，`~/.ssh` 是 `700`，`authorized_keys` 是 `600`。权限不对时，服务端日志里会出现 `Authentication refused: bad ownership or modes`。

私钥可以再加一层口令（passphrase）。每次输入太麻烦，就用 ssh-agent 把它加载进内存：

```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
ssh-add -l          # 看当前加载了哪些钥匙
```

`authorized_keys` 的每一行前面还能加限制，例如只允许某个来源 IP、只允许执行一条命令：

```text
from="203.0.113.0/24",no-port-forwarding ssh-ed25519 AAAA... deploy@ci
```

## 客户端配置

`~/.ssh/config` 可以把常用参数写成别名：

```text
Host prod
  HostName 203.0.113.10
  User deploy
  Port 2222
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 30
  IdentitiesOnly yes

Host db
  HostName 10.0.0.12
  User ubuntu
  ProxyJump prod
```

配置之后 `ssh prod` 等价于带上一整串参数。`ServerAliveInterval` 让客户端定期发心跳，避免 NAT 或防火墙把空闲连接掐掉；`IdentitiesOnly yes` 让客户端只试配置里指定的钥匙，避免 agent 里钥匙太多触发 `Too many authentication failures`。

## 常用命令

```bash
ssh app@host                 # 登录
ssh app@host 'df -h'         # 只执行一条命令，不分配终端
scp file.tar app@host:/tmp/  # 复制文件
sftp app@host                # 交互式传输
rsync -avz -e ssh ./dist/ app@host:/opt/app/dist/   # 增量同步
ssh -J jump@bastion app@host # 经跳板机登录
```

## 端口转发

SSH 的隧道能力经常被忽略：它能把远端端口搬到本地、把本地端口推到远端，或者直接开一个 SOCKS 代理。

| 方向 | 命令 | 用途 |
| --- | --- | --- |
| 本地转发 | `ssh -L 5432:db.internal:5432 prod` | 把远端的数据库映射到本机 5432 |
| 远程转发 | `ssh -R 8080:localhost:3000 prod` | 把本机 3000 暴露到远端 8080 |
| 动态转发 | `ssh -D 1080 prod` | 在本机开一个 SOCKS 代理 |
| 跳板 | `ssh -J bastion prod` | 经跳板机连内网机器 |

本地转发 `-L 本地端口:目标主机:目标端口` 里的目标主机是从 SSH 服务端那一侧解析的，不是从你本机解析。远程转发 `-R` 常用来把内网服务临时暴露到公网跳板机，默认只监听回环地址，要让外部访问还得配 `GatewayPorts`。

服务端能通过 `AllowTcpForwarding no` 关掉转发能力。

## 服务端配置

`/etc/ssh/sshd_config` 里最常改的几项：

```text
Port 22
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AllowUsers deploy app
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
```

改完先校验语法，再重载；重载不会断开已有连接，所以改之前留一个已登录的会话：

```bash
sshd -t
systemctl reload ssh    # Debian / Ubuntu；RHEL 系把 ssh 换成 sshd
```

Ubuntu 22.04 之后，`sshd_config` 顶部有 `Include /etc/ssh/sshd_config.d/*.conf`，这个目录里的 drop-in 会覆盖主文件里的同名项。改了没生效时先看这里；`sshd -T` 可以打印最终生效的配置，省得猜哪一层覆盖了哪一层。

## 常见报错

| 报错 | 常见原因 | 怎么查 |
| --- | --- | --- |
| `Connection refused` | sshd 没启动、端口不对、防火墙拒绝 | `systemctl status ssh`、`ss -lntp`、防火墙规则 |
| `Connection timed out` | 网络不通、安全组没放行 | `ping`、`traceroute`、云安全组 |
| `Permission denied (publickey)` | 密钥没带上、权限不对、服务端禁了公钥 | `ssh -vvv`、`authorized_keys`、sshd 日志 |
| `Host key verification failed` | 服务器重装或换了 IP | 核对指纹后更新 known_hosts |
| `Too many authentication failures` | agent 里钥匙太多 | `IdentitiesOnly yes`、`ssh-add -D` |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | 主机密钥变了，可能是攻击 | 先核对指纹，不要直接删记录 |

`ssh -vvv` 会把密钥交换、认证方式、试过哪些钥匙都打出来，是排查 SSH 问题的第一手材料。服务端对应看 `/var/log/auth.log` 或 `/var/log/secure`。

## 安全实践

- 禁用密码登录和 root 直登，只留公钥；
- 用普通账号登录，需要时再 `sudo`；
- 给私钥设 passphrase，并限制 `authorized_keys` 的来源与命令；
- 改默认端口只能减少扫描噪音，不能替代认证与防火墙；改端口要同步改防火墙与 SELinux 策略，否则新端口直接连不上；
- 公网 SSH 建议加 fail2ban 或云防火墙，限制尝试次数；
- 定期检查 `authorized_keys` 和登录日志，清理不再使用的钥匙。

## 要点

- SSH 先建立加密通道，再认证用户；主机密钥确认「是不是这台机器」，用户密钥确认「是不是这个人」；
- known_hosts 变化要先核对指纹，不要直接删；
- 私钥加 passphrase，用 ssh-agent 管理；`IdentitiesOnly yes` 能避免试错太多；
- `-L` 本地转发、`-R` 远程转发、`-D` SOCKS 代理、`-J` 跳板，四种用法覆盖大多数隧道需求；
- sshd 改完先 `sshd -t` 再 `reload`，注意 `sshd_config.d` 的覆盖；
- 排障先用 `ssh -vvv`，服务端看 auth 日志。

下一篇进入 HTTP：请求、响应与状态码。
