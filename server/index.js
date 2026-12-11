import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { db, now, id, hashPassword, verifyPassword, createSession, userFromToken, tx } from './db.js'
const sha256 = (t) => createHash('sha256').update(t).digest('hex')

const PORT = process.env.PORT || 8787
const WELCOME_COINS = 100
export const GIFT_PRICES = { rose: 1, coffee: 5, heart: 10, star: 20, crown: 50, fireworks: 100 }
const HOST_SHARE = 0.6
const PRESENCE_TTL = 45_000

// ---------- realtime (SSE) ----------
const streams = new Set() // {res, userId, roomId, admin}

function broadcast(roomId, event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const s of streams) {
    if (roomId === null || s.roomId === roomId || s.admin) {
      try { s.res.write(payload) } catch { streams.delete(s) }
    }
  }
}

setInterval(() => {
  for (const s of streams) { try { s.res.write(': ping\n\n') } catch { streams.delete(s) } }
}, 25000).unref()

// ---------- helpers ----------
const json = (res, code, body) => {
  const s = JSON.stringify(body)
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(s)
}
const bad = (res, code, message) => json(res, code, { error: message })

async function readBody(req) {
  let size = 0
  const chunks = []
  for await (const c of req) {
    size += c.length
    if (size > 64 * 1024) throw new Error('body too large')
    chunks.push(c)
  }
  if (!chunks.length) return {}
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new Error('bad json') }
}

const rate = new Map()
function limited(key, max, windowMs) {
  const t = now()
  const e = rate.get(key) || { n: 0, reset: t + windowMs }
  if (t > e.reset) { e.n = 0; e.reset = t + windowMs }
  e.n++
  rate.set(key, e)
  return e.n > max
}

const userPublic = (u) => ({ id: u.id, handle: u.handle, name: u.name, role: u.role, coins: u.coins })

function requireUser(req, res) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : null
  const user = userFromToken(token)
  if (!user) { bad(res, 401, 'محتاج تسجيل دخول'); return null }
  return user
}
function requireAdmin(req, res) {
  const u = requireUser(req, res)
  if (!u) return null
  if (u.role !== 'admin') { bad(res, 403, 'مش مسموح'); return null }
  return u
}

const isLive = (roomId) => {
  const r = db.prepare('SELECT live FROM rooms WHERE id = ?').get(roomId)
  return r && r.live === 1
}

const presenceIn = (roomId) =>
  db.prepare(`SELECT m.user_id AS id, u.name, m.joined_at, m.last_seen, m.muted, m.kicked
    FROM members m JOIN users u ON u.id = m.user_id
    WHERE m.room_id = ? AND m.last_seen > ? AND m.kicked = 0
    ORDER BY m.joined_at`).all(roomId, now() - PRESENCE_TTL)

// ---------- routes ----------
const routes = []
const route = (method, pattern, handler) => {
  const keys = []
  const rx = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '$')
  routes.push({ method, rx, keys, handler })
}

route('GET', '/api/health', (req, res) => json(res, 200, { ok: true, at: now() }))

route('POST', '/api/signup', async (req, res) => {
  const b = await readBody(req)
  const handle = String(b.handle || '').trim().toLowerCase()
  const name = String(b.name || '').trim()
  const password = String(b.password || '')
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) return bad(res, 400, 'اسم المستخدم لازم ٣-٢٠ حرف إنجليزي أو رقم')
  if (name.length < 2 || name.length > 24) return bad(res, 400, 'الاسم لازم من ٢ لـ ٢٤ حرف')
  if (password.length < 8) return bad(res, 400, 'كلمة السر لازم ٨ حروف على الأقل')
  if (db.prepare('SELECT 1 FROM users WHERE handle = ?').get(handle)) return bad(res, 409, 'اسم المستخدم محجوز')

  const uid = id('u')
  const t = now()
  const first = db.prepare('SELECT count(*) c FROM users').get().c === 0
  const role = first ? 'admin' : 'user'
  tx(() => {
    db.prepare('INSERT INTO users (id, handle, name, pass_hash, role, coins, created_at) VALUES (?,?,?,?,?,?,?)')
      .run(uid, handle, name, hashPassword(password), role, WELCOME_COINS, t)
    db.prepare('INSERT INTO ledger (id, user_id, kind, coins, note, created_at) VALUES (?,?,?,?,?,?)')
      .run(id('l'), uid, 'welcome', WELCOME_COINS, 'رصيد ترحيبي', t)
  })
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid)
  const token = createSession(uid)
  json(res, 201, { token, user: userPublic(user) })
})

route('POST', '/api/signin', async (req, res) => {
  const b = await readBody(req)
  const handle = String(b.handle || '').trim().toLowerCase()
  if (limited('signin:' + handle, 10, 60_000)) return bad(res, 429, 'محاولات كتير، استنى دقيقة')
  const user = db.prepare('SELECT * FROM users WHERE handle = ?').get(handle)
  if (!user || !verifyPassword(String(b.password || ''), user.pass_hash)) return bad(res, 401, 'اسم المستخدم أو كلمة السر غلط')
  const token = createSession(user.id)
  json(res, 200, { token, user: userPublic(user) })
})

route('POST', '/api/signout', (req, res) => {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
  json(res, 200, { ok: true })
})

route('GET', '/api/me', (req, res) => {
  const user = requireUser(req, res)
  if (!user) return
  const ledger = db.prepare('SELECT kind, coins, note, created_at FROM ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(user.id)
  json(res, 200, { user: userPublic(user), ledger })
})

route('GET', '/api/rooms', (req, res) => {
  const rows = db.prepare(`SELECT r.*, u.name AS host_name,
      (SELECT count(*) FROM members m WHERE m.room_id = r.id AND m.last_seen > ? AND m.kicked = 0) AS people
    FROM rooms r JOIN users u ON u.id = r.created_by
    WHERE r.live = 1 ORDER BY r.created_at DESC`).all(now() - PRESENCE_TTL)
  json(res, 200, { rooms: rows.map((r) => ({ ...r, live: r.live === 1 })) })
})

route('POST', '/api/rooms', async (req, res) => {
  const user = requireUser(req, res)
  if (!user) return
  if (limited('room:' + user.id, 5, 60_000)) return bad(res, 429, 'استنى شوية قبل ما تفتح غرفة تانية')
  const b = await readBody(req)
  const title = String(b.title || '').trim().slice(0, 40)
  if (title.length < 2) return bad(res, 400, 'اسم الغرفة قصير')
  const rid = id('r')
  db.prepare('INSERT INTO rooms (id, title, subtitle, category, created_by, created_at) VALUES (?,?,?,?,?,?)')
    .run(rid, title, String(b.subtitle || 'دردشة صوتية مباشرة').slice(0, 60), String(b.category || 'دردشة').slice(0, 20), user.id, now())
  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(rid)
  broadcast(null, 'room', { id: rid, title })
  json(res, 201, { room })
})

route('POST', '/api/rooms/:id/join', (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(p.id)
  if (!room) return bad(res, 404, 'الغرفة مش موجودة')
  if (room.live !== 1) return bad(res, 409, 'الغرفة اتقفلت')
  const m = db.prepare('SELECT * FROM members WHERE room_id = ? AND user_id = ?').get(p.id, user.id)
  if (m && m.kicked) return bad(res, 403, 'اتطردت من الغرفة دي')
  const t = now()
  if (m) db.prepare('UPDATE members SET last_seen = ?, muted = 0 WHERE room_id = ? AND user_id = ?').run(t, p.id, user.id)
  else db.prepare('INSERT INTO members (room_id, user_id, joined_at, last_seen) VALUES (?,?,?,?)').run(p.id, user.id, t, t)
  const people = presenceIn(p.id)
  broadcast(p.id, 'presence', { roomId: p.id, people })
  json(res, 200, { room, people, you: { id: user.id, name: user.name, muted: 0 } })
})

route('POST', '/api/rooms/:id/heartbeat', (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  db.prepare('UPDATE members SET last_seen = ? WHERE room_id = ? AND user_id = ?').run(now(), p.id, user.id)
  json(res, 200, { people: presenceIn(p.id) })
})

route('POST', '/api/rooms/:id/leave', (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  db.prepare('UPDATE members SET last_seen = 0 WHERE room_id = ? AND user_id = ?').run(p.id, user.id)
  broadcast(p.id, 'presence', { roomId: p.id, people: presenceIn(p.id) })
  json(res, 200, { ok: true })
})

route('GET', '/api/rooms/:id/messages', (req, res, p, url) => {
  const after = Number(url.searchParams.get('after') || 0)
  const rows = db.prepare(`SELECT m.id, m.kind, m.text, m.gift_id, m.coins, m.created_at, u.name, u.id AS user_id
    FROM messages m LEFT JOIN users u ON u.id = m.user_id
    WHERE m.room_id = ? AND m.created_at > ? ORDER BY m.created_at DESC LIMIT 50`).all(p.id, after)
  json(res, 200, { messages: rows.reverse() })
})

route('POST', '/api/rooms/:id/messages', async (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  if (limited('msg:' + user.id, 12, 10_000)) return bad(res, 429, 'بتبعت بسرعة، استنى لحظة')
  if (!isLive(p.id)) return bad(res, 409, 'الغرفة اتقفلت')
  const mem = db.prepare('SELECT * FROM members WHERE room_id = ? AND user_id = ?').get(p.id, user.id)
  if (!mem || mem.kicked) return bad(res, 403, 'مش عضو في الغرفة')
  if (mem.muted) return bad(res, 403, 'المشرف كتمك في الغرفة دي')
  const b = await readBody(req)
  const text = String(b.text || '').trim().slice(0, 500)
  if (!text) return bad(res, 400, 'الرسالة فاضية')
  const mid = id('m')
  const t = now()
  db.prepare('INSERT INTO messages (id, room_id, user_id, kind, text, created_at) VALUES (?,?,?,?,?,?)')
    .run(mid, p.id, user.id, 'text', text, t)
  const msg = { id: mid, kind: 'text', text, name: user.name, user_id: user.id, created_at: t }
  broadcast(p.id, 'message', msg)
  json(res, 201, { message: msg })
})

route('POST', '/api/rooms/:id/gifts', async (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  if (limited('gift:' + user.id, 20, 10_000)) return bad(res, 429, 'استنى لحظة')
  if (!isLive(p.id)) return bad(res, 409, 'الغرفة اتقفلت')
  const mem = db.prepare('SELECT * FROM members WHERE room_id = ? AND user_id = ?').get(p.id, user.id)
  if (!mem || mem.kicked) return bad(res, 403, 'مش عضو في الغرفة')
  if (mem.muted) return bad(res, 403, 'المشرف كتمك في الغرفة دي')
  const b = await readBody(req)
  const giftId = String(b.giftId || '')
  const price = GIFT_PRICES[giftId]
  if (!price) return bad(res, 400, 'هدية غير معروفة')

  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(p.id)
  const hostId = room.created_by !== user.id ? room.created_by : null
  const hostCoins = hostId ? Math.round(price * HOST_SHARE) : 0
  const mid = id('m')
  const t = now()

  try {
    tx(() => {
      const fresh = db.prepare('SELECT coins FROM users WHERE id = ?').get(user.id)
      if (fresh.coins < price) throw new Error('INSUFFICIENT')
      db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(price, user.id)
      db.prepare('INSERT INTO ledger (id, user_id, kind, coins, room_id, note, created_at) VALUES (?,?,?,?,?,?,?)')
        .run(id('l'), user.id, 'gift_spend', -price, p.id, giftId, t)
      if (hostId && hostCoins > 0) {
        db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(hostCoins, hostId)
        db.prepare('INSERT INTO ledger (id, user_id, kind, coins, room_id, note, created_at) VALUES (?,?,?,?,?,?,?)')
          .run(id('l'), hostId, 'host_earn', hostCoins, p.id, 'أرباح من ' + giftId, t)
      }
      const platform = price - hostCoins
      if (platform > 0) {
        db.prepare('INSERT INTO ledger (id, user_id, kind, coins, room_id, note, created_at) VALUES (?,?,?,?,?,?,?)')
          .run(id('l'), null, 'platform', platform, p.id, 'نصيب المنصة من ' + giftId, t)
      }
      db.prepare('INSERT INTO messages (id, room_id, user_id, kind, gift_id, coins, created_at) VALUES (?,?,?,?,?,?,?)')
        .run(mid, p.id, user.id, 'gift', giftId, price, t)
    })
  } catch (e) {
    if (String(e.message).includes('INSUFFICIENT')) return bad(res, 402, 'رصيد العملات مش كفاية')
    throw e
  }

  const coins = db.prepare('SELECT coins FROM users WHERE id = ?').get(user.id).coins
  const msg = { id: mid, kind: 'gift', giftId, coins: price, name: user.name, user_id: user.id, created_at: t }
  broadcast(p.id, 'message', msg)
  json(res, 201, { message: msg, coins })
})

route('POST', '/api/rooms/:id/report', async (req, res, p) => {
  const user = requireUser(req, res)
  if (!user) return
  const b = await readBody(req)
  const reason = String(b.reason || 'بلاغ').slice(0, 200)
  const rid = id('c')
  db.prepare('INSERT INTO reports (id, room_id, message_id, by_user, reason, created_at) VALUES (?,?,?,?,?,?)')
    .run(rid, p.id, String(b.messageId || ''), user.id, reason, now())
  broadcast(null, 'report', { id: rid })
  json(res, 201, { ok: true, id: rid })
})

// ---------- admin ----------
route('GET', '/api/admin/overview', (req, res) => {
  const admin = requireAdmin(req, res)
  if (!admin) return
  const t = now()
  const day = 24 * 3600 * 1000
  const stats = {
    users: db.prepare('SELECT count(*) c FROM users').get().c,
    liveRooms: db.prepare('SELECT count(*) c FROM rooms WHERE live = 1').get().c,
    messages: db.prepare("SELECT count(*) c FROM messages WHERE kind = 'text'").get().c,
    gifts: db.prepare("SELECT count(*) c FROM messages WHERE kind = 'gift'").get().c,
    joins: db.prepare('SELECT count(*) c FROM members').get().c,
    coinsSpent: db.prepare("SELECT coalesce(sum(-coins),0) c FROM ledger WHERE kind = 'gift_spend'").get().c,
    hostCoins: db.prepare("SELECT coalesce(sum(coins),0) c FROM ledger WHERE kind = 'host_earn'").get().c,
    platformCoins: db.prepare("SELECT coalesce(sum(coins),0) c FROM ledger WHERE kind = 'platform'").get().c,
    online: db.prepare('SELECT count(DISTINCT user_id) c FROM members WHERE last_seen > ?').get(t - PRESENCE_TTL).c
  }
  const rooms = db.prepare(`SELECT r.id, r.title, r.live,
      (SELECT count(*) FROM messages m WHERE m.room_id = r.id) AS messages,
      (SELECT count(*) FROM members m WHERE m.room_id = r.id AND m.last_seen > ?) AS people
    FROM rooms r ORDER BY r.created_at DESC LIMIT 50`).all(t - PRESENCE_TTL)
  const reports = db.prepare("SELECT * FROM reports WHERE status = 'open' ORDER BY created_at DESC LIMIT 50").all()
  const daily = db.prepare(`SELECT (created_at / ?) AS bucket, count(*) c FROM messages
    WHERE created_at > ? GROUP BY bucket ORDER BY bucket`).all(day, t - 30 * day)
  json(res, 200, { stats, rooms, reports, daily })
})

route('POST', '/api/admin/rooms/:id/end', (req, res, p) => {
  const admin = requireAdmin(req, res)
  if (!admin) return
  db.prepare('UPDATE rooms SET live = 0, ended_at = ? WHERE id = ?').run(now(), p.id)
  db.prepare("INSERT INTO messages (id, room_id, user_id, kind, text, created_at) VALUES (?,?,?,?,?,?)")
    .run(id('m'), p.id, admin.id, 'system', 'المشرف قفل الغرفة', now())
  broadcast(p.id, 'room', { id: p.id, live: false })
  json(res, 200, { ok: true })
})

route('POST', '/api/admin/rooms/:id/mute', async (req, res, p) => {
  const admin = requireAdmin(req, res)
  if (!admin) return
  const b = await readBody(req)
  const muted = b.muted === false ? 0 : 1
  db.prepare('UPDATE members SET muted = ? WHERE room_id = ? AND user_id = ?').run(muted, p.id, String(b.userId || ''))
  broadcast(p.id, 'mute', { roomId: p.id, userId: String(b.userId || ''), muted: !!muted })
  json(res, 200, { ok: true })
})

route('POST', '/api/admin/rooms/:id/kick', async (req, res, p) => {
  const admin = requireAdmin(req, res)
  if (!admin) return
  const b = await readBody(req)
  const uid = String(b.userId || '')
  db.prepare('UPDATE members SET kicked = 1, last_seen = 0 WHERE room_id = ? AND user_id = ?').run(p.id, uid)
  broadcast(p.id, 'kick', { roomId: p.id, userId: uid })
  json(res, 200, { ok: true })
})

route('POST', '/api/admin/reports/:id/dismiss', (req, res, p) => {
  const admin = requireAdmin(req, res)
  if (!admin) return
  db.prepare("UPDATE reports SET status = 'done', resolved_at = ? WHERE id = ?").run(now(), p.id)
  json(res, 200, { ok: true })
})

// ---------- SSE ----------
function handleEvents(req, res, url) {
  const token = url.searchParams.get('token') || ''
  const user = userFromToken(token)
  if (!user) return bad(res, 401, 'محتاج تسجيل دخول')
  const roomId = url.searchParams.get('room') || null
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no'
  })
  res.write(`event: hello\ndata: ${JSON.stringify({ userId: user.id, roomId })}\n\n`)
  const stream = { res, userId: user.id, roomId, admin: user.role === 'admin' }
  streams.add(stream)
  req.on('close', () => streams.delete(stream))
}

// ---------- server ----------
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  try {
    if (req.method === 'GET' && url.pathname === '/api/events') return handleEvents(req, res, url)
    for (const r of routes) {
      if (r.method !== req.method) continue
      const m = url.pathname.match(r.rx)
      if (!m) continue
      const params = {}
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]) })
      return await r.handler(req, res, params, url)
    }
    bad(res, 404, 'not found')
  } catch (e) {
    if (String(e.message).includes('body too large')) return bad(res, 413, 'too large')
    if (String(e.message).includes('bad json')) return bad(res, 400, 'bad json')
    console.error(e)
    bad(res, 500, 'server error')
  }
})

server.listen(PORT, () => console.log('raneen-server on http://localhost:' + PORT))
