// اختبار حقيقي للسيرفر: تسجيل، جلسة، غرفة، رسالة، هدية، صلاحيات، إدارة
const BASE = process.env.BASE || 'http://localhost:8787'
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('PASS', name) }
  else { fail++; console.log('FAIL', name, extra) }
}
const api = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  })
  let j = null
  try { j = await r.json() } catch {}
  return { status: r.status, body: j }
}

const stamp = Date.now().toString(36)
const A = await api('/api/signup', { method: 'POST', body: { handle: 'admin' + stamp, name: 'أحمد', password: 'secret12345' } })
ok('signup first user is admin', A.status === 201 && A.body.user.role === 'admin', JSON.stringify(A.body))
const B = await api('/api/signup', { method: 'POST', body: { handle: 'sara' + stamp, name: 'سارة', password: 'secret12345' } })
ok('signup second user is user', B.status === 201 && B.body.user.role === 'user')
ok('welcome coins 100', B.body.user.coins === 100, JSON.stringify(B.body.user))

const dup = await api('/api/signup', { method: 'POST', body: { handle: 'admin' + stamp, name: 'تجربة', password: 'secret12345' } })
ok('duplicate handle rejected', dup.status === 409)

const badPw = await api('/api/signin', { method: 'POST', body: { handle: 'sara' + stamp, password: 'wrongpass' } })
ok('wrong password rejected', badPw.status === 401)
const signin = await api('/api/signin', { method: 'POST', body: { handle: 'sara' + stamp, password: 'secret12345' } })
ok('signin works', signin.status === 200 && !!signin.body.token)

const tokA = A.body.token, tokB = signin.body.token
const anon = await api('/api/rooms', { method: 'POST', body: { title: 'غرفة بدون تسجيل' } })
ok('anonymous cannot create room', anon.status === 401)

const room = await api('/api/rooms', { method: 'POST', body: { title: 'جلسة الاختبار', category: 'موسيقى' }, token: tokA })
ok('create room', room.status === 201 && !!room.body.room.id)
const rid = room.body.room.id

const joinA = await api(`/api/rooms/${rid}/join`, { method: 'POST', token: tokA })
const joinB = await api(`/api/rooms/${rid}/join`, { method: 'POST', token: tokB })
ok('two people in room', joinB.body.people.length === 2, JSON.stringify(joinB.body.people))

const msg = await api(`/api/rooms/${rid}/messages`, { method: 'POST', body: { text: 'أهلاً يا سارة' }, token: tokA })
ok('message sent', msg.status === 201)
const list = await api(`/api/rooms/${rid}/messages`)
ok('message readable', list.body.messages.some((m) => m.text === 'أهلاً يا سارة'))

// gift: sara sends a crown (50) to ahmed's room → host (ahmed) gets 30, platform 20
const gift = await api(`/api/rooms/${rid}/gifts`, { method: 'POST', body: { giftId: 'crown' }, token: tokB })
ok('gift accepted', gift.status === 201 && gift.body.coins === 50, JSON.stringify(gift.body))
const meB = await api('/api/me', { token: tokB })
ok('sender balance 100-50=50', meB.body.user.coins === 50, JSON.stringify(meB.body.user))
const meA = await api('/api/me', { token: tokA })
ok('host earned 30', meA.body.user.coins === 130, JSON.stringify(meA.body.user))
ok('ledger has gift_spend', meB.body.ledger.some((l) => l.kind === 'gift_spend' && l.coins === -50))

const tooExpensive = await api(`/api/rooms/${rid}/gifts`, { method: 'POST', body: { giftId: 'fireworks' }, token: tokB })
ok('gift over balance rejected', tooExpensive.status === 402, JSON.stringify(tooExpensive.body))
const fakeGift = await api(`/api/rooms/${rid}/gifts`, { method: 'POST', body: { giftId: 'diamond', price: 1 }, token: tokB })
ok('unknown gift rejected', fakeGift.status === 400)

// non-member cannot post
const joinC = await api('/api/signup', { method: 'POST', body: { handle: 'omar' + stamp, name: 'عمر', password: 'secret12345' } })
const msgC = await api(`/api/rooms/${rid}/messages`, { method: 'POST', body: { text: 'مش عضو' }, token: joinC.body.token })
ok('non-member cannot post', msgC.status === 403)

// admin-only
const overviewAsUser = await api('/api/admin/overview', { token: tokB })
ok('non-admin blocked from admin', overviewAsUser.status === 403)
const overview = await api('/api/admin/overview', { token: tokA })
ok('admin overview counts', overview.status === 200 && overview.body.stats.gifts === 1 && overview.body.stats.messages >= 1, JSON.stringify(overview.body.stats))
ok('overview rooms include people', overview.body.rooms.some((r) => r.id === rid && r.people === 2))

// mute then post
const mute = await api(`/api/admin/rooms/${rid}/mute`, { method: 'POST', body: { userId: B.body.user.id }, token: tokA })
ok('mute applied', mute.status === 200)
const muted = await api(`/api/rooms/${rid}/messages`, { method: 'POST', body: { text: 'بعد الكتم' }, token: tokB })
ok('muted user blocked', muted.status === 403)

// kick then join
const kick = await api(`/api/admin/rooms/${rid}/kick`, { method: 'POST', body: { userId: B.body.user.id }, token: tokA })
const rejoin = await api(`/api/rooms/${rid}/join`, { method: 'POST', token: tokB })
ok('kicked user cannot rejoin', kick.status === 200 && rejoin.status === 403)

// end room
const end = await api(`/api/admin/rooms/${rid}/end`, { method: 'POST', token: tokA })
const postEnd = await api(`/api/rooms/${rid}/messages`, { method: 'POST', body: { text: 'بعد القفل' }, token: tokA })
ok('ended room rejects messages', end.status === 200 && postEnd.status === 409)

// report + dismiss
const rep = await api(`/api/rooms/${rid}/report`, { method: 'POST', body: { messageId: msg.body.message.id, reason: 'سب' }, token: tokA })
const ov2 = await api('/api/admin/overview', { token: tokA })
ok('report appears for admin', rep.status === 201 && ov2.body.reports.length === 1)
const dis = await api(`/api/admin/reports/${rep.body.id}/dismiss`, { method: 'POST', token: tokA })
const ov3 = await api('/api/admin/overview', { token: tokA })
ok('report dismissed', dis.status === 200 && ov3.body.reports.length === 0)

// SSE stream delivers a message
const sse = await fetch(BASE + '/api/events?room=' + rid + '&token=' + tokA)
ok('sse opens', sse.status === 200 && (sse.headers.get('content-type') || '').includes('text/event-stream'))
const reader = sse.body.getReader()
const dec = new TextDecoder()
let buf = ''
const readSome = async (ms) => {
  const t = setTimeout(() => reader.cancel(), ms)
  try { const { value } = await reader.read(); buf += dec.decode(value || new Uint8Array()) } catch {}
  clearTimeout(t)
}
await readSome(400)
await api(`/api/rooms/${rid}/messages`, { method: 'POST', body: { text: 'رسالة لايف' }, token: tokA }).catch(() => {})
console.log('SSE sample:', buf.split('\n').slice(0, 2).join(' | '))
ok('sse hello received', buf.includes('event: hello'))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
