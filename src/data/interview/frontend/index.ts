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
 * 前端:题目按知识模块分组。
 * 组的顺序按面试常见路径排:HTML / CSS → 移动端 → JS 核心 → DOM 与请求
 * → 网络与安全 → 渲染与性能 → 框架 → Node → 工程化 → 架构与项目表达。
 */
export const frontendInterview: InterviewCategory = {
  id: 'frontend',
  name: '前端',
  intro: '按前端知识模块整理:每题先给一句话答案供背诵，再给展开讲解供理解，最后列出可能的追问。',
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