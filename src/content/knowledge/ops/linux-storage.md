---
title: 磁盘、文件系统与挂载
summary: '磁盘写满、inode 耗尽、空间删了不释放、新盘挂不上，是同一类问题的不同表现。本文说明块设备与分区的识别、ext4 与 xfs 的取舍、挂载与 /etc/fstab、LVM 扩容流程、swap 的设置，以及 IO 饱和与常见报错的排查顺序。'
category: ops
node: ops-linux-storage
order: 10
level: 入门
tags: [Linux, 磁盘, 文件系统, 挂载, LVM, swap]
updated: 2026-12-13
terms: ['inode']
sources:
  - title: Linux man-pages · mount(8)
    url: https://man7.org/linux/man-pages/man8/mount.8.html
    note: 挂载语法与常用选项。
  - title: Linux man-pages · fstab(5)
    url: https://man7.org/linux/man-pages/man5/fstab.5.html
    note: 开机挂载表六个字段的定义。
  - title: Linux man-pages · lvextend(8)
    url: https://man7.org/linux/man-pages/man8/lvextend.8.html
    note: 逻辑卷扩容与 -r 自动调整文件系统。
  - title: Linux man-pages · iostat(1)
    url: https://man7.org/linux/man-pages/man1/iostat.1.html
    note: await、%util 等 IO 指标的含义。
---

新盘从"插上"到"能写"要走四步：识别设备、分区、格式化、挂载。日常故障大多出在挂载与容量这两步。

## 识别设备

块设备是按固定大小的块读写数据的存储设备，硬盘、SSD、云盘都是；`/dev/sda` 这类设备文件是它在系统里的入口。文件系统负责在块设备上组织文件，规定文件名、目录、权限和数据块怎么存放；ext4、xfs 是两种具体实现。

```bash
lsblk                 # 块设备树: 设备、分区、大小、挂载点
lsblk -f              # 加上文件系统类型与 UUID
blkid                 # 每个分区的 UUID 与类型
df -hT                # 已挂载文件系统的容量与类型
```

设备名有两种常见形态：SATA 与 SAS 盘是 `/dev/sda`、`/dev/sdb`，NVMe 盘是 `/dev/nvme0n1`，它们的分区分别是 `/dev/sda1` 与 `/dev/nvme0n1p1`。云主机的数据盘通常是新设备，名字可能是 `/dev/vdb` 或 `/dev/nvme1n1`。

`UUID` 是格式化时生成的一串唯一编号，`blkid` 列出的就是它；写 `/etc/fstab` 时用它指认设备，比设备名稳定。

格式化前必须确认设备名：`mkfs` 不做确认，直接覆盖。分不清时用 `lsblk` 看容量与挂载点，认准是那块新盘再动手。

## 分区与格式化

分区是把一块盘切成几个独立的区域，每个区域可以单独格式化、挂载；格式化是在分区上建立文件系统，会清空原有数据。分区表记录每个分区的起止位置，MBR 较旧，GPT 较新，支持大于 2TB 的磁盘和更多分区。

```bash
fdisk /dev/sdb               # 交互式分区, GPT 分区表用 gdisk
mkfs.ext4 /dev/sdb1          # 格式化成 ext4
mkfs.xfs /dev/sdb1           # 格式化成 xfs
```

ext4 与 xfs 的取舍：

| | ext4 | xfs |
| --- | --- | --- |
| 默认发行版 | Debian、Ubuntu | RHEL、Rocky、AlmaLinux |
| 缩容 | 支持，但需要卸载 | 不支持，只能扩 |
| 大量小文件 | 表现稳定 | 目录操作偏慢 |
| 大文件与并行写 | 一般 | 更擅长 |
| 扩容命令 | `resize2fs` | `xfs_growfs` |

已经跑起来的系统不要为了"哪个更好"去换文件系统。运维上真正要记住的约束是：xfs 不能缩。

## 挂载

挂载就是把一个文件系统接到目录树里的某个目录上，这个目录叫挂载点。接上之后，访问该目录就是访问那块盘。Linux 没有盘符，新盘必须先挂载才能读写。

```bash
mkdir -p /data
mount /dev/sdb1 /data        # 挂载
mount -o remount,rw /data    # 重新挂载并改选项
umount /data                 # 卸载
findmnt /data                # 确认挂载状态与来源设备
```

卸载时报 `target is busy`，说明有进程正在用这个目录：

```bash
fuser -vm /data              # 看是谁在用
lsof +D /data                # 同上, 列出打开的文件
```

处理掉占用进程再卸载；实在停不掉可以用 `umount -l` 先摘掉挂载点，等占用结束后再真正卸载。

挂载选项里常用的两个：`noatime` 不再记录访问时间，减少写放大；`nofail` 让设备不存在时不阻塞开机，数据盘与网络盘建议加上，否则盘掉了机器会卡在启动阶段。

## 开机自动挂载

写进 `/etc/fstab`，一行六个字段：

```text
UUID=6f1b2c3d  /data  ext4  defaults,nofail  0  2
```

| 字段 | 含义 |
| --- | --- |
| `UUID=...` | 设备的唯一编号，用 `blkid` 查；不用 `/dev/sdb1`，因为设备名会随插拔顺序变化 |
| `/data` | 挂载点 |
| `ext4` | 文件系统类型 |
| `defaults,nofail` | 挂载选项 |
| `0` | dump 备份标记，一般写 0 |
| `2` | 开机自检顺序，根分区是 1，数据盘写 2，0 表示不检 |

改完立刻验证，不要等下次重启：

```bash
mount -a                     # 按 fstab 挂载全部未挂载项
findmnt /data                # 确认已挂载且来源是那块盘
```

`/etc/fstab` 写错会导致开机卡在 emergency shell（只剩一个维护 shell 的救援环境）。真进去了，用 `mount -o remount,rw /` 把根分区改成可写，修好 fstab 再重启。

## 容量与 inode

inode（索引节点）是文件系统给每个文件建的一条记录：权限、属主、大小、时间、数据块落在哪，都记在里面，唯独不记文件名。文件名放在目录里，目录记的是「文件名 → inode 编号」。每个文件至少占一个 inode，inode 的总数有上限（ext4 在格式化时就定死），所以小文件极多时，会出现磁盘还有空间、inode 先用完的情况。

```bash
df -h                 # 各文件系统的容量
df -i                 # inode 使用率
du -sh /var/*         # 各目录占用
du -ah /data | sort -rh | head -20   # 找出最大的文件, 限定目录否则很慢
```

`No space left on device` 有三种常见原因，容量只是其中一种：

1. **容量满**：`df -h` 里对应挂载点 100%；
2. **inode 耗尽**：`df -i` 里 `IUse%` 接近 100%，大量小文件（缓存目录、会话文件）最容易踩；
3. **文件已删但空间没释放**：进程还持有被删文件的句柄，`du` 算不到它，`df` 却算。

第三种最隐蔽：

```bash
lsof +L1 | head -20     # 列出链接数已归零、仍被打开的文件
```

处理办法是让持有它的进程重新打开日志（重启服务或发信号重载），或者直接重启该服务。

ext4 还会给 root 预留 5% 的块，普通用户把盘写到 95% 就会收到"空间不足"。真需要用满时用 `tune2fs -m 1 /dev/sdb1` 调低预留比例。

## LVM 扩容

LVM（逻辑卷管理）在物理盘和文件系统之间加了一层：物理盘做成物理卷，汇进卷组，再从卷组切出逻辑卷。扩容时不需要重新分区：

```bash
pvcreate /dev/sdc                          # 把新盘变成物理卷
vgextend vg_data /dev/sdc                  # 扩进卷组
lvextend -r -L +50G /dev/vg_data/lv_data    # 逻辑卷加 50G, -r 顺手把文件系统也扩了
df -h /data                                # 确认容量已生效
```

`-r` 会按文件系统类型自动执行 `resize2fs` 或 `xfs_growfs`。没带 `-r` 时要自己补一步：`resize2fs /dev/vg_data/lv_data` 或 `xfs_growfs /data`。

缩容风险高得多：xfs 根本不支持；ext4 要先卸载、`e2fsck -f` 检查、`resize2fs` 缩小、再 `lvreduce`，顺序错了就是数据损坏。生产环境尽量只扩不缩。

## swap

swap 是磁盘上划出的一块空间，内存不够时，内核把暂时不用的内存数据挪到这里，腾出内存给活跃进程。它能让系统扛过短时的内存峰值，但速度比内存慢得多。

```bash
swapon --show         # 当前启用的 swap
free -h               # 内存与 swap 用量
mkswap /dev/sdb2      # 把分区做成 swap
swapon /dev/sdb2      # 启用
```

开机启用同样写 `/etc/fstab`，类型是 `swap`、挂载点写 `none`：

```text
UUID=2c9a8f10  none  swap  sw  0  0
```

swap 有用，但不是内存的替代品。`vm.swappiness` 越大，内核越倾向于把不常用的内存换出去；数据库服务器通常调低它，避免查询被换出内存拖慢。swap 持续增长同时 `available` 见底，才是内存不足的信号；`free` 很小但 `available` 充足是正常现象。

## IO 排查

容量没满也可能慢，瓶颈在 IO：

```bash
iostat -x 1 5         # 各设备的读写速率、await、%util
iotop -oP             # 正在读写的进程, 需要 root
pidstat -d 1 5        # 进程的读写速率
```

`await` 是单次 IO 的平均耗时，`%util` 接近 100% 且 `await` 明显升高，说明磁盘已经饱和。云盘还要看是不是撞到了实例规格的 IOPS（每秒读写次数）或吞吐上限：这时 `%util` 不高、`await` 却很高，换更大的盘型比优化应用更有效。

## 常见问题

- **磁盘写满但 `du` 算不出大文件**：先 `lsof +L1` 查被删除仍被持有的文件；
- **`df` 有空间却报空间不足**：查 `df -i` 的 inode，以及 ext4 的预留块；
- **重启后挂载点空了**：只做了 `mount`，没写 `/etc/fstab`，或 fstab 里用了会变的设备名；
- **文件系统变成只读**：多是磁盘错误，`dmesg -T | grep -i "I/O error"` 确认；`fsck`（文件系统检查工具）必须先卸载再跑；
- **LVM 扩容后 `df` 没变**：只扩了逻辑卷没扩文件系统，补 `resize2fs` 或 `xfs_growfs`。

## 要点

- 新盘的四步是识别、分区、格式化、挂载，格式化前必须用 `lsblk` 认准设备名；
- ext4 可缩、xfs 只能扩，扩容用 `lvextend -r` 一步到位；
- 挂载点要在重启后仍然存在，就得写 `/etc/fstab` 并用 `mount -a` 验证，设备用 UUID；
- 空间不足先分清容量、inode、被删除仍被占用三种情况；
- 容量正常但响应慢，看 `iostat` 的 `await` 与 `%util`，别只盯着剩余空间。

下一篇讨论进程、端口与系统资源的观测方法。
