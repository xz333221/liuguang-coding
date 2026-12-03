// 线上验收:coding.flowdash.cn(站点 + 服务端接口)
const base = process.argv[2] ?? 'https://coding.flowdash.cn'

const targets = [
  ['首页', `${base}/`],
  ['知识点页', `${base}/python/binding/`],
  ['前端知识点页', `${base}/frontend/a11y-aria/`],
  ['闯关游戏页', `${base}/game/`],
  ['术语表', `${base}/glossary/`],
  ['面试题总览', `${base}/interview/`],
  ['前端面试题', `${base}/interview/frontend/`],
  ['导图 JSON', `${base}/mindmaps/a11y-aria.mindmap.json`],
  ['健康检查', `${base}/api/health`],
  ['供应商预设', `${base}/api/ai-model/providers`],
  ['已存模型', `${base}/api/ai-model/models/saved`],
  ['落地页(存档)', `${base}/about/`],
]

for (const [label, url] of targets) {
  try {
    const response = await fetch(url, { redirect: 'follow' })
    const type = response.headers.get('content-type') ?? ''
    const text = await response.text()
    const title = text.match(/<title>([\s\S]*?)<\/title>/)
    const summary = type.includes('json') ? text.slice(0, 120) : title ? title[1].trim() : `${text.length}B`
    console.log(`${label}: ${response.status} · ${summary}`)

    if (label === '知识点页') {
      console.log('   问答岛:', /ChatPanel/.test(text), '| 模型配置岛:', /ModelConfigDialog/.test(text))
    }

    if (label === '闯关游戏页') {
      console.log('   闯关岛:', /GameApp/.test(text), '| 侧栏入口:', /href="[^"]*\/game\/"/.test(text))
    }

    if (label === '前端面试题') {
      // marked 的 renderer 返回 Promise 会被拼成 [object Promise],代码块全废;这里守住
      const questions = (text.match(/data-qa[\s>]/g) ?? []).length
      const blocks = (text.match(/<pre class="shiki/g) ?? []).length
      console.log('   题数:', questions, '| 代码块:', blocks, '| Promise 泄漏:', text.includes('[object Promise]'))
    }
  } catch (error) {
    console.log(`${label}: ERR ${error.message}`)
  }
}
