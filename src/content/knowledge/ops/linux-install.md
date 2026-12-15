---
title: 在 Windows 上安装 Ubuntu（WSL 2）
summary: '在 Windows 上练 Linux 最省事的路径是 WSL 2：一条命令装好 Ubuntu，不需要双系统，也不必维护完整虚拟机。本文说明安装前提、安装与首次启动流程、版本与内核的验证方式、systemd 与文件互通的配置、内存上限的调整，以及常见错误码的处理与分发版的备份还原。'
category: ops
node: ops-linux-install
order: 5
level: 入门
tags: [Linux, WSL, Ubuntu, Windows, 环境搭建]
updated: 2026-12-12
terms: []
sources:
  - title: Microsoft Learn · 安装 WSL
    url: https://learn.microsoft.com/zh-cn/windows/wsl/install
    note: 安装命令、-d 参数、发行版列表与首次启动的账号创建流程。
  - title: Microsoft Learn · WSL 的基本命令
    url: https://learn.microsoft.com/zh-cn/windows/wsl/basic-commands
    note: 版本切换、导出、导入、注销与默认用户的语法与选项。
  - title: Microsoft Learn · 使用 systemd 通过 WSL 管理 Linux 服务
    url: https://learn.microsoft.com/zh-cn/windows/wsl/systemd
    note: systemd 的最低版本要求、wsl.conf 配置与生效方式。
  - title: Microsoft Learn · 排查适用于 Linux 的 Windows 子系统问题
    url: https://learn.microsoft.com/zh-cn/windows/wsl/troubleshooting
    note: 各错误码的含义、虚拟化与虚拟机平台功能的检查方式。
---

在 Windows 上练 Linux，最省事的路径不是双系统，也不是装一台完整虚拟机，而是 WSL 2：Windows 提供一个轻量虚拟机，里面跑的是真实的 Linux 内核，`wsl --install` 一条命令即可把 Ubuntu 装好。本文说明安装前提、安装与首次启动的流程、验证方式、systemd 与文件互通的配置，以及常见错误码的处理与分发版的备份还原。

## 三种方式的选择

| 方式 | 隔离程度 | 启动成本 | 适用场景 |
| --- | --- | --- | --- |
| WSL 2 | 轻量虚拟机，与 Windows 共享网络和文件 | 秒级 | 日常练习、开发环境、需要频繁在两侧切换 |
| 完整虚拟机 | 独立硬件抽象，有快照 | 分钟级 | 需要完整桌面、内核模块实验、多节点组网 |
| 双系统 | 物理隔离 | 需重启切换 | 性能敏感场景，不作为学习首选 |

WSL 2 与 WSL 1 的差别在于内核：WSL 1 是系统调用翻译层，WSL 2 是真正的 Linux 内核跑在 Hyper-V（Windows 自带的虚拟机监控程序）之上。凡是依赖内核行为的操作（`iptables`、`strace`、容器、`systemd`），只有在 WSL 2 下才成立。

## 前提条件

安装前需要满足三项条件，缺一项都会在安装或启动阶段报错：

- Windows 10 版本 2004（内部版本 19041）及以上，或 Windows 11；
- CPU 支持并已在 BIOS 中开启虚拟化（Intel VT-x、AMD-V），WSL 2 还要求二级地址转换（SLAT）；
- 以管理员身份运行安装命令。

检查虚拟化是否开启，可以在任务管理器「性能」页看 CPU 一栏是否显示「虚拟化：已启用」，或用 PowerShell 查询：

```powershell
bcdedit /enum | findstr -i hypervisorlaunchtype
```

若输出为 `hypervisorlaunchtype Off`，说明虚拟机监控程序被禁用，需要以管理员身份执行 `bcdedit /set hypervisorlaunchtype Auto` 后重启。

## 安装

以管理员身份打开 PowerShell，执行：

```powershell
wsl --install -d Ubuntu-24.04
```

`-d` 指定要安装的发行版，`wsl --install` 不带 `-d` 时默认安装 Ubuntu。发行版名称必须与在线列表完全一致，先查一遍可以避免拼错：

```powershell
wsl --list --online
```

该命令会自动启用两项 Windows 可选功能——「适用于 Linux 的 Windows 子系统」与「虚拟机平台」——并安装 WSL 内核。整个过程需要重启一次才能生效。

安装过程停在 `0.0%` 是常见现象，通常是发行版包下载受阻。改用 `--web-download` 从在线源获取而不是走 Microsoft Store：

```powershell
wsl --install --web-download -d Ubuntu-24.04
```

若系统已经装过 WSL，`wsl --install` 只会打印帮助文本，此时用 `wsl --install -d Ubuntu-24.04` 或 `wsl --update` 继续。

## 首次启动与账号

重启后第一次打开 Ubuntu（开始菜单里的图标，或在 PowerShell 里执行 `wsl`），控制台会先解压文件系统，随后要求输入用户名与密码。这一步容易被误解：

- 这里的用户名与密码是 **Linux 侧的新账号**，与 Windows 账户无关，也不需要相同；
- 该账号会被自动加入 `sudo` 组，日常操作用它提权，不要以 root 身份长期工作；
- 密码输入时不回显，看不到字符是正常行为。

设置完成后验证身份与权限：

```bash
whoami
id
```

`id` 的输出中应包含 `sudo` 组。若日后需要改默认登录用户：

```bash
# 在 Windows 侧执行；仅对商店安装的发行版有效
ubuntu2404 config --default-user <用户名>
```

导入的分发版没有可执行启动器，这个命令不适用，需要在 `/etc/wsl.conf` 中用 `[user]` 段指定默认用户。

## 验证环境

安装是否真正可用，看三个层面。

版本与状态，在 PowerShell 中：

```powershell
wsl --list --verbose
```

输出中每个发行版都有 `STATE` 与 `VERSION` 两列，`VERSION` 应为 `2`：

```text
  NAME            STATE           VERSION
* Ubuntu-24.04    Running         2
```

行首的 `*` 表示默认发行版。WSL 自身的版本用 `wsl --version` 查看；如果这条命令报 `Invalid command line option: --version`，说明 WSL 版本过旧，执行 `wsl --update` 升级。

Linux 侧的内核与发行版信息：

```bash
uname -r
cat /etc/os-release
```

`uname -r` 应返回带 `microsoft` 标识的内核版本（如 `6.6.87.2-microsoft-standard-WSL2`），这正是 WSL 2 跑真实内核的证据；`/etc/os-release` 中的 `VERSION_ID` 应为 `24.04`。

默认版本若被设为 WSL 1，可以单独转换，但转换耗时较长，务必先备份：

```powershell
wsl --set-default-version 2
wsl --set-version Ubuntu-24.04 2
```

## systemd

新版 `wsl --install` 安装的 Ubuntu 已默认以 systemd（Linux 的启动与服务管理程序）作为 PID 1（内核启动的第一个用户态进程）。用 `systemctl status` 验证，能正常输出即无需配置。

若返回 `System has not been booted with systemd as init system (PID 1). Can't operate`，说明仍在用 WSL 自带的 init。处理方式要求 WSL 版本不低于 0.67.6（`wsl --version` 可查），然后在发行版内编辑 `/etc/wsl.conf`：

```bash
sudo nano /etc/wsl.conf
```

写入：

```ini
[boot]
systemd=true
```

保存后必须完全关闭 WSL 实例才生效，仅在窗口里 `exit` 不够：

```powershell
wsl --shutdown
```

重新进入后再执行 `systemctl status`，应能看到 systemd 管理的服务列表。启用 systemd 后，WSL 的 init 进程会变为 systemd 的子进程，服务的启停与开机自启行为与裸机 Linux 一致，这一点决定了能否在本机练习「进程常驻」类内容。

## 文件互通

两个方向都能访问，但语义不同：

- WSL 访问 Windows 盘符：挂载在 `/mnt/c`、`/mnt/d` 等路径下；
- Windows 访问 Linux 文件系统：资源管理器地址栏输入 `\\wsl.localhost\Ubuntu-24.04`，或 `\\wsl$\Ubuntu-24.04`。

跨文件系统的读写要经过一层转换，大量小文件操作（`node_modules`、`git status`、编译产物）会明显变慢。因此项目代码应放在 Linux 侧的家目录，而不是 `/mnt/c` 下的 Windows 目录；只把需要共享的素材放在挂载点上。

WSL 2 默认会占用最多一半的物理内存，且不会主动归还。长时间开发时如果发现 Windows 侧内存吃紧，在用户目录下建 `.wslconfig` 限制上限：

```ini
[wsl2]
memory=8GB
processors=4
```

改完同样需要 `wsl --shutdown` 后重启才生效。注意这个文件是全局的，影响所有发行版。

## 备份与还原

WSL 的分发版可以整体导出为 tar 包，这是练习时敢做破坏性操作的底气：

```powershell
# 先关闭，避免导出到一半的文件系统状态
wsl --shutdown

# 导出快照
wsl --export Ubuntu-24.04 D:\wsl\ubuntu-24.04-20261212.tar

# 从快照导入成一个新发行版（不要覆盖原名称）
wsl --import Ubuntu-backup D:\wsl\Ubuntu-backup D:\wsl\ubuntu-24.04-20261212.tar
```

导入后的发行版会出现在 `wsl -l -v` 列表里，名称是 `Ubuntu-backup`，两个环境互不影响：原环境改坏了，从备份重新导入即可，不必重装。

彻底删除一个发行版用 `wsl --unregister`，该操作会连同其中所有数据永久删除，执行前务必确认名称：

```powershell
wsl --unregister Ubuntu-backup
```

## 常见错误码

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `WslRegisterDistribution failed with error: 0x80370102` | 未启用虚拟机平台，或 BIOS 中虚拟化未开启 | 开启 BIOS 虚拟化；启用「虚拟机平台」可选功能后重启 |
| `WslRegisterDistribution failed with error: 0x8007019e` | 未启用「适用于 Linux 的 Windows 子系统」可选组件 | 在「启用或关闭 Windows 功能」中勾选该项后重启 |
| `Error: 0x1bc` | WSL 2 内核组件缺失或过期 | 执行 `wsl --update`；旧系统可手动安装内核更新包 |
| 安装卡在 `0.0%` | 发行版包下载受阻 | 改用 `wsl --install --web-download -d Ubuntu-24.04` |
| `Error: 0x80040306` | 使用了旧版控制台 | 在 cmd 标题栏右键「属性」，取消勾选「使用旧版控制台」 |
| `Error: 0x80040154` | Windows 更新后 WSL 可选功能被禁用 | 重新启用该功能后重启 |
| `wsl` 不被识别为命令 | 可选组件未装，或在 ARM64 上从 32 位进程调用 | 重装可选组件；改用 `wsl.exe` 或命令提示符 |

错误码 `0x80370102` 最常见，且往往被误判成 WSL 安装失败。它的实际含义是虚拟机无法启动，属于虚拟化层面而非发行版层面的问题，重装发行版不会解决。

## 要点

- 在 Windows 上练 Linux 首选 WSL 2：真实内核、秒级启动、与 Windows 共享文件与网络；
- 前提是 Windows 10 2004 及以上、BIOS 已开虚拟化、以管理员身份安装；
- `wsl --install -d Ubuntu-24.04` 一条命令完成，默认安装 Ubuntu 时可省略 `-d`；
- 首次启动创建的是 Linux 新账号，自动加入 `sudo` 组，与 Windows 账户无关；
- 用 `wsl -l -v` 确认版本列为 `2`，用 `uname -r` 确认内核带 `microsoft` 标识；
- systemd 在 `wsl --install` 装的 Ubuntu 上默认可用，否则写 `[boot] systemd=true` 并 `wsl --shutdown`；
- 代码放 Linux 侧家目录，跨文件系统操作大量小文件会明显变慢；
- 用 `wsl --export` 做快照，`wsl --import` 导入成新发行版，删除用 `wsl --unregister`；
- `0x80370102` 是虚拟化问题，不是 WSL 安装问题，重装发行版无效。

环境就绪后，下一篇从文件、权限与目录结构开始：登录 Linux 后最先要读懂的那几列输出。
