// 面试题的数据形状。
//
// 一道题写三层,对应三种用法:
//   brief     一句话答案 —— 背的时候先记这句,面试开口也先说这句
//   answer    展开讲解(markdown)—— 理解用,把"为什么"和边界条件说清
//   followups 追问 —— 面试官顺着这题往下问的方向,用来自查盲区
// see 指向站内已有的知识点,想深挖时直接跳过去,不在这里重复长正文。

export type QuestionLevel = '基础' | '进阶' | '深入'

export interface InterviewQuestion {
  /** 全站唯一,同时是分类页上的锚点 id */
  id: string
  /** 题干,按面试官的口吻写 */
  question: string
  level: QuestionLevel
  /** 一句话答案 */
  brief: string
  /** 展开讲解,markdown;代码块走 Shiki,和正文同一套双主题 */
  answer: string
  /** 顺着这题可能被追问的方向 */
  followups?: string[]
  /** 想深入看哪几篇知识点,写成 <分类>/<文件名>,例如 frontend/browser-reflow */
  see?: string[]
}

/** 一组题:一个面试话题,对应 JD 里的一条或几条要求 */
export interface InterviewGroup {
  id: string
  name: string
  intro: string
  /** 对应 JD 的第几条要求(1 起) */
  jd: number[]
  questions: InterviewQuestion[]
}

/** 一个方向:前端、后端…… 各自一个页面 /interview/<id>/ */
export interface InterviewCategory {
  id: string
  name: string
  intro: string
  /** 题目来源说明:哪个岗位、什么级别 */
  role: string
  /** JD 原文逐条,页面顶部对照展示 */
  jd: string[]
  groups: InterviewGroup[]
}