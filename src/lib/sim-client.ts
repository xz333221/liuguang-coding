// 模拟器客户端：页面上每个 [data-sim] 骨架找到同名模块，把控件与结果挂上去。
//
// 和 Playground / 运行结果一样用 data-* + 全局 script，不依赖 React/Vue 水合。
// 幂等：已挂载过的块打上 data-sim-ready，重复调用不会绑两遍。

import { isSimName, type SimName } from './sim-meta'
import { mountBoxModel } from './sim/box-model'
import { mountContextWindow } from './sim/context-window'
import { mountEventLoop } from './sim/event-loop'
import { mountFlex } from './sim/flex'
import { mountGc } from './sim/gc'
import { mountGitFlows } from './sim/git-flows'
import { mountSampling } from './sim/sampling'
import { mountThreadPool } from './sim/thread-pool'

type Mount = (root: HTMLElement, config: Record<string, unknown>) => void

const REGISTRY: Record<SimName, Mount> = {
  sampling: mountSampling,
  'context-window': mountContextWindow,
  'event-loop': mountEventLoop,
  'thread-pool': mountThreadPool,
  gc: mountGc,
  'box-model': mountBoxModel,
  flex: mountFlex,
  'git-flows': mountGitFlows,
}

function readConfig(node: HTMLElement): Record<string, unknown> {
  const raw = node.querySelector<HTMLScriptElement>('[data-sim-config]')?.textContent ?? '{}'
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    // 构建期已经校验过 JSON，这里只防御被手工改坏的页面
  }
  return {}
}

export function setupSims(root: ParentNode = document): void {
  for (const node of Array.from(
    root.querySelectorAll<HTMLElement>('[data-sim]:not([data-sim-ready])'),
  )) {
    node.dataset.simReady = 'true'
    const name = node.dataset.sim ?? ''
    const body = node.querySelector<HTMLElement>('[data-sim-body]')
    if (!body || !isSimName(name)) continue

    try {
      REGISTRY[name](body, readConfig(node))
    } catch (error) {
      body.replaceChildren()
      const message = document.createElement('p')
      message.className = 'lg-sim-note lg-sim-note--warn'
      message.textContent = '模拟器初始化失败，控制台里有错误详情。'
      body.append(message)
      console.error(`[sim] ${name} mount failed`, error)
    }
  }
}
