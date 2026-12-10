// 闯关进度在本机的读写与单题记账。
//
// 两处共用同一份 localStorage:整关的 GameApp 和文章底部的 Practice。
// 错题本之所以能串起来,靠的就是这里同一个 key 与同一套 applyAnswer 规则。
// 只碰浏览器 API,不碰 astro:content(浏览器 island 也 import 得到)。

import type { GameProgress } from '../data/game/types'

export const GAME_STORAGE_KEY = 'lg-game:ai:v1'

export const emptyProgress: GameProgress = {
  levels: {},
  wrong: [],
  stats: { answered: 0, correct: 0, streak: 0, bestStreak: 0 },
}

export function loadGameProgress(): GameProgress {
  try {
    const raw = localStorage.getItem(GAME_STORAGE_KEY)
    if (!raw) return emptyProgress
    const parsed = JSON.parse(raw) as Partial<GameProgress>
    return {
      levels: parsed.levels ?? {},
      wrong: Array.isArray(parsed.wrong) ? parsed.wrong : [],
      stats: { ...emptyProgress.stats, ...(parsed.stats ?? {}) },
    }
  } catch {
    return emptyProgress
  }
}

export function saveGameProgressLocal(progress: GameProgress): void {
  try {
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // 隐私模式下写不进去,游戏照常能玩,只是刷新后进度丢了
  }
}

/** 答一题之后的进度变化:记账 + 维护错题本 + 连对 */
export function applyAnswer(prev: GameProgress, questionId: string, ok: boolean): GameProgress {
  const wrong = new Set(prev.wrong)
  if (ok) wrong.delete(questionId)
  else wrong.add(questionId)

  const streak = ok ? prev.stats.streak + 1 : 0
  return {
    levels: prev.levels,
    wrong: [...wrong],
    stats: {
      answered: prev.stats.answered + 1,
      correct: prev.stats.correct + (ok ? 1 : 0),
      streak,
      bestStreak: Math.max(prev.stats.bestStreak, streak),
    },
  }
}
