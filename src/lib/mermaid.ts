// 正文里的 mermaid 流程图:构建期保留为代码块(无 JS 也能读源码),
// 页面加载后按需引入 mermaid 渲染成 SVG,主题跟着 html[data-theme] 走。
// 渲染失败时退回代码块,不让一张图毁掉整篇正文。
// 点图进全屏层,SVG 按可用空间尽量放大,Esc / 点空白关闭。
// 不显示「放大」按钮:容器有 cursor: zoom-in,鼠标移上去已能看出可点。

const SELECTOR = 'pre[data-language="mermaid"]'

let seq = 0

function palette() {
  const light = document.documentElement.dataset.theme === 'light'
  return light
    ? {
        background: '#f6f4f1',
        primaryColor: '#f1eee9',
        primaryBorderColor: '#cfc8bf',
        primaryTextColor: '#1a1815',
        secondaryColor: '#e9e4dc',
        tertiaryColor: '#efece6',
        lineColor: '#8a8177',
        edgeLabelBackground: '#f6f4f1',
        clusterBkg: '#efece6',
        clusterBorder: '#cfc8bf',
        // gitGraph:git0..git7 控制提交点 / 分支线颜色,标签用深色压在色块上
        git0: '#e9a23b',
        git1: '#8250df',
        git2: '#0550ae',
        git3: '#116329',
        git4: '#953800',
        git5: '#b8412c',
        git6: '#6e7781',
        git7: '#8a5510',
        gitInv0: '#f6f4f1',
        gitInv1: '#f6f4f1',
        gitInv2: '#f6f4f1',
        gitInv3: '#f6f4f1',
        gitInv4: '#f6f4f1',
        gitInv5: '#f6f4f1',
        gitInv6: '#f6f4f1',
        gitInv7: '#f6f4f1',
        gitBranchLabel0: '#1a1408',
        gitBranchLabel1: '#f6f4f1',
        gitBranchLabel2: '#f6f4f1',
        gitBranchLabel3: '#f6f4f1',
        gitBranchLabel4: '#f6f4f1',
        gitBranchLabel5: '#f6f4f1',
        gitBranchLabel6: '#f6f4f1',
        gitBranchLabel7: '#f6f4f1',
        commitLabelColor: '#1a1815',
        commitLabelBackground: '#f6f4f1',
        tagLabelColor: '#8a5510',
        tagLabelBackground: '#fbfaf8',
        tagLabelBorder: '#cfc8bf',
      }
    : {
        background: '#0b0a09',
        primaryColor: '#1c1917',
        primaryBorderColor: '#3b352e',
        primaryTextColor: '#f5f2ee',
        secondaryColor: '#26221e',
        tertiaryColor: '#171412',
        lineColor: '#6b6257',
        edgeLabelBackground: '#0b0a09',
        clusterBkg: '#171412',
        clusterBorder: '#3b352e',
        git0: '#e9a23b',
        git1: '#d2a8ff',
        git2: '#79c0ff',
        git3: '#7ee787',
        git4: '#ffa657',
        git5: '#ff7b72',
        git6: '#8b949e',
        git7: '#f2b75e',
        gitInv0: '#0b0a09',
        gitInv1: '#0b0a09',
        gitInv2: '#0b0a09',
        gitInv3: '#0b0a09',
        gitInv4: '#0b0a09',
        gitInv5: '#0b0a09',
        gitInv6: '#0b0a09',
        gitInv7: '#0b0a09',
        gitBranchLabel0: '#1a1408',
        gitBranchLabel1: '#1a1408',
        gitBranchLabel2: '#1a1408',
        gitBranchLabel3: '#1a1408',
        gitBranchLabel4: '#1a1408',
        gitBranchLabel5: '#1a1408',
        gitBranchLabel6: '#1a1408',
        gitBranchLabel7: '#1a1408',
        commitLabelColor: '#f5f2ee',
        commitLabelBackground: '#0b0a09',
        tagLabelColor: '#f2b75e',
        tagLabelBackground: '#1c1917',
        tagLabelBorder: '#3b352e',
      }
}

export interface MermaidOverlayHandle {
  close: () => void
}

function buildOverlay(svg: SVGSVGElement): MermaidOverlayHandle {
  const overlay = document.createElement('div')
  overlay.className = 'lg-mermaid-overlay'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-label', '流程图全屏')

  const stage = document.createElement('div')
  stage.className = 'lg-mermaid-stage'
  const bar = document.createElement('header')
  bar.className = 'lg-mermaid-stage-bar'
  const title = document.createElement('span')
  title.textContent = '流程图 · 点空白或按 Esc 关闭'
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'lg-mermaid-close'
  close.textContent = '关闭'
  bar.append(title, close)
  const canvas = document.createElement('div')
  canvas.className = 'lg-mermaid-stage-canvas'
  stage.append(bar, canvas)
  overlay.append(stage)

  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.style.maxWidth = 'none'
  canvas.append(clone)

  const fit = () => {
    const vb = clone.viewBox.baseVal
    if (!vb.width || !vb.height) return
    const cs = getComputedStyle(canvas)
    const availW = canvas.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    const availH = canvas.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
    const scale = Math.min(availW / vb.width, availH / vb.height)
    clone.style.width = `${Math.floor(vb.width * scale)}px`
    clone.style.height = 'auto'
  }

  const dismiss = () => {
    overlay.remove()
    document.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', fit)
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') dismiss()
  }

  close.addEventListener('click', dismiss)
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) dismiss()
  })
  document.addEventListener('keydown', onKey)
  window.addEventListener('resize', fit)

  document.body.append(overlay)
  fit()
  return {
    close: () => {
      overlay.remove()
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', fit)
    },
  }
}

/**
 * 打开某张流程图的全屏放大层,返回句柄供调用方主动关闭(朗读跟随用)。
 * 手动点图和朗读自动放大走同一个入口,视觉与关闭方式完全一致;
 * mermaid 还是异步渲染中时短暂等待 SVG,最多 2 秒,渲染失败返回 null。
 */
export function openMermaidOverlay(host: HTMLElement): Promise<MermaidOverlayHandle | null> {
  const tryOpen = (): MermaidOverlayHandle | null => {
    const svg = host.querySelector('svg')
    return svg ? buildOverlay(svg) : null
  }
  const first = tryOpen()
  if (first) return Promise.resolve(first)
  return new Promise((resolve) => {
    const started = Date.now()
    const timer = window.setInterval(() => {
      const handle = tryOpen()
      if (handle || Date.now() - started > 2000) {
        window.clearInterval(timer)
        resolve(handle)
      }
    }, 150)
  })
}

export function setupMermaidBlocks() {
  const blocks = Array.from(document.querySelectorAll<HTMLPreElement>(SELECTOR))
  if (blocks.length === 0) return

  void (async () => {
    const { default: mermaid } = await import('mermaid')

    const renderAll = async () => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: { ...palette(), fontSize: '14px' },
        flowchart: { useMaxWidth: true },
      })
      for (const pre of blocks) {
        const next = pre.nextElementSibling
        let host = next instanceof HTMLElement && next.classList.contains('lg-mermaid') ? next : null
        if (!host) {
          const created = document.createElement('div')
          created.className = 'lg-mermaid'
          created.tabIndex = 0
          created.setAttribute('role', 'button')
          created.setAttribute('aria-label', '全屏查看流程图')
          const canvas = document.createElement('div')
          canvas.className = 'lg-mermaid-canvas'
          created.append(canvas)
          created.addEventListener('click', () => void openMermaidOverlay(created))
          created.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            void openMermaidOverlay(created)
          })
          pre.after(created)
          host = created
        }
        const id = `lg-mermaid-${seq++}`
        try {
          const { svg } = await mermaid.render(id, pre.textContent ?? '')
          host.querySelector('.lg-mermaid-canvas')!.innerHTML = svg
          pre.hidden = true
        } catch {
          // mermaid 解析失败会在 body 里留下临时节点,清掉再退回代码块
          document.getElementById(`d${id}`)?.remove()
          host.remove()
          pre.hidden = false
        }
      }
    }

    await renderAll()

    let timer: number | undefined
    new MutationObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void renderAll(), 120)
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  })()
}