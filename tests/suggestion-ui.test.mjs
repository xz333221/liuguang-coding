// 「提建议」浮窗的页面级自测 + 截图(截图输出到 shots/)。
// 依赖:复用本机其它仓库装好的 playwright-core + ms-playwright 浏览器缓存,不在本仓库安装。
// 跑法:先起 dev(npm run dev -- --port 4399),再 node tests/suggestion-ui.test.mjs
import { createRequire } from 'node:module'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const shotsDir = join(here, '..', 'shots')
if (!existsSync(shotsDir)) mkdirSync(shotsDir)

const require = createRequire('d:/workspace/gitee_workspace/flowdash-admin/package.json')
const { chromium } = require('playwright-core')
const executablePath = 'C:/Users/xuze/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'

const BASE = 'http://localhost:4399'
const PAGE = `${BASE}/bigdata/bigdata-cdc/`

let failed = 0
function check(name, cond, extra = '') {
  if (cond) console.log(`  ok  ${name}`)
  else {
    failed++
    console.log(`FAIL  ${name} ${extra}`)
  }
}

const browser = await chromium.launch({ executablePath, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
// 站点开了平滑滚动,无头验证要关掉,不然滚动事件持续几分钟
await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }).catch(() => {})

await page.goto(PAGE, { waitUntil: 'networkidle', timeout: 60000 })

const fab = page.locator('.lg-suggest-fab')
await fab.waitFor({ state: 'visible', timeout: 15000 })

// 悬浮按钮和「问一问」的相对位置:同一水平线、在其左侧
const fabBox = await fab.boundingBox()
const chatBox = await page.locator('.lg-chat-fab').boundingBox()
check('悬浮按钮在「问一问」左侧', fabBox.x + fabBox.width < chatBox.x, JSON.stringify({ fabBox, chatBox }))
check(
  '同一水平线(垂直中心差 < 4px)',
  Math.abs(fabBox.y + fabBox.height / 2 - (chatBox.y + chatBox.height / 2)) < 4,
)
check('比「问一问」略小', fabBox.height < chatBox.height && fabBox.width < chatBox.width)
await page.screenshot({ path: join(shotsDir, 'suggestion-closed.png') })

// 点开浮窗
await fab.click()
const panel = page.locator('.lg-suggest-panel')
await panel.waitFor({ state: 'visible', timeout: 5000 })
await page.screenshot({ path: join(shotsDir, 'suggestion-open.png') })

// 文章上下文自动拼进内容
const content = await page.locator('.lg-suggest-area').inputValue()
check('内容自动带上文章标题', content.includes('《CDC：binlog 捕获与 Flink CDC》'), JSON.stringify(content.slice(0, 120)))
check('内容自动带上页面地址', content.includes('/bigdata/bigdata-cdc/'))

// 分段按钮切换
await page.locator('.lg-suggest-kinds button', { hasText: '纠错' }).click()
check(
  '类型切到「纠错」',
  (await page.locator('.lg-suggest-kinds button[aria-pressed="true"]').textContent())?.trim() === '纠错',
)

// dev server 没有 /api/suggestion,提交会得到非 2xx:应显示失败原因而不是崩掉
await page.locator('.lg-suggest-input').first().fill('测试标题')
await page.locator('.lg-suggest-send').click()
await page.locator('.lg-suggest-error').waitFor({ state: 'visible', timeout: 8000 })
check('失败时展示后端原因', ((await page.locator('.lg-suggest-error').textContent()) || '').length > 0)
await page.screenshot({ path: join(shotsDir, 'suggestion-error.png') })

// Escape 收起
await page.keyboard.press('Escape')
await panel.waitFor({ state: 'hidden', timeout: 3000 })
check('Escape 收起浮窗', true)

// 问答面板打开时,悬浮按钮应跟着左移,不被面板盖住
// (两颗按钮的位移都带 0.32s 过渡,等动画收敛后再量)
await page.locator('.lg-chat-fab').click()
await page.waitForTimeout(1000)
const fabBox2 = await fab.boundingBox()
const chatBox2 = await page.locator('.lg-chat-fab').boundingBox()
check(
  '问答面板打开后悬浮按钮跟着左移',
  fabBox2.x < fabBox.x - 100 && fabBox2.x + fabBox2.width < chatBox2.x,
  JSON.stringify({ fabBox2, chatBox2 }),
)
await page.screenshot({ path: join(shotsDir, 'suggestion-chat-open.png') })
await page.keyboard.press('Escape')

// 窄屏:问答面板全屏打开时悬浮按钮应隐藏
await page.setViewportSize({ width: 480, height: 860 })
await page.waitForTimeout(400)
await page.locator('.lg-chat-fab').click()
await page.waitForTimeout(1000)
const fabVisible = await fab.isVisible()
check('窄屏 + 问答打开 → 悬浮按钮隐藏', !fabVisible)
await page.screenshot({ path: join(shotsDir, 'suggestion-mobile.png') })

await browser.close()
console.log(failed ? `\n${failed} 个用例失败` : '\n全部通过')
process.exit(failed ? 1 : 0)
