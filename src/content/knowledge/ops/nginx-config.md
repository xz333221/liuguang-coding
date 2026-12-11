---
title: Nginx server / location 与常见配置
summary: 'Nginx 的配置按 main、events、http、server、location 分层，location 的匹配顺序决定请求落到哪段逻辑。本文给出静态站点、反向代理、SPA 回退与常见指令的写法。'
category: ops
node: ops-nginx-config
order: 1
level: 进阶
tags: [Nginx, server, location, proxy_pass, try_files]
updated: 2026-11-26
terms: ['spa']
sources:
  - title: Nginx Documentation · Beginner's Guide
    url: https://nginx.org/en/docs/beginners_guide.html
    note: 配置层级、server 与 location 的基本用法。
  - title: Nginx Documentation · ngx_http_core_module
    url: https://nginx.org/en/docs/http/ngx_http_core_module.html
    note: location 匹配规则与 root/alias。
---

Nginx 的配置问题多数是请求落到了错误的 location：静态文件被代理走、SPA 路由 404、`alias` 与 `root` 混用。先把匹配顺序弄清楚。

```mermaid
flowchart TD
  A["请求 URI"] --> B{"= 精确匹配?"}
  B -->|是| C["命中并停止"]
  B -->|否| D{"^~ 前缀?"}
  D -->|是| E["命中并停止正则"]
  D -->|否| F["最长前缀"]
  F --> G{"有正则匹配?"}
  G -->|是| H["按顺序取第一个正则"]
  G -->|否| I["使用最长前缀"]
```

## 层级

```nginx
events {}

http {
    server {
        listen 80;
        server_name example.com;

        location / {
            root /var/www/site;
        }
    }
}
```

- `main`：全局指令；
- `events`：连接处理；
- `http`：HTTP 相关、可包含 upstream 与 include；
- `server`：一个虚拟主机；
- `location`：按 URI 分流。

## 静态站点

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/site;
    index index.html;

    location /assets/ {
        expires 7d;
        add_header Cache-Control "public";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

`try_files` 依次尝试文件、目录，最后回退到 `index.html`，这是 SPA 路由的标准写法。没有它，刷新子路由会 404。

`root` 与 `alias` 的区别：`root` 拼接完整 URI，`alias` 替换 location 前缀。`alias` 末尾是否带 `/` 会影响拼接结果，容易出错。

## 反向代理

```nginx
upstream app {
    server 10.0.0.11:3000;
    server 10.0.0.12:3000;
    keepalive 32;
}

server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://app;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
    }
}
```

- `proxy_pass` 末尾带 `/` 会替换 location 前缀，不带则原样转发；
- `Host`、`X-Forwarded-*` 要传给后端，否则应用拿不到真实域名与客户端 IP；
- `keepalive` 配合 `Connection ""` 复用后端连接；
- WebSocket 需要 `Upgrade` 与 `Connection` 头。

## 常见配置

- 请求体大小：`client_max_body_size 20m;`
- 超时：`proxy_connect_timeout`、`proxy_read_timeout`；
- 压缩：`gzip on; gzip_types ...;`
- 限流：`limit_req_zone` 与 `limit_req`；
- 访问日志格式：`log_format` 加 `$request_time` 与 `$upstream_response_time`。

## 常见问题

- **`root` 与 `alias` 混用**：路径多一层或找不到文件；
- **`location` 顺序误解**：正则按出现顺序，前缀按最长匹配；
- **`proxy_pass` 斜杠**：路径被截断或重复；
- **没有 `try_files`**：SPA 刷新 404；
- **`server_name` 未匹配**：请求落到默认站点；
- **配置改完未测试**：`nginx -t` 必须先执行。

改完配置的标准动作是「先测试、再平滑重载、最后用 curl 复核」（输出为示例）：

```bash terminal
$ nginx -t
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
$ nginx -s reload
```

```commands
$ nginx -t
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
# note: 语法或路径写错时这里就会失败，别跳过。
$ nginx -s reload
# note: reload 成功没有输出；它平滑加载新配置，不断开已有连接。
$ curl -I https://example.com/
HTTP/2 200 
server: nginx
content-type: text/html
cache-control: no-cache
$ curl -I https://example.com/assets/app.js
HTTP/2 200 
server: nginx
content-type: application/javascript
cache-control: public
expires: Wed, 16 Dec 2026 10:00:00 GMT
# note: 静态目录命中 expires 7d，缓存头生效。
$ curl -I https://example.com/orders/123
HTTP/2 200 
server: nginx
content-type: text/html
# note: SPA 子路由刷新也返回 200，说明 try_files 回退到 index.html 了。
$ systemctl status nginx --no-pager
● nginx.service - A high performance web server and a reverse proxy server
     Loaded: loaded (/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: active (running) since Wed 2026-12-09 09:12:03 CST; 3h 2min ago
# truncated
```

## 小结

- 配置按 main/events/http/server/location 分层；
- location 匹配有明确优先级，精确与前缀优先于正则；
- SPA 用 `try_files` 回退，反向代理要传 Host 与转发头；
- `root` 与 `alias` 语义不同，路径拼接要核对；
- 每次改配置先 `nginx -t`，再平滑重载。
