---
title: MCP 与外部能力接入
summary: 'MCP 用一套标准协议把 AI 应用与外部工具、数据源连接起来：Host 负责交互与授权，Client 与 Server 一对一通信，Server 暴露 tools、resources 与 prompts。传输支持 stdio 与 HTTP，接入时要管好权限、白名单与提示注入风险。'
category: ai
node: ai-mcp
order: 10
level: 进阶
tags: [MCP, Model Context Protocol, 工具接入, Host, Server]
updated: 2026-12-08
mindmap: mcp.mindmap.json
terms: ['rpc']
sources:
  - title: Model Context Protocol · Specification
    url: https://modelcontextprotocol.io/specification
    note: MCP 的架构、传输、工具与资源协议规范。
  - title: Anthropic · Introducing MCP
    url: https://www.anthropic.com/news/model-context-protocol
    note: MCP 的设计目标与 Host / Client / Server 分工。
  - title: MCP · GitHub
    url: https://github.com/modelcontextprotocol
    note: 官方 SDK、参考实现与示例服务器。
---

每个 AI 应用都自己对接数据库、文件系统、Git、浏览器，重复劳动且难以复用。MCP（Model Context Protocol）把「模型如何发现与调用外部能力」标准化：工具提供方实现一次 Server，任何支持 MCP 的 Host 都能接入。

## 三个角色

MCP 采用 Host / Client / Server 架构：

| 角色 | 职责 | 例子 |
|---|---|---|
| Host | 承载用户交互、管理会话、决定授权 | Claude Desktop、IDE、Agent 应用 |
| Client | 与某个 Server 维持一对一连接 | Host 内部为每个 Server 创建的连接器 |
| Server | 暴露工具、资源与提示模板 | 文件系统、数据库、Git、搜索服务 |

一个 Host 可以连接多个 Server，每个 Server 对应一个 Client。Server 只负责提供能力，不直接接触用户；是否调用、是否授权由 Host 决定。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 340" role="img" aria-label="MCP 架构：Host 内含多个 Client，分别通过 stdio 或 HTTP 连接文件系统、数据库、Git 等 Server">
    <defs>
      <marker id="mcpArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="328" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="36" font-size="12.5" fill="var(--muted)">一个 Host 可以同时连接多个 MCP Server</text>
    <rect x="32" y="58" width="260" height="240" rx="12" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="162" y="84" font-size="12.5" fill="var(--ink)" text-anchor="middle">Host（AI 应用）</text>
    <text x="162" y="104" font-size="10.5" fill="var(--muted)" text-anchor="middle">用户交互 / 会话 / 授权</text>
    <rect x="56" y="124" width="212" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="162" y="153" font-size="11" fill="var(--ink)" text-anchor="middle">Client A</text>
    <rect x="56" y="190" width="212" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="162" y="219" font-size="11" fill="var(--ink)" text-anchor="middle">Client B</text>
    <rect x="56" y="256" width="212" height="30" rx="6" fill="var(--canvas)" stroke="var(--line)" />
    <text x="162" y="276" font-size="10.5" fill="var(--muted)" text-anchor="middle">模型调用与工具结果回填</text>
    <rect x="420" y="70" width="308" height="58" rx="9" fill="var(--accent)" fill-opacity="0.24" stroke="var(--accent)" />
    <text x="574" y="94" font-size="12" fill="var(--ink)" text-anchor="middle">文件系统 Server</text>
    <text x="574" y="114" font-size="10" fill="var(--muted)" text-anchor="middle">tools: read_file / write_file</text>
    <rect x="420" y="150" width="308" height="58" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="574" y="174" font-size="12" fill="var(--ink)" text-anchor="middle">数据库 Server</text>
    <text x="574" y="194" font-size="10" fill="var(--muted)" text-anchor="middle">tools: query / list_tables</text>
    <rect x="420" y="230" width="308" height="58" rx="9" fill="var(--canvas)" stroke="var(--line)" />
    <text x="574" y="254" font-size="12" fill="var(--ink)" text-anchor="middle">Git / 搜索 Server</text>
    <text x="574" y="274" font-size="10" fill="var(--muted)" text-anchor="middle">tools / resources / prompts</text>
    <g stroke="var(--accent)" stroke-width="1.5">
      <line x1="272" y1="148" x2="414" y2="99" marker-end="url(#mcpArrow)" />
      <line x1="272" y1="155" x2="414" y2="179" marker-end="url(#mcpArrow)" />
      <line x1="272" y1="162" x2="414" y2="259" marker-end="url(#mcpArrow)" />
    </g>
    <text x="340" y="132" font-size="10" fill="var(--muted)" text-anchor="middle">stdio</text>
    <text x="340" y="200" font-size="10" fill="var(--muted)" text-anchor="middle">HTTP / SSE</text>
    <text x="32" y="320" font-size="11" fill="var(--muted)">Server 可以本地进程（stdio）或远程服务（HTTP）；授权与工具白名单由 Host 控制。</text>
  </svg>
  <figcaption>MCP 把「工具怎么暴露」标准化：Server 提供能力，Host 统一管理连接、授权与调用，应用不再为每个工具写一套适配。</figcaption>
</figure>

## Server 暴露的三类能力

- **tools（工具）**：可被模型调用的动作，如查数据库、发请求、读文件。每个工具有名称、描述与参数 Schema。
- **resources（资源）**：可被读取的数据，如文件内容、表结构、配置。资源通常带 URI 与 MIME 类型。
- **prompts（提示模板）**：预置的提示片段，方便 Host 复用常见任务。

多数接入场景先做 tools；resources 适合让用户显式选择要带入的上下文；prompts 更像快捷指令，使用频率较低。

## 传输方式

| 传输 | 适用 | 特点 |
|---|---|---|
| stdio | 本地进程 | Host 启动 Server 子进程，通过标准输入输出通信，部署简单，适合本地工具 |
| Streamable HTTP | 远程服务 | 通过 HTTP 请求与流式响应通信，支持多客户端，需处理鉴权与网络 |
| SSE（旧） | 远程服务 | 早期方案，逐步被 Streamable HTTP 取代 |

本地开发优先用 stdio，调试方便；线上多用户场景用 HTTP，并加认证、限流与审计。

## 生命周期与能力协商

连接建立后先做初始化：双方交换协议版本与能力（支持 tools / resources / prompts 的哪些子集），再开始调用。调用过程是 JSON-RPC 风格的消息：请求带 id 与方法名，响应带结果或错误。

工程上要处理：

- 连接超时与重连；
- Server 重启后的工具列表刷新；
- 工具调用失败的降级；
- 多 Server 同名工具的命名冲突。

## 安全要点

MCP 把外部能力接进模型，风险面随之扩大：

1. **工具白名单**：只允许配置过的 Server 与工具，禁止动态加载未知来源；
2. **最小权限**：数据库 Server 用只读账号，文件 Server 限制目录；
3. **用户确认**：写文件、发消息、删除数据这类操作必须显式确认；
4. **提示注入**：Server 返回的网页、邮件、文件内容可能包含恶意指令，Host 要把它们当数据，不当系统指令；
5. **凭据管理**：密钥放环境变量或密钥管理服务，不写进 Server 代码与日志；
6. **审计**：记录谁在什么时候调用了哪个工具、参数与结果。

## 接入实践

以本地文件 Server 为例，配置通常包含命令、参数与环境变量：

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/data/docs"],
      "env": {}
    }
  }
}
```

接入后先在 Host 里查看工具列表，用测试目录验证读写边界，再逐步放开权限。生产环境建议自建 Server，按业务接口封装，不直接暴露数据库或 Shell。

## 小结

- MCP 用 Host / Client / Server 三层把 AI 应用与外部能力解耦；
- Server 暴露 tools、resources、prompts 三类能力，本地用 stdio，远程用 HTTP；
- 连接先做能力协商，运行中处理重连、刷新与同名冲突；
- 安全靠白名单、最小权限、用户确认、凭据管理与审计；
- 外部内容一律按不可信输入处理，防止提示注入。