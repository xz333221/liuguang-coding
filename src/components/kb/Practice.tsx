// 文章底部的「练一练」。
//
// 题目来自闯关题库(按 frontmatter 的 quiz 取),但这里只做单题:选完交卷,
// 当场判对错、给解析;答错的题按和游戏完全相同的规则记进同一份错题本。
// 进度读写复用 lib/game-progress.ts,云端同步复用 lib/game-sync.ts,不另起一套。
//
// 这里不 import lib/content.ts(它顶部是 astro:content,浏览器包会炸),
// 站内地址走 lib/paths.ts。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Question, QuestionKind } from '../../data/game/types'
import { verdictOf } from '../../data/game/prepare'
import { getUser, onAuthChange, type AuthUser } from '../../lib/auth'
import {
  applyAnswer,
  loadGameProgress,
  saveGameProgressLocal,
} from '../../lib/game-progress'
import { fetchGameProgress, mergeProgress, saveGameProgress } from '../../lib/game-sync'
import { glossaryPath, topicHref, withBase } from '../../lib/paths'

/** 文章底部只处理这几种题型:排序和填空需要专门的交互,不在练一练里展开 */
const SUPPORTED = new Set<QuestionKind>(['term2def', 'def2term', 'judge', 'scenario', 'multi'])

const KIND_LABEL: Record<QuestionKind, string> = {
  term2def: '名词',
  def2term: '名词',
  judge: '判断',
  scenario: '场景',
  multi: '多选',
  order: '排序',
  blank: '填空',
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

interface AnswerState {
  picked: number[]
  verdict: boolean | null
}

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className="lg-game-code">
      {lang ? <span className="lg-game-code-lang">{lang}</span> : null}
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

function AnswerKey({ question }: { question: Question }) {
  if (question.kind !== 'multi') return null
  const correct = question.choices.filter((choice) => choice.correct)
  return (
    <div className="lg-game-key">
      <span className="lg-game-key-label">该选这 {correct.length} 项</span>
      <ul className="lg-game-key-items">
        {correct.map((choice) => (
          <li key={choice.text}>{choice.text}</li>
        ))}
      </ul>
    </div>
  )
}

export function Practice({ questions }: { questions: Question[] }) {
  // 选项顺序在构建期就洗好了(见文章页),服务端与客户端拿到的是同一份,水合不会错位
  const usable = useMemo(
    () => questions.filter((question) => SUPPORTED.has(question.kind)),
    [questions],
  )

  const [answers, setAnswers] = useState<Record<string, AnswerState>>({})
  const progressRef = useRef(loadGameProgress())
  const [user, setUser] = useState<AuthUser | null>(getUser)

  /** 登录/刷新时把云端进度合并下来,之后答题都以合并后的本机副本为准 */
  const pullFromServer = useCallback(() => {
    const current = getUser()
    setUser(current)
    if (!current) return
    fetchGameProgress()
      .then((remote) => {
        if (!remote) return
        const merged = mergeProgress(progressRef.current, remote)
        progressRef.current = merged
        saveGameProgressLocal(merged)
        // 合并结果推回云端:答题可能发生在拉取完成之前,别让这次 PUT 把另一台设备的进度盖掉
        saveGameProgress(merged).catch(() => {})
      })
      .catch(() => {
        // 拉不下来就继续用本机进度,答题不受影响
      })
  }, [])

  useEffect(() => {
    pullFromServer()
    return onAuthChange(pullFromServer)
  }, [pullFromServer])

  const pick = useCallback(
    (question: Question, choiceIndex: number) => {
      const state = answers[question.id]
      if (state?.verdict != null) return
      const picked = state?.picked ?? []

      if (question.kind !== 'multi') {
        setAnswers((prev) => ({ ...prev, [question.id]: { picked: [choiceIndex], verdict: null } }))
        return
      }

      setAnswers((prev) => ({
        ...prev,
        [question.id]: {
          picked: picked.includes(choiceIndex)
            ? picked.filter((index) => index !== choiceIndex)
            : [...picked, choiceIndex],
          verdict: null,
        },
      }))
    },
    [answers],
  )

  const commit = useCallback(
    (question: Question) => {
      const state = answers[question.id]
      if (!state || state.verdict != null || state.picked.length === 0) return

      const ok = verdictOf(question, state.picked)
      setAnswers((prev) => ({ ...prev, [question.id]: { ...state, verdict: ok } }))

      const next = applyAnswer(progressRef.current, question.id, ok)
      progressRef.current = next
      saveGameProgressLocal(next)
      // 登录了顺手推一次云端;题目最多三道,不值得再为它做防抖
      if (getUser()) saveGameProgress(next).catch(() => {})
    },
    [answers],
  )

  if (usable.length === 0) return null

  const answered = usable.filter((question) => answers[question.id]?.verdict != null)
  const correct = answered.filter((question) => answers[question.id]?.verdict).length
  const allDone = answered.length === usable.length

  return (
    <div className="lg-practice">
      <p className="lg-practice-intro">
        读完再动手验一下:共 {usable.length} 道题,先选后交卷,答错会自动收进错题本。
      </p>

      {usable.map((question, index) => {
        const answer = answers[question.id] ?? { picked: [], verdict: null }
        const isMulti = question.kind === 'multi'
        const answeredState = answer.verdict !== null
        const ready = answer.picked.length > 0

        return (
          <div className="lg-practice-q" key={question.id} data-question-id={question.id}>
            <div className="lg-practice-q-head">
              <span className="lg-game-kind" data-kind={question.kind}>
                {KIND_LABEL[question.kind]}
              </span>
              <span className="lg-practice-no">
                {index + 1} / {usable.length}
              </span>
            </div>

            <p className="lg-game-prompt">{question.prompt}</p>
            {question.code ? <CodeBlock code={question.code} lang={question.lang} /> : null}

            <div className="lg-game-options" data-kind={question.kind}>
              {question.choices.map((choice, choiceIndex) => {
                const on = answer.picked.includes(choiceIndex)
                let state: string
                if (answer.verdict === null) {
                  state = on ? 'on' : 'idle'
                } else if (isMulti) {
                  if (choice.correct) state = on ? 'right' : 'missed'
                  else state = on ? 'picked-wrong' : 'idle'
                } else {
                  state =
                    choiceIndex === answer.picked[0]
                      ? choice.correct
                        ? 'right'
                        : 'picked-wrong'
                      : choice.correct
                        ? 'right'
                        : 'idle'
                }
                return (
                  <button
                    type="button"
                    key={choice.text}
                    className="lg-game-option"
                    data-state={state}
                    aria-pressed={isMulti ? on : undefined}
                    disabled={answeredState}
                    onClick={() => pick(question, choiceIndex)}
                  >
                    <span className="lg-game-option-key">{LETTERS[choiceIndex] ?? choiceIndex + 1}</span>
                    <span className={question.kind === 'blank' ? 'font-mono' : undefined}>
                      {choice.text}
                    </span>
                  </button>
                )
              })}
            </div>

            {answer.verdict === null ? (
              <div className="lg-game-actions">
                <button
                  type="button"
                  className="lg-game-btn lg-game-btn--primary"
                  disabled={!ready}
                  onClick={() => commit(question)}
                >
                  确定
                  <span className="text-[0.72rem] opacity-70">
                    {ready ? (isMulti ? '(选完再交)' : '(交卷)') : '先选一项'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="lg-game-explain">
                <p className="lg-game-verdict" data-ok={answer.verdict}>
                  {answer.verdict ? '答对了' : '答错了'}
                  {!answer.verdict && question.kind === 'judge' ? (
                    <span className="text-muted">
                      正确答案:{question.choices.find((item) => item.correct)?.text}
                    </span>
                  ) : null}
                </p>
                <AnswerKey question={question} />
                <p className="lg-game-explain-body">{question.explain}</p>
                {question.link?.term || question.link?.see ? (
                  <div className="lg-game-links">
                    {question.link?.term ? (
                      <a className="lg-game-link" href={`${glossaryPath()}#${question.link.term}`}>
                        查术语表
                      </a>
                    ) : null}
                    {question.link?.see ? (
                      <a className="lg-game-link" href={topicHref(question.link.see)}>
                        看讲解
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )
      })}

      {allDone ? (
        <div className="lg-practice-summary">
          <p>
            答对 <span className="font-mono">{correct}</span> / {usable.length} 题。
            {correct === usable.length
              ? '全对,这篇可以翻过去了。'
              : user
                ? '错题已收进云端错题本,去闯关游戏里复习一遍。'
                : '错题已记在本机错题本,登录后自动同步。'}
          </p>
          <a className="lg-game-link" href={withBase('game/')}>
            {correct === usable.length ? '去闯关游戏接着刷 →' : '去闯关游戏复习 →'}
          </a>
        </div>
      ) : null}
    </div>
  )
}
