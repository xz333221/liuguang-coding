import type { InterviewCategory } from '../types'
import { cssGroup, htmlGroup } from './html-css'
import { jsGroup } from './javascript'
import { domGroup } from './dom'
import { mobileGroup } from './mobile'
import { networkSecurityGroup } from './network-security'
import { performanceGroup } from './performance'
import { vueGroup } from './vue'
import { engineeringGroup, nodeGroup } from './node-engineering'
import { practiceGroup } from './practice'

/**
 * 前端:题目按一份「前端工程师」JD 的八条要求拆组。
 * 组的顺序按面试常见路径排:HTML / CSS → 移动端 → JS 核心 → DOM 与请求
 * → 网络与安全 → 渲染与性能 → 框架 → Node → 工程化 → 架构与项目表达。
 */
export const frontendInterview: InterviewCategory = {
  id: 'frontend',
  name: '前端',
  intro: '按一份前端工程师 JD 的八条要求逐条拆题:每题先给一句话答案供背诵，再给展开讲解供理解，最后列出可能的追问。',
  role: '前端工程师 · 3 年以上大型 web 研发经验 · 技能标签 CSS / HTML5 / JavaScript / Vue / Node.js',
  jd: [
    '大学本科以上学历、3 年以上大型 web 研发经验。',
    '精通 H5、CSS 等网页制作技术，熟悉页面架构和布局，对 CSS / JavaScript 性能优化、解决多浏览器兼容性问题有一定的经验。',
    '精通 JavaScript、Node.js，有良好的程序设计和架构能力。',
    '理解并掌握 JavaScript 语言核心技术 DOM、BOM、Ajax、JSON 等，熟悉各类 JavaScript 框架（如 Vue / React 等），有实际使用经验，至少精通一种。',
    '精通各种 Web 前端技术，对符合 Web 标准的网站重构有丰富经验，有成功作品。',
    '有移动端 H5 页面开发经验，熟悉 PC 和 H5 端的 web 适配，有页面和性能部署和优化经验。',
    '熟悉页面架构和布局，对表现与数据分离、Web 语义化等有深刻理解，对 HTML5 / CSS3 等技术有一定了解，对用户体验、交互操作流程及用户需求有深入理解。',
    '了解 ES6 及前端工程化相关工具。',
  ],
  groups: [
    htmlGroup,
    cssGroup,
    mobileGroup,
    jsGroup,
    domGroup,
    networkSecurityGroup,
    performanceGroup,
    vueGroup,
    nodeGroup,
    engineeringGroup,
    practiceGroup,
  ],
}