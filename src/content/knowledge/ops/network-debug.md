---
title: 抓包与连通性排查
summary: '连通性问题按 DNS → 路由 → 端口 → TLS → HTTP 逐层验证，抓包用于确认“包到底有没有到”。本文给出 ip、ss、nmcli、nc、curl、openssl 与 tcpdump 的组合排查方法。'
category: ops
node: ops-network-debug
order: 3
level: 进阶
tags: [tcpdump, curl, TLS, 连通性, 排障]
updated: 2026-12-30
terms: ['tls', 'sni']
sources:
  - title: tcpdump Manual
    url: https://www.tcpdump.org/manpages/tcpdump.1.html
    note: 过滤表达式与抓包参数。
  - title: curl Manual
    url: https://curl.se/docs/manpage.html
    note: 连接、TLS 与请求阶段的调试输出。
  - title: OpenSSL s_client
    url: https://docs.openssl.org/master/man1/openssl-s_client/
    note: TLS 握手与证书链检查。
---

抓包不是第一步。先用廉价命令确认问题在哪一层，再决定要不要抓包。抓包的价值是回答“请求有没有到达这台机器、对端有没有回包”。

```mermaid
flowchart TD
  A["域名解析"] --> B["路由可达"]
  B --> C["端口连通"]
  C --> D["TLS 握手"]
  D --> E["HTTP 响应"]
  E --> F["应用日志"]
```

## 先看本机：地址、路由与监听

排查的第一步不是抓包，而是弄清这台机器自己是什么状态：有没有 IP、网关通不通、服务有没有真的监听。

```bash
ip -br addr          # 一块网卡一行：名字、状态、地址
ip route             # 路由表与默认网关
ss -lntp             # 本机在听哪些端口、哪个进程在听
nmcli device status  # NetworkManager 托管的网卡状态（RHEL / CentOS / Fedora 系）
nmcli connection show
```

- `ip -br addr` / `ip route`：确认地址与默认网关，没有 `default` 路由就走不出本网段；
- `ss -lntp`：看服务有没有监听、听在 `0.0.0.0` 还是 `127.0.0.1`（只听回环时外部必然连不上）；
- `nmcli device status` / `nmcli connection show`：看 NetworkManager 的网卡与连接配置；
- `nmcli` 是 NetworkManager 的命令行工具，**Debian / Ubuntu 默认用 netplan / systemd-networkd，没装 NetworkManager，也就没有 nmcli**——这是正常的，用 `ip` 与 `systemctl status networking` 即可。

## 逐层验证

```bash
dig api.example.com +short
ping -c 3 1.2.3.4
nc -vz 1.2.3.4 443
curl -v https://api.example.com/health
```

- `dig` 确认解析；
- `ping` 确认网络层（部分云主机禁 ICMP，不能作为唯一依据）；
- `nc -vz` 确认端口；
- `curl -v` 一次看到 DNS、连接、TLS 与 HTTP 全过程。

逐条跑一遍（输出为示例，域名与 IP 已替换）：

```bash terminal
$ dig api.example.com +short
203.0.113.10
$ nc -vz 203.0.113.10 443
Connection to 203.0.113.10 443 port [tcp/https] succeeded!
```

```commands
$ ip -br addr
lo               UNKNOWN        127.0.0.1/8 ::1/128
eth0             UP             10.0.0.12/24 fe80::5054:ff:fe12:3456/64
# note: -br 简写输出，一块网卡一行：接口名、状态、地址。
$ ip route
default via 10.0.0.1 dev eth0 proto static metric 100
10.0.0.0/24 dev eth0 proto kernel scope link src 10.0.0.12
# note: 第一行 default 是默认网关；没有它，公网地址一个都出不去。
$ ss -lntp
State  Recv-Q Send-Q Local Address:Port  Peer Address:Port  Process
LISTEN 0      511          0.0.0.0:80         0.0.0.0:*      users:(("nginx",pid=1234,fd=6))
LISTEN 0      511          0.0.0.0:443        0.0.0.0:*      users:(("nginx",pid=1234,fd=7))
LISTEN 0      128        127.0.0.1:3306       0.0.0.0:*      users:(("mysqld",pid=1834,fd=21))
# note: 0.0.0.0 对外监听；127.0.0.1 只有本机能连，外部连不上先看这里。
$ nmcli device status
DEVICE  TYPE      STATE                   CONNECTION
eth0    ethernet  connected               eth0
lo      loopback  connected (externally)  lo
# note: nmcli 是 NetworkManager 的客户端（RHEL / CentOS / Fedora 系常见）；Debian / Ubuntu 默认没有它，属正常。
$ nmcli connection show
NAME  UUID                                  TYPE      DEVICE
eth0  2f1c5a40-9b7e-4b1a-9d1e-1c2b3a4d5e6f  ethernet  eth0
# note: 改地址用 nmcli connection modify ...，改完 nmcli connection up eth0 生效。
$ dig api.example.com +short
203.0.113.10
# note: +short 只留解析结果，先确认域名指向对不对。
$ ping -c 3 203.0.113.10
PING 203.0.113.10 (203.0.113.10) 56(84) bytes of data.
64 bytes from 203.0.113.10: icmp_seq=1 ttl=57 time=12.4 ms
64 bytes from 203.0.113.10: icmp_seq=2 ttl=57 time=12.1 ms
64 bytes from 203.0.113.10: icmp_seq=3 ttl=57 time=12.6 ms

--- 203.0.113.10 ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2003ms
rtt min/avg/max/mdev = 12.100/12.367/12.600/0.216 ms
# note: 有的云主机禁 ICMP，ping 不通不一定代表服务连不上。
$ nc -vz 203.0.113.10 443
Connection to 203.0.113.10 443 port [tcp/https] succeeded!
$ curl -v https://api.example.com/health
*   Trying 203.0.113.10:443...
* Connected to api.example.com (203.0.113.10) port 443
* TLSv1.3 (OUT), TLS handshake, Client hello (1):
* TLSv1.3 (IN), TLS handshake, Server hello (2):
* SSL certificate verify ok.
> GET /health HTTP/2
> Host: api.example.com
< HTTP/2 200
< content-type: application/json
{"status":"ok"}
# note: 失败时看最后停在哪一段：DNS、TCP、TLS 还是 HTTP。
$ openssl s_client -connect api.example.com:443 -servername api.example.com
CONNECTED(00000003)
depth=2 C = US, O = Let's Encrypt, CN = R3
depth=1 C = US, O = Let's Encrypt, CN = R3
depth=0 CN = api.example.com
Verify return code: 0 (ok)
# note: 证书链与域名匹配看这里；-servername 不能省。
$ tcpdump -i eth0 -nn host 10.0.0.12 and port 3306 -c 3
tcpdump: verbose output suppressed, use -v[v]... for full protocol decode
listening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes
10:12:01.123456 IP 10.0.0.12.51234 > 10.0.0.5.3306: Flags [S], seq 3184021, win 64240, length 0
10:12:01.123789 IP 10.0.0.5.3306 > 10.0.0.12.51234: Flags [S.], seq 9012333, ack 3184022, win 65160, length 0
10:12:01.124001 IP 10.0.0.12.51234 > 10.0.0.5.3306: Flags [.], ack 1, win 501, length 0
# truncated
# note: 三次握手完成说明端口与回程都通；只有 SYN 没有 SYN-ACK 就查后端监听与防火墙。
```

## TLS 单独验证

```bash
openssl s_client -connect api.example.com:443 -servername api.example.com
```

关注：

- 证书链是否完整；
- 证书域名是否匹配；
- 握手使用的协议与加密套件；
- 是否因为系统时间偏差导致证书“未生效”。

SNI 必须带 `-servername`，否则多域名服务器可能返回默认证书。

## tcpdump

```bash
tcpdump -i eth0 -nn -A port 8080
tcpdump -i any -nn host 10.0.0.12 and port 3306 -c 20
tcpdump -i eth0 -nn -w /tmp/cap.pcap 'tcp[tcpflags] & tcp-syn != 0'
```

- `-nn` 不解析域名与端口名；
- `-A` 以文本显示载荷，`-w` 存 pcap 供 Wireshark 分析；
- 抓包需要 root 或 `CAP_NET_RAW`；
- 先缩小过滤条件，再扩大范围，避免把磁盘写满。

判断要点：

- 只有 SYN 没有 SYN-ACK：请求到了但对端没回，查后端监听与防火墙；
- 有 SYN-ACK 但客户端没 ACK：回程路由或防火墙问题；
- 三次握手完成但没有 HTTP 数据：应用层停滞；
- 大量 RST：端口未监听或被中间设备重置。

## 代理与 TLS 拦截

- 应用配置了代理，`curl` 直连正常、应用失败，检查 `HTTP_PROXY`/`NO_PROXY`；
- 公司网络做 TLS 拦截时，证书链会变成内部 CA，需要把 CA 装进信任库；
- 容器内证书与宿主机不同，排查时进入容器验证。

## 常见现象对照

| 现象 | 可能原因 |
| --- | --- |
| `Connection refused` | 端口未监听或被拒绝 |
| `Connection timed out` | 安全组、路由、包被丢弃 |
| `SSL certificate problem` | 证书链、域名或时间问题 |
| 502 Bad Gateway | 代理连不上后端 |
| 504 Gateway Timeout | 后端处理超时 |
| 偶发超时 | 丢包、backlog、连接池耗尽 |

## 排查顺序

1. 解析与端口，排除低级问题；
2. `curl -v` 看失败发生在哪个阶段；
3. TLS 问题用 `openssl s_client`；
4. 需要确认包流向时再抓包；
5. 抓包结论要结合应用日志与后端监听状态。

## 小结

- 先分层验证，再抓包；
- `curl -v` 是覆盖 DNS、连接、TLS 与 HTTP 的一条命令；
- `tcpdump` 回答“包有没有到、对端有没有回”；
- RST 与超时指向不同的网络问题；
- 代理与证书拦截是“本机正常、应用失败”的常见原因。
