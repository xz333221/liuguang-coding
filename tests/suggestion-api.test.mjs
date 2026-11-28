// /api/suggestion 接口自测:对本地起的 server(默认 8799)跑一轮用例。
// 配套 tests/mock-hub.mjs 当作中枢上游(FEEDBACK_API_BASE 指过去)。
// 跑法:node tests/suggestion-api.test.mjs [port]
const BASE = `http://127.0.0.1:${process.argv[2] ?? 8799}/api/suggestion`

let failed = 0
async function post(body) {
  const response = await fetch(BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  let data = null
  try {
    data = await response.json()
  } catch {
    // 非 JSON 应答
  }
  return { status: response.status, data }
}

function check(name, cond, extra = '') {
  if (cond) {
    console.log(`  ok  ${name}`)
  } else {
    failed++
    console.log(`FAIL  ${name} ${extra}`)
  }
}

console.log('— 校验 —')
let r = await post({ kind: 'suggest', title: '', content: 'x' })
check('空标题 → 400', r.status === 400, JSON.stringify(r))
r = await post({ kind: 'suggest', title: 't'.repeat(161), content: 'x' })
check('标题 161 字 → 400', r.status === 400, JSON.stringify(r))
r = await post({ kind: 'suggest', title: 't', content: '' })
check('空内容 → 400', r.status === 400, JSON.stringify(r))
r = await post({ kind: 'suggest', title: 't', content: 'x'.repeat(3001) })
check('内容 3001 字 → 400', r.status === 400, JSON.stringify(r))
r = await post({ kind: 'suggest', title: 't', content: 'x', contact: 'c'.repeat(161) })
check('联系方式 161 字 → 400', r.status === 400, JSON.stringify(r))
r = await post({ kind: 'suggest', title: ' '.repeat(5) + '标题' + ' '.repeat(5), content: '校验通过才转发' })
check('合法提交(前后带空格,应 trim)→ 201', r.status === 201 && r.data?.ok === true && r.data?.id, JSON.stringify(r))

console.log('— kind 映射与限流 —')
// 上面已用掉 1 次成功额度(3 次 / 5 分钟),再来两次成功,第 4 次应 429
r = await post({ kind: 'content-fix', title: '错别字', content: '正文里有个错别字' })
check('content-fix 提交 → 201', r.status === 201, JSON.stringify(r))
r = await post({ kind: 'other', title: '其他', content: '随便说说' })
check('other 提交 → 201', r.status === 201, JSON.stringify(r))
r = await post({ kind: 'suggest', title: '第四次', content: '应该被限流' })
check('同 IP 第 4 次 → 429', r.status === 429, JSON.stringify(r))
r = await post({ kind: 'unknown-kind', title: '第五次', content: '还是被限流' })
check('限流期内再提交 → 429', r.status === 429, JSON.stringify(r))

console.log(failed ? `\n${failed} 个用例失败` : '\n全部通过')
process.exit(failed ? 1 : 0)
