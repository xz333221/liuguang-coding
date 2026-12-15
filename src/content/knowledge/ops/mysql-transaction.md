---
title: 事务、隔离级别与 MVCC
summary: '事务把一组写操作捆成原子单元；隔离级别决定并发事务之间能看到什么。InnoDB 用 undo log 与 read view 实现 MVCC，理解快照读与当前读才能解释“同一行两次读结果不同”。'
category: ops
node: ops-mysql-transaction
order: 1
level: 进阶
tags: [MySQL, 事务, ACID, 隔离级别, MVCC]
updated: 2026-11-24
terms: ['isolation-level']
sources:
  - title: MySQL 8.4 Reference Manual · InnoDB Transaction Model
    url: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-model.html
    note: 事务、隔离级别与一致性读的官方说明。
  - title: MySQL 8.4 Reference Manual · Transaction Isolation Levels
    url: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
    note: 四种隔离级别的行为与默认值。
  - title: MySQL 8.4 Reference Manual · Consistent Nonlocking Reads
    url: https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html
    note: 快照读与 read view 的实现。
---

事务解决的是“要么全成功、要么全失败”，隔离级别解决的是“并发事务互相能看到多少”。两者共同决定并发写入时的正确性与性能，也是长事务、死锁与复制延迟的根源之一。

```mermaid
stateDiagram-v2
  [*] --> Active
  Active --> Committed: COMMIT
  Active --> RolledBack: ROLLBACK
  Active --> Active: 继续读写
  Committed --> [*]
  RolledBack --> [*]
```

## ACID

- **原子性**：事务内的操作要么全部生效，要么全部回滚，靠 undo log 实现；
- **一致性**：约束、外键与业务规则在事务前后都成立；
- **隔离性**：并发事务之间按隔离级别互相可见或不可见；
- **持久性**：提交后的数据不因崩溃丢失，靠 redo log 与刷盘策略保证。

InnoDB 的日志体系是理解事务的基础：redo log 保证崩溃恢复，undo log 支持回滚与 MVCC。MyISAM 不支持事务，选引擎时不要只看“能用”。

## 隔离级别

```sql
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
SELECT @@transaction_isolation;
```

| 级别 | 脏读 | 不可重复读 | 幻读 | 说明 |
| --- | --- | --- | --- | --- |
| READ UNCOMMITTED | 可能 | 可能 | 可能 | 很少使用 |
| READ COMMITTED | 否 | 可能 | 可能 | 很多互联网业务的默认选择 |
| REPEATABLE READ | 否 | 否 | InnoDB 下基本避免 | MySQL 默认 |
| SERIALIZABLE | 否 | 否 | 否 | 并发性能最差 |

InnoDB 默认 `REPEATABLE READ`。它通过 MVCC 让同一事务内的快照读看到一致的数据，并用 next-key lock 处理当前读的幻读问题。

## 快照读与当前读

- **快照读**：普通 `SELECT`，读取事务开始时的 read view；
- **当前读**：`SELECT ... FOR UPDATE`、`SELECT ... LOCK IN SHARE MODE`、`UPDATE`、`DELETE`，读取最新提交版本并加锁。

```sql
START TRANSACTION;

SELECT amount FROM orders WHERE id = 1;          -- 快照读
SELECT amount FROM orders WHERE id = 1 FOR UPDATE; -- 当前读，加排他锁

COMMIT;
```

这解释了一个常见现象：同一事务里两次普通查询结果一致，但 `FOR UPDATE` 能看到其他事务刚提交的值。

<figure class="lg-figure">
  <svg class="lg-diagram" viewBox="0 0 760 380" role="img" aria-label="MVCC 的版本链与 ReadView：每行记录通过 roll_ptr 串起旧版本，快照读沿版本链找第一个可见版本">
    <defs>
      <marker id="mvccArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
      </marker>
    </defs>
    <rect x="6" y="6" width="748" height="368" rx="20" fill="var(--panel)" stroke="var(--line-strong)" />
    <text x="32" y="38" font-size="12.5" fill="var(--muted)">MVCC：每行有版本链，快照读按 ReadView 挑可见版本</text>
    <rect x="32" y="56" width="330" height="92" rx="10" fill="var(--canvas)" stroke="var(--line-strong)" />
    <text x="48" y="82" font-size="12.5" fill="var(--ink)">ReadView（事务第一次快照读时生成）</text>
    <text x="48" y="106" font-size="11.5" fill="var(--muted)">m_ids：当时活跃的事务 id 列表</text>
    <text x="48" y="128" font-size="11.5" fill="var(--muted)">min_trx_id / max_trx_id / creator_trx_id</text>
    <text x="32" y="188" font-size="12" fill="var(--muted)">沿版本链从新到旧，找到第一个可见版本</text>
    <rect x="32" y="206" width="210" height="92" rx="10" fill="var(--accent)" fill-opacity="0.26" stroke="var(--accent)" />
    <text x="137" y="232" font-size="12.5" fill="var(--ink)" text-anchor="middle">当前行</text>
    <text x="137" y="254" font-size="11.5" fill="var(--muted)" text-anchor="middle">trx_id = 90</text>
    <text x="137" y="276" font-size="11.5" fill="var(--muted)" text-anchor="middle">amount = 300</text>
    <rect x="284" y="206" width="210" height="92" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="389" y="232" font-size="12.5" fill="var(--ink)" text-anchor="middle">undo 版本 v2</text>
    <text x="389" y="254" font-size="11.5" fill="var(--muted)" text-anchor="middle">trx_id = 80</text>
    <text x="389" y="276" font-size="11.5" fill="var(--muted)" text-anchor="middle">amount = 200</text>
    <rect x="536" y="206" width="184" height="92" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.55" />
    <text x="628" y="232" font-size="12.5" fill="var(--ink)" text-anchor="middle">undo 版本 v1</text>
    <text x="628" y="254" font-size="11.5" fill="var(--muted)" text-anchor="middle">trx_id = 70</text>
    <text x="628" y="276" font-size="11.5" fill="var(--muted)" text-anchor="middle">amount = 100</text>
    <line x1="246" y1="252" x2="278" y2="252" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mvccArrow)" />
    <line x1="498" y1="252" x2="530" y2="252" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mvccArrow)" />
    <text x="262" y="244" font-size="10.5" fill="var(--muted)" text-anchor="middle">roll_ptr</text>
    <text x="514" y="244" font-size="10.5" fill="var(--muted)" text-anchor="middle">roll_ptr</text>
    <text x="32" y="330" font-size="12" fill="var(--muted)">trx_id 小于 min_trx_id 且已提交的版本可见；落在 m_ids 里的版本要跳过。旧版本都在 undo log 里。</text>
    <text x="32" y="356" font-size="12" fill="var(--muted)">长事务会让旧 ReadView 与 undo 版本长期保留，是 undo 膨胀、purge 变慢与复制延迟的常见原因。</text>
  </svg>
  <figcaption>快照读并不加锁：它拿事务开始时的 ReadView，沿 undo 版本链找到对自己可见的那一版。</figcaption>
</figure>
## MVCC 的代价

- undo log 需要保留旧版本，长事务会让 undo 空间持续增长；
- 快照太旧会影响 purge 线程，进而拖慢整体性能；
- 长事务持有锁与旧 read view，是复制延迟与锁等待的常见原因。

排查长事务：

```sql
SELECT trx_id, trx_started, trx_mysql_thread_id, trx_query
FROM information_schema.innodb_trx
ORDER BY trx_started;
```

## 使用约定

1. 事务只包住必要的写操作，远程调用、文件上传不要放进来；
2. 显式 `START TRANSACTION` 与 `COMMIT`，不要依赖自动提交的偶然行为；
3. 事务内避免等待用户输入或调用外部接口；
4. 高并发写入按固定顺序访问行，减少死锁；
5. 批量操作分批提交，控制单事务行数。

## 小结

- ACID 由 undo/redo 与隔离机制共同保证；
- 默认 RR，通过 MVCC 提供一致性快照，当前读才加锁；
- 快照读与当前读的差异能解释大部分“读到旧值”的疑问；
- 长事务会同时放大 undo、锁等待与复制延迟，必须监控。
