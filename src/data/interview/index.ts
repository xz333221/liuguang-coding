import type { InterviewCategory, InterviewGroup, InterviewQuestion } from './types'
import { frontendInterview } from './frontend'

export type { InterviewCategory, InterviewGroup, InterviewQuestion, QuestionLevel } from './types'

/** 面试题的方向,顺序就是侧栏与总览页的顺序 */
export const interviewCategories: InterviewCategory[] = [frontendInterview]

const byId = new Map(interviewCategories.map((category) => [category.id, category]))

export function findInterviewCategory(id: string): InterviewCategory | undefined {
  return byId.get(id)
}

export function questionsOf(category: InterviewCategory): InterviewQuestion[] {
  return category.groups.flatMap((group) => group.questions)
}

export function countQuestions(category: InterviewCategory): number {
  return category.groups.reduce((sum, group) => sum + group.questions.length, 0)
}

export function totalInterviewQuestions(): number {
  return interviewCategories.reduce((sum, category) => sum + countQuestions(category), 0)
}

/** 搜索索引用:把每道题连同它所属的方向与组一起摊平 */
export function allInterviewQuestions(): {
  question: InterviewQuestion
  group: InterviewGroup
  category: InterviewCategory
}[] {
  return interviewCategories.flatMap((category) =>
    category.groups.flatMap((group) =>
      group.questions.map((question) => ({ question, group, category })),
    ),
  )
}