// 模拟器的名字、标题与说明。构建期（markdown-sim.ts）与客户端（sim-client.ts）
// 都要用，所以单独放一个不碰 DOM、不碰 astro:content 的模块。
//
// 新增模拟器时：这里加一条元信息，src/lib/sim/ 下写一个模块，再到 sim-client.ts
// 的注册表里挂上。名字就是正文里 ```sim <name> 的那一段。

export interface SimMeta {
  /** 工具条上的标题 */
  title: string
  /** 工具条上的一句话说明 */
  hint: string
}

export const SIM_META = {
  sampling: {
    title: '采样参数',
    hint: '温度、top-k、top-p 改变从概率分布里取样的方式，模型权重不变',
  },
  'context-window': {
    title: '上下文预算',
    hint: 'system、历史、文档、输出共用一份窗口预算，超出就要截断或检索',
  },
  'event-loop': {
    title: '事件循环',
    hint: '宏任务 → 清空微任务 → 渲染检查 → 下一个宏任务，可单步看顺序',
  },
  'thread-pool': {
    title: '线程池流转',
    hint: '先填核心线程，再进队列，队列满才扩到 max，最后才是拒绝',
  },
  gc: {
    title: '分代回收',
    hint: '对象在 Eden 出生，GC 后活下来的进 Survivor，年龄到了晋升 Old',
  },
  'box-model': {
    title: '盒模型',
    hint: '拖动尺寸看 content-box 与 border-box 各自把 width 算在哪一层',
  },
  flex: {
    title: 'Flex 布局',
    hint: '方向、对齐与 flex-grow 实时改一块真实布局，尺寸从渲染结果里读',
  },
  'git-flows': {
    title: '分支模型',
    hint: '三种模型各走一遍：拉分支、提交、合并、打 tag，看路径差在哪',
  },
} as const satisfies Record<string, SimMeta>

export type SimName = keyof typeof SIM_META

export const SIM_NAMES = Object.keys(SIM_META) as SimName[]

export function isSimName(value: string): value is SimName {
  return Object.prototype.hasOwnProperty.call(SIM_META, value)
}
