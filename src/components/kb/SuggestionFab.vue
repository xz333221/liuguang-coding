<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 右下角「提建议」浮窗:和「问一问」按钮并排(在它左侧),点开一个轻量表单,
 * 提交到同源的 POST /api/suggestion,由服务端限流校验后转发给中枢 flowdash-admin。
 * 中枢地址与密钥不出现在前端。
 *
 * 定位:按钮要贴在「问一问」(.lg-chat-fab)左侧同一条水平线上,而那颗按钮在
 * 问答面板展开时会整体左移(见 kb.css 的 .lg-chat-fab[data-open='true']),
 * 所以这里不写死坐标,用 MutationObserver 盯着它的位置动态校准。
 */
const props = defineProps<{ articleTitle?: string; inline?: boolean }>()

type Phase = 'idle' | 'submitting' | 'success' | 'error'
type Kind = 'content-fix' | 'suggest' | 'other'

const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: 'content-fix', label: '纠错' },
  { value: 'suggest', label: '建议' },
  { value: 'other', label: '其他' },
]

const open = ref(false)
const phase = ref<Phase>('idle')
const errorMsg = ref('')
const kind = ref<Kind>('suggest')
const title = ref('')
const content = ref('')
const contact = ref('')
const fabEl = ref<HTMLElement | null>(null)
let successTimer: ReturnType<typeof setTimeout> | null = null

// ---------- 定位:贴着「问一问」左侧,随它的开合一起移动 ----------
// 「问一问」开合时位置带 0.32s 过渡,飞行中量 getBoundingClientRect 会拿到
// 中间值;但它的目标 right 是纯 CSS 公式(.lg-chat-fab[data-open='true']),
// 宽度又不参与过渡 —— 所以按同一公式解析算出最终位置,一次到位不追动画。
let syncQueued = false
function syncPosition() {
  syncQueued = false
  const fab = fabEl.value
  if (!fab) return
  const chat = document.querySelector<HTMLElement>('.lg-chat-fab')
  const vw = window.innerWidth
  const mobile = vw <= 640
  // 窄屏上问答面板是全屏抽屉,打开时整个让位(和 .lg-chat-fab 在同一断点下的表现一致)
  if (!chat) {
    fab.style.right = '1.25rem'
    return
  }
  const chatOpen = chat.dataset.open === 'true'
  if (mobile && chatOpen) {
    fab.style.visibility = 'hidden'
    return
  }
  fab.style.visibility = ''
  // 与 kb.css 里 .lg-chat-fab 的定位公式保持一致
  const chatRight = chatOpen ? Math.min(520, vw) + 20 : 20
  const chatLeft = vw - chatRight - chat.offsetWidth
  fab.style.right = `${Math.max(vw - chatLeft + 10, 10)}px`
}
function queuePosition() {
  if (syncQueued) return
  syncQueued = true
  requestAnimationFrame(syncPosition)
}

// ---------- 文章上下文:第一次打开时拼进内容,用户可见可删 ----------
let prefilled = false
function ensurePrefill() {
  if (prefilled) return
  prefilled = true
  if (content.value) return
  const articleTitle = props.articleTitle?.trim()
  const url = location.origin + location.pathname
  const lines = ['', '', '——', articleTitle ? `来自文章：《${articleTitle}》` : '来自：流光 coding 知识库', `页面：${url}`]
  content.value = lines.join('\n')
}

function toggle() {
  if (open.value) close()
  else show()
}
function show() {
  if (successTimer) {
    clearTimeout(successTimer)
    successTimer = null
  }
  phase.value = 'idle'
  errorMsg.value = ''
  ensurePrefill()
  open.value = true
}
function close() {
  open.value = false
  errorMsg.value = ''
  if (phase.value === 'success') {
    // 成功收起后把表单清空,下次是干净的一份
    phase.value = 'idle'
    kind.value = 'suggest'
    title.value = ''
    content.value = ''
    contact.value = ''
  }
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) close()
}

async function submit() {
  if (phase.value === 'submitting') return
  const t = title.value.trim()
  const c = content.value.trim()
  const contactTrimmed = contact.value.trim()
  if (!t) {
    phase.value = 'error'
    errorMsg.value = '标题要填一下'
    return
  }
  if (!c) {
    phase.value = 'error'
    errorMsg.value = '内容要填一下'
    return
  }

  phase.value = 'submitting'
  errorMsg.value = ''
  try {
    const response = await fetch('/api/suggestion', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind.value, title: t, content: c, contact: contactTrimmed }),
    })
    const data = (await response.json().catch(() => null)) as { message?: string } | null
    if (response.ok) {
      phase.value = 'success'
      successTimer = setTimeout(() => close(), 1500)
      return
    }
    phase.value = 'error'
    errorMsg.value = data?.message || '提交失败，请稍后再试'
  } catch {
    phase.value = 'error'
    errorMsg.value = '网络开小差了，请稍后再试'
  }
}

let observer: MutationObserver | undefined
onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  if (props.inline) return
  // .lg-chat-fab 是 React 岛(client:only),挂载时序不保证在它之前/之后:
  // 盯住整棵 DOM 的增删和 data-open 变化,出现、移动、开合都跟着校准。
  observer = new MutationObserver(queuePosition)
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-open'] })
  window.addEventListener('resize', queuePosition)
  queuePosition()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', queuePosition)
  document.removeEventListener('keydown', onKeydown)
  if (successTimer) clearTimeout(successTimer)
})
</script>

<template>
  <button
    ref="fabEl"
    type="button"
    :class="inline ? 'lg-header-link kb-feedback' : 'lg-suggest-fab'"
    aria-label="提建议"
    title="提建议"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="toggle"
  >
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9l-6 4zM7 9h10M7 13h6" />
    </svg>
    <span>提建议</span>
  </button>

  <div v-if="open" class="lg-suggest-panel" role="dialog" aria-label="提建议">
    <header class="lg-suggest-head">
      <p class="lg-suggest-title">提建议</p>
      <button type="button" class="lg-suggest-x" aria-label="关闭" @click="close">×</button>
    </header>

    <div v-if="phase === 'success'" class="lg-suggest-done">
      <p class="lg-suggest-done-mark">✓</p>
      <p class="lg-suggest-done-text">已收到，谢谢</p>
    </div>

    <form v-else class="lg-suggest-form" @submit.prevent="submit">
      <div class="lg-suggest-kinds" role="group" aria-label="反馈类型">
        <button
          v-for="option in KIND_OPTIONS"
          :key="option.value"
          type="button"
          :aria-pressed="kind === option.value"
          @click="kind = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <input
        v-model="title"
        class="lg-suggest-input"
        maxlength="160"
        placeholder="一句话说清问题或想法（必填）"
        aria-label="标题"
      />

      <div>
        <textarea
          v-model="content"
          class="lg-suggest-area"
          rows="6"
          maxlength="3000"
          placeholder="详细描述：哪里有问题、期望是什么…"
          aria-label="详细内容"
        ></textarea>
        <p class="lg-suggest-note">已自动附上当前文章，不需要可以删掉。</p>
      </div>

      <input
        v-model="contact"
        class="lg-suggest-input"
        maxlength="160"
        placeholder="联系方式（选填，邮箱 / 微信）"
        aria-label="联系方式"
      />

      <p v-if="phase === 'error'" class="lg-suggest-error">{{ errorMsg }}</p>

      <div class="lg-suggest-actions">
        <button type="submit" class="lg-suggest-send" :disabled="phase === 'submitting'">
          {{ phase === 'submitting' ? '提交中…' : '提交' }}
        </button>
      </div>
    </form>
  </div>
</template>
