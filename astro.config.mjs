import { satteri } from '@astrojs/markdown-satteri'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import { escapeStrayTagsPlugin } from './src/lib/markdown-escape-tags'
import { playgroundPlugin } from './src/lib/markdown-playground'
import { runPlugin } from './src/lib/markdown-run'
import { simPlugin } from './src/lib/markdown-sim'
import { glossaryTermsPlugin } from './src/lib/markdown-terms'

// 站内地址前缀:前端从 import.meta.env.BASE_URL 读,markdown 插件跑在 Node 侧读不到,
// 所以在这里定义一次、两边共用。目前站点部署在域名根路径。
const base = '/'

// 本机直连微软语音接口拿不到音频时,把 /api/tts 单独代理到线上:
//   TTS_PROXY=https://coding.flowdash.cn npm run dev
const ttsProxy = process.env.TTS_PROXY

export default defineConfig({
  site: 'https://coding.flowdash.cn',
  base,
  // Git 章从「前端」迁到「工程协作」一级分类后,旧地址 301 到新地址
  redirects: {
    '/frontend/git-internals': '/collab/git-internals',
    '/frontend/git-commands': '/collab/git-commands',
    '/frontend/git-branch': '/collab/git-branch',
    '/frontend/git-undo': '/collab/git-undo',
    '/frontend/git-remote': '/collab/git-remote',
    '/frontend/git-advanced': '/collab/git-advanced',
    '/frontend/git-message': '/collab/git-message',
    '/frontend/git-hooks': '/collab/git-hooks',
    '/frontend/git-pr': '/collab/git-pr',
  },
  // 构建输出目录可被环境变量覆盖(蓝绿发布用:构建到 dist-next,成功后再切):
  //   ASTRO_OUT_DIR=dist-next npm run build
  outDir: process.env.ASTRO_OUT_DIR ?? './dist',
  integrations: [
    react(),
    vue(),
    // 构建时自动生成 sitemap(首页 / 分类页 / 文章页 / glossary / about)。
    // /game 是纯前端演示的闯关游戏,没有可索引的正文,排除掉。
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/game'),
    }),
  ],
  markdown: {
    // 正文里的名词自动标注:文章 frontmatter 的 terms 指向 src/data/glossary/
    // escapeStrayTags:裸写的类型参数(如 List<Foo>)当行内代码,别让 <Object> 炸掉 h2 的闭合
    // playground:```js run 之类的代码块改写成可运行骨架(必须在 mdast 阶段:run 标记在 meta 上,Shiki 跑完就丢了)
    // run:```java result / ```bash terminal 改写成运行结果与模拟终端(同样吃 meta)
    // sim:```sim <name> 改写成可调参数模拟器骨架
    processor: satteri({
      mdastPlugins: [playgroundPlugin(), runPlugin(), simPlugin()],
      hastPlugins: [escapeStrayTagsPlugin(), glossaryTermsPlugin({ base })],
    }),
    // 双主题代码高亮:token 颜色只走 CSS 变量,由 html[data-theme] 决定用哪一套
    shikiConfig: {
      themes: { light: 'github-light-default', dark: 'github-dark-default' },
      defaultColor: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    server: {
      // 开发时 astro dev 跑在 4321,接口在 8787:同源代理过去,
      // 登录、闯关进度、模型配置这些 /api 请求才发得出去(生产是同域,不需要)
      proxy: {
        ...(ttsProxy
          ? { '/api/tts': { target: ttsProxy, changeOrigin: true, secure: false } }
          : {}),
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  },
})
