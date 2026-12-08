# AdSense 接入笔记（coding.flowdash.cn）

> 2026-12-08 · 给 coding.flowdash.cn 申请 Google AdSense 时留下的作业记录。

## 为什么这个站先送审

| 站 | 内容 | 抓取 | 近 8 天真实访问（去 bot） | 结论 |
| --- | --- | --- | --- | --- |
| **coding.flowdash.cn** | 514 个预渲染知识点页 + 术语表 + 面试题 | Astro 静态 HTML，robots 全允许 | 629 个独立 IP | ✅ 首个送审 |
| blog.flowdash.cn | 46 篇原创技术长文 | 首页是 SPA，正文靠 JS | 212 个独立 IP | 过审后再加 |
| luoxian.flowdash.cn | AI 资讯流，更新频繁 | 好 | 约 20 IP（多为巡检） | ⚠️ AI 生成/聚合内容，风险高 |
| hot.flowdash.cn | 热点聚合，682 个页面 | 好 | 3370 个独立 IP（最高） | ❌ 抓取/聚合内容，最容易被判低价值 |

AdSense 一个账号先填一个网站，过审后可以继续添加其它站点。

## 送审前已经补齐的东西（2026-12-08）

| 项目 | 位置 | 说明 |
| --- | --- | --- |
| 隐私政策 | `/privacy/`（`src/pages/privacy.astro`） | 访问日志、Cookie/本地存储、Google AdSense 数据使用、退出个性化广告的链接 |
| 关于本站 | `/about/`（`src/pages/about.astro`） | 内容来源与编辑原则、广告说明、联系邮箱 `569552263@qq.com` |
| 页脚入口 | `src/layouts/DocsLayout.astro` | 每页底部都有「关于本站 / 隐私政策」链接 |
| 广告位骨架 | `src/components/ads/AdSlot.astro` | 未配置 id 时**完全不渲染**；已接在文章页正文底部 |
| ads.txt | `public/ads.txt` | 占位注释，过审后填 pub id |
| 环境变量 | `.env.example` | `PUBLIC_ADSENSE_CLIENT` / `PUBLIC_ADSENSE_SLOT` |

## 审核通过后怎么接

1. AdSense 后台 →「网站」→ 添加 `coding.flowdash.cn`，按提示完成站点验证。
2. 在 `.env`（仓库根，不进仓库）里加两行：
   ```
   PUBLIC_ADSENSE_CLIENT=ca-pub-xxxxxxxxxxxxxxxx
   PUBLIC_ADSENSE_SLOT=xxxxxxxxxx
   ```
   广告单元用「自适应（Display）」类型；`AdSlot.astro` 默认读 `PUBLIC_ADSENSE_SLOT` 这一个 id。
3. 把 `public/ads.txt` 里注释掉的那行改成自己的 `pub-xxxx` 并取消注释。
4. 发布：`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy-on-windows.ps1 -SkipInstall`
5. 验收：文章页底部出现标了「广告」的区块；`curl -I https://coding.flowdash.cn/ads.txt` 返回 200。
6. AdSense 后台等 24–48 小时看「网站」状态与 ads.txt 状态变绿。

## 一些经验

- AdSense 审核看的是「原创、有用、可导航」：正文页要有实质内容，不能是空壳 SPA；本站是 Astro 预渲染，HTML 里就有正文，这是最大的优势。
- 隐私政策里必须明写第三方广告（Google）会用 cookie，并给出退出个性化广告的入口，否则常见拒因就是「缺少隐私政策」。
- `about` 页要有可用的联系方式（真实邮箱），不要放 `example.com` 这类占位地址。
- 广告位不要放在没有内容的页面（分类索引、404、登录页都不放）。
- 中文技术站的 RPM 不高，初期流量下收益有限；真正决定收益的是 SEO 流量，接入前先把内容与更新节奏做厚。
