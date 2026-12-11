import { useCallback, useEffect, useRef, useState } from 'react'
import { connect, pub, sub, T } from './bus.js'

const UID_KEY = 'raneen.uid'
const NAME_KEY = 'raneen.name'

export const rnd = (n = 6) => Math.random().toString(36).slice(2, 2 + n)

export function getUid() {
  let u = localStorage.getItem(UID_KEY)
  if (!u) { u = 'u' + rnd(7); localStorage.setItem(UID_KEY, u) }
  return u
}
export function getStoredName() { return localStorage.getItem(NAME_KEY) || '' }
export function setStoredName(n) { localStorage.setItem(NAME_KEY, n) }

const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10)

// اقتصاد العملات (تجريبي): 1 عملة = 0.4 جنيه عند الشحن
export const COIN_EGP = 0.4
export const PLATFORM_CUT = 0.4
export const HOST_SHARE = 0.6
export const WELCOME_COINS = 100
export const GIFT_PRICE = { rose: 1, coffee: 5, heart: 10, star: 20, crown: 50, fireworks: 100 }
export const PACKS = [
  { id: 'p1', coins: 50, egp: 20, label: '٥٠ عملة' },
  { id: 'p2', coins: 150, egp: 55, label: '١٥٠ عملة' },
  { id: 'p3', coins: 400, egp: 140, label: '٤٠٠ عملة' }
]

const SEED_ROOMS = [
  { id: 'r1', title: 'جلسة المساء', subtitle: 'موسيقى ودردشة حرة', category: 'موسيقى', cover: 0 },
  { id: 'r2', title: 'حوار الشباب', subtitle: 'نقاشات وتجارب', category: 'دردشة', cover: 1 },
  { id: 'r3', title: 'قصص من حياتنا', subtitle: 'تجارب ملهمة', category: 'ثقافة', cover: 2 },
  { id: 'r4', title: 'تقنية وذكاء اصطناعي', subtitle: 'مستقبل التقنية', category: 'ثقافة', cover: 3 },
  { id: 'r5', title: 'جلسة كتاب', subtitle: 'مناقشات وفبرات', category: 'ثقافة', cover: 4 },
  { id: 'r6', title: 'سهرة طرب', subtitle: 'أغاني وطرب أصيل', category: 'موسيقى', cover: 5 },
  { id: 'r7', title: 'ضحك وفرفشة', subtitle: 'نكت ومواقف', category: 'ترفيه', cover: 6 },
  { id: 'r8', title: 'كورة وتحليل', subtitle: 'مباريات وتحليل', category: 'ترفيه', cover: 7 }
]

function seedDoc() {
  return {
    rev: 1,
    by: 'seed',
    ts: Date.now(),
    rooms: SEED_ROOMS.map((r) => ({ ...r, live: true, createdBy: 'system', createdAt: Date.now(), endedAt: null, recent: [], muted: [], kicked: [], game: null })),
    users: [],
    wallets: {},
    ledger: [],
    moments: [],
    revenue: { coinsSpent: 0, hostCoins: 0, platformCoins: 0, topupCoins: 0, topupEGP: 0, topups: 0 },
    reports: [],
    stats: { messages: 0, gifts: 0, joins: 0, roomsCreated: 0 },
    daily: {},
    events: []
  }
}

// دمج نسختين من حالة العالم (كل عميل بيكتب نسخته، والدمج بيجمع اللي ضاع)
export function mergeDoc(local, inc) {
  if (!local) return inc
  if (!inc || !inc.rooms) return local
  const out = JSON.parse(JSON.stringify(inc))

  // عدادات: بتزيد بس → خد الأكبر
  out.stats = out.stats || {}
  for (const k of Object.keys(local.stats || {})) out.stats[k] = Math.max(out.stats[k] || 0, local.stats[k] || 0)

  out.daily = out.daily || {}
  for (const k of Object.keys(local.daily || {})) {
    const a = out.daily[k] || {}, b = local.daily[k] || {}
    out.daily[k] = { joins: Math.max(a.joins || 0, b.joins || 0), msgs: Math.max(a.msgs || 0, b.msgs || 0), gifts: Math.max(a.gifts || 0, b.gifts || 0) }
  }

  out.revenue = out.revenue || {}
  for (const k of Object.keys(local.revenue || {})) out.revenue[k] = Math.max(out.revenue[k] || 0, local.revenue[k] || 0)

  // المستخدمين: اتحاد بالمُعرِّف
  const umap = new Map()
  for (const u of [...(local.users || []), ...(out.users || [])]) {
    const prev = umap.get(u.uid)
    if (!prev || (u.lastSeen || 0) >= (prev.lastSeen || 0)) umap.set(u.uid, u)
  }
  out.users = [...umap.values()]

  // المحافظ: الأحدث وقتاً
  out.wallets = out.wallets || {}
  for (const uid of Object.keys(local.wallets || {})) {
    const a = out.wallets[uid], b = local.wallets[uid]
    if (!a || (b.ts || 0) >= (a.ts || 0)) out.wallets[uid] = b
  }

  // الغرف: الأساس الأحدث، والرسائل اتحاد
  const rmap = new Map()
  for (const r of [...(out.rooms || []), ...(local.rooms || [])]) {
    const prev = rmap.get(r.id)
    if (!prev) { rmap.set(r.id, { ...r }); continue }
    const base = (r.rts || 0) >= (prev.rts || 0) ? r : prev
    const merged = { ...base }
    const seen = new Set()
    merged.recent = []
    for (const m of [...(prev.recent || []), ...(r.recent || [])]) {
      if (!seen.has(m.id)) { seen.add(m.id); merged.recent.push(m) }
    }
    merged.recent = merged.recent.sort((a, b) => a.ts - b.ts).slice(-40)
    const g1 = (r.game && r.game.ts) || 0, g2 = (prev.game && prev.game.ts) || 0
    merged.game = g1 >= g2 ? r.game : prev.game
    rmap.set(r.id, merged)
  }
  out.rooms = [...rmap.values()]

  // البلاغات: اتحاد، والمقفول بيفضل مقفول
  const cmap = new Map()
  for (const c of [...(local.reports || []), ...(out.reports || [])]) {
    const prev = cmap.get(c.id)
    if (!prev) { cmap.set(c.id, c); continue }
    cmap.set(c.id, (c.dts || 0) > (prev.dts || 0) ? c : prev)
  }
  out.reports = [...cmap.values()].sort((a, b) => b.ts - a.ts)

  // اللحظات: اتحاد + لايكات وتعليقات
  const mmap = new Map()
  for (const m of [...(out.moments || []), ...(local.moments || [])]) {
    const prev = mmap.get(m.id)
    if (!prev) { mmap.set(m.id, { ...m }); continue }
    const merged = { ...prev, ...m }
    merged.likes = Array.from(new Set([...(prev.likes || []), ...(m.likes || [])]))
    const cs = new Map()
    for (const c of [...(prev.comments || []), ...(m.comments || [])]) cs.set(c.ts + c.text, c)
    merged.comments = [...cs.values()].sort((a, b) => a.ts - b.ts).slice(-20)
    mmap.set(m.id, merged)
  }
  out.moments = [...mmap.values()].sort((a, b) => b.ts - a.ts).slice(0, 60)

  // دفتر الحركات: اتحاد بالمُعرِّف
  const lmap = new Map()
  for (const l of [...(out.ledger || []), ...(local.ledger || [])]) if (!lmap.has(l.id)) lmap.set(l.id, l)
  out.ledger = [...lmap.values()].sort((a, b) => b.ts - a.ts).slice(0, 200)

  // الأحداث: اتحاد
  const emap = new Map()
  for (const e of [...(out.events || []), ...(local.events || [])]) if (!emap.has(e.ts + e.text)) emap.set(e.ts + e.text, e)
  out.events = [...emap.values()].sort((a, b) => b.ts - a.ts).slice(0, 40)

  out.rev = Math.max(out.rev || 0, local.rev || 0) + 1
  out.ts = Date.now()
  return out
}

export function useWorld() {
  const [world, setWorld] = useState(null)
  const [link, setLink] = useState('connecting')
  const [presence, setPresence] = useState({})
  const [roomId, setRoomId] = useState(null)
  const worldRef = useRef(null)
  const meRef = useRef({ uid: getUid(), name: getStoredName() })
  const roomRef = useRef(null)
  const gotState = useRef(false)

  const commit = useCallback((mutator, opts = {}) => {
    const base = worldRef.current
    if (!base) return null
    const next = JSON.parse(JSON.stringify(base))
    mutator(next)
    next.rev = (base.rev || 0) + 1
    next.by = meRef.current.uid
    next.ts = Date.now()
    next.events = (next.events || []).slice(0, 40)
    worldRef.current = next
    setWorld(next)
    if (!opts.localOnly) pub(T.state, next, { retain: true })
    return next
  }, [])

  // الاتصال بالـ broker + استقبال الحالة
  useEffect(() => {
    connect(setLink)
    const un1 = sub(T.state, (doc) => {
      if (!doc || !doc.rooms) return
      gotState.current = true
      const mine = worldRef.current
      const merged = mergeDoc(mine, doc)
      worldRef.current = merged
      setWorld(merged)
      // لو نسختنا فيها حاجة مش عند التاني، انشرها تاني (من غير rev/ts علشان ما يحصلش صدى)
      try {
        const strip = (x) => JSON.stringify({ ...x, rev: 0, ts: 0 })
        if (mine && strip(merged) !== strip(doc)) pub(T.state, merged, { retain: true })
      } catch (e) {}
    })
    const un2 = sub(T.presence, (data, topic) => {
      const parts = topic.split('/')
      const r = parts[3]
      const uid = parts[4]
      setPresence((p) => {
        const next = { ...p, [r]: { ...(p[r] || {}) } }
        if (!data) { delete next[r][uid]; return next }
        next[r][uid] = data
        return next
      })
    })
    const t = setTimeout(() => {
      if (!gotState.current) {
        const doc = seedDoc()
        worldRef.current = doc
        setWorld(doc)
        pub(T.state, doc, { retain: true })
      }
    }, 1800)
    return () => { un1(); un2(); clearTimeout(t) }
  }, [])

  // تنضيف الحضور القديم
  useEffect(() => {
    const i = setInterval(() => {
      setPresence((p) => {
        let changed = false
        const next = {}
        for (const r of Object.keys(p)) {
          next[r] = {}
          for (const uid of Object.keys(p[r])) {
            if (Date.now() - (p[r][uid].ts || 0) < 30000) next[r][uid] = p[r][uid]
            else changed = true
          }
        }
        return changed ? next : p
      })
    }, 5000)
    return () => clearInterval(i)
  }, [])

  // تسجيل المستخدم
  const register = useCallback((name) => {
    meRef.current = { ...meRef.current, name }
    setStoredName(name)
    commit((d) => {
      const i = d.users.findIndex((u) => u.uid === meRef.current.uid)
      const rec = { uid: meRef.current.uid, name, joinedAt: i >= 0 ? d.users[i].joinedAt : Date.now(), lastSeen: Date.now(), role: i >= 0 ? d.users[i].role : 'مستخدم' }
      if (i >= 0) d.users[i] = rec
      else d.users.push(rec)
      d.wallets = d.wallets || {}
      if (!d.wallets[meRef.current.uid]) {
        d.wallets[meRef.current.uid] = { coins: WELCOME_COINS, earned: 0, spent: 0, ts: Date.now() }
        d.ledger = [{ id: 'l' + rnd(9), ts: Date.now(), uid: meRef.current.uid, name, kind: 'welcome', coins: WELCOME_COINS, note: 'رصيد ترحيبي تجريبي (مش فلوس حقيقية)' }, ...(d.ledger || [])].slice(0, 200)
      }
    })
  }, [commit])

  const setName = useCallback((name) => {
    meRef.current = { ...meRef.current, name }
    setStoredName(name)
    commit((d) => {
      const u = d.users.find((x) => x.uid === meRef.current.uid)
      if (u) { u.name = name; u.lastSeen = Date.now() }
    })
    if (roomRef.current) {
      pub(T.presenceTopic(roomRef.current, meRef.current.uid), { name, muted: false, speaking: false, ts: Date.now() }, { retain: true })
    }
  }, [commit])

  // دخول/خروج غرفة + نبضة الحضور
  const publishPresence = useCallback((extra = {}) => {
    const r = roomRef.current
    if (!r) return
    pub(T.presenceTopic(r, meRef.current.uid), {
      name: meRef.current.name || 'ضيف',
      muted: false,
      speaking: false,
      ...extra,
      ts: Date.now()
    }, { retain: true })
  }, [])

  const joinRoom = useCallback((id) => {
    const prev = roomRef.current
    if (prev && prev !== id) pub(T.presenceTopic(prev, meRef.current.uid), '', { retain: true })
    roomRef.current = id
    setRoomId(id)
    publishPresence()
    const room = (worldRef.current?.rooms || []).find((r) => r.id === id)
    commit((d) => {
      d.stats.joins = (d.stats.joins || 0) + 1
      const k = dayKey(Date.now())
      d.daily = d.daily || {}
      d.daily[k] = d.daily[k] || { joins: 0, msgs: 0, gifts: 0 }
      d.daily[k].joins++
      d.events = [{ ts: Date.now(), kind: 'join', text: (meRef.current.name || 'ضيف') + ' دخل ' + (room ? room.title : 'غرفة') }, ...(d.events || [])]
      const u = d.users.find((x) => x.uid === meRef.current.uid)
      if (u) u.lastSeen = Date.now()
    })
  }, [commit, publishPresence])

  const leaveRoom = useCallback(() => {
    const r = roomRef.current
    if (r) pub(T.presenceTopic(r, meRef.current.uid), '', { retain: true })
    roomRef.current = null
    setRoomId(null)
  }, [])

  useEffect(() => {
    const i = setInterval(() => { if (roomRef.current) publishPresence() }, 8000)
    return () => clearInterval(i)
  }, [publishPresence])

  // رسالة
  const sendMessage = useCallback((id, text) => {
    const msg = { id: 'm' + rnd(9), uid: meRef.current.uid, name: meRef.current.name || 'ضيف', text, ts: Date.now(), kind: 'text' }
    commit((d) => {
      const room = d.rooms.find((r) => r.id === id)
      if (!room) return
      room.recent = [...(room.recent || []), msg].slice(-40)
      room.rts = Date.now()
      d.stats.messages = (d.stats.messages || 0) + 1
      const k = dayKey(Date.now())
      d.daily = d.daily || {}
      d.daily[k] = d.daily[k] || { joins: 0, msgs: 0, gifts: 0 }
      d.daily[k].msgs++
      d.events = [{ ts: Date.now(), kind: 'msg', text: msg.name + ' كتب في ' + room.title }, ...(d.events || [])]
    })
    return msg
  }, [commit])

  // هدية
  const sendGift = useCallback((id, gift) => {
    const price = gift.price != null ? gift.price : (GIFT_PRICE[gift.id] || 1)
    const me = meRef.current
    const w = (worldRef.current?.wallets || {})[me.uid] || { coins: 0 }
    if (w.coins < price) return { ok: false, reason: 'رصيد العملات مش كفاية' }
    const g = { id: 'g' + rnd(9), uid: me.uid, name: me.name || 'ضيف', gift: gift.id, giftName: gift.name, price, ts: Date.now(), kind: 'gift' }
    commit((d) => {
      const room = d.rooms.find((r) => r.id === id)
      if (!room) return
      room.recent = [...(room.recent || []), g].slice(-40)
      room.rts = Date.now()
      d.wallets = d.wallets || {}
      const sender = d.wallets[me.uid] || { coins: 0, earned: 0, spent: 0 }
      const hostId = room.createdBy && room.createdBy !== 'system' && room.createdBy !== me.uid ? room.createdBy : null
      const hostCoins = hostId ? Math.round(price * HOST_SHARE) : 0
      sender.coins = Math.max(0, sender.coins - price)
      sender.spent = (sender.spent || 0) + price
      sender.ts = Date.now()
      d.wallets[me.uid] = sender
      if (hostId && hostId !== me.uid) {
        const host = d.wallets[hostId] || { coins: 0, earned: 0, spent: 0 }
        host.coins = (host.coins || 0) + hostCoins
        host.earned = (host.earned || 0) + hostCoins
        host.ts = Date.now()
        d.wallets[hostId] = host
      }
      d.revenue = d.revenue || { coinsSpent: 0, hostCoins: 0, platformCoins: 0, topupCoins: 0, topupEGP: 0, topups: 0 }
      d.revenue.coinsSpent += price
      d.revenue.hostCoins += hostCoins
      d.revenue.platformCoins += price - hostCoins
      d.ledger = [{ id: 'l' + rnd(9), ts: Date.now(), uid: me.uid, name: g.name, kind: 'gift', coins: -price, note: gift.name + ' في ' + room.title }, ...(d.ledger || [])].slice(0, 200)
      if (hostId) {
        d.ledger = [{ id: 'l' + rnd(9), ts: Date.now(), uid: hostId, name: (d.users.find((u) => u.uid === hostId) || {}).name || 'المضيف', kind: 'earn', coins: hostCoins, note: 'أرباح من ' + gift.name }, ...(d.ledger || [])].slice(0, 200)
      }
      d.stats.gifts = (d.stats.gifts || 0) + 1
      const k = dayKey(Date.now())
      d.daily = d.daily || {}
      d.daily[k] = d.daily[k] || { joins: 0, msgs: 0, gifts: 0 }
      d.daily[k].gifts++
      d.events = [{ ts: Date.now(), kind: 'gift', text: g.name + ' أرسل ' + gift.name + ' في ' + room.title }, ...(d.events || [])]
    })
    return { ok: true, gift: g }
  }, [commit])

  // شحن العملات — تجريبي، مفيش فلوس بتتحصل
  const topup = useCallback((pack) => {
    const me = meRef.current
    commit((d) => {
      d.wallets = d.wallets || {}
      const w = d.wallets[me.uid] || { coins: 0, earned: 0, spent: 0 }
      w.coins = (w.coins || 0) + pack.coins
      w.ts = Date.now()
      d.wallets[me.uid] = w
      d.revenue = d.revenue || { coinsSpent: 0, hostCoins: 0, platformCoins: 0, topupCoins: 0, topupEGP: 0, topups: 0 }
      d.revenue.topupCoins += pack.coins
      d.revenue.topupEGP += pack.egp
      d.revenue.topups += 1
      d.ledger = [{ id: 'l' + rnd(9), ts: Date.now(), uid: me.uid, name: me.name || 'ضيف', kind: 'topup', coins: pack.coins, note: 'شحن تجريبي ' + pack.egp + ' ج.م (مدفوعش فلوس حقيقية)' }, ...(d.ledger || [])].slice(0, 200)
      d.events = [{ ts: Date.now(), kind: 'topup', text: (me.name || 'ضيف') + ' شحن ' + pack.coins + ' عملة (تجريبي)' }, ...(d.events || [])]
    })
    return { ok: true }
  }, [commit])

  // لعبة النرد — الحالة على السيرفر، الكل بيشوف نفس الرمية
  const startGame = useCallback((id) => {
    commit((d) => {
      const room = d.rooms.find((r) => r.id === id)
      if (!room) return
      room.game = { id: 'gm' + rnd(6), kind: 'dice', round: 1, turn: meRef.current.uid, order: [], rolls: [], scores: {}, startedBy: meRef.current.name || 'ضيف', ts: Date.now(), over: false }
      d.events = [{ ts: Date.now(), kind: 'game', text: 'لعبة نرد بدأت في ' + room.title }, ...(d.events || [])]
    })
  }, [commit])

  const rollDice = useCallback((id) => {
    const me = meRef.current
    const room = (worldRef.current?.rooms || []).find((r) => r.id === id)
    const g = room && room.game
    if (!g || g.over) return { ok: false }
    if (g.turn && g.turn !== me.uid && Object.keys(g.scores || {}).length > 0) return { ok: false, reason: 'مش دورك' }
    const a = 1 + Math.floor(Math.random() * 6)
    const b = 1 + Math.floor(Math.random() * 6)
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (!r || !r.game) return
      const game = r.game
      game.rolls = [...(game.rolls || []), { uid: me.uid, name: me.name || 'ضيف', a, b, ts: Date.now() }].slice(-20)
      game.scores = game.scores || {}
      game.scores[me.uid] = (game.scores[me.uid] || 0) + a + b
      game.round = (game.round || 1) + 1
      game.turn = null
      game.ts = Date.now()
      d.events = [{ ts: Date.now(), kind: 'game', text: (me.name || 'ضيف') + ' رمى ' + a + ' و' + b }, ...(d.events || [])]
    })
    return { ok: true, a, b }
  }, [commit])

  const endGame = useCallback((id) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (r && r.game) { r.game.over = true; r.game.ts = Date.now() }
    })
  }, [commit])

  // لحظات (فيد)
  const addMoment = useCallback((text, mood) => {
    const me = meRef.current
    commit((d) => {
      d.moments = [{ id: 'mo' + rnd(8), uid: me.uid, name: me.name || 'ضيف', text, mood: mood || '🙂', ts: Date.now(), likes: [], comments: [] }, ...(d.moments || [])].slice(0, 60)
      d.events = [{ ts: Date.now(), kind: 'moment', text: (me.name || 'ضيف') + ' كتب لحظة' }, ...(d.events || [])]
    })
  }, [commit])

  const likeMoment = useCallback((mid) => {
    const me = meRef.current
    commit((d) => {
      const m = (d.moments || []).find((x) => x.id === mid)
      if (!m) return
      m.likes = m.likes || []
      m.likes = m.likes.includes(me.uid) ? m.likes.filter((x) => x !== me.uid) : [...m.likes, me.uid]
    })
  }, [commit])

  const commentMoment = useCallback((mid, text) => {
    const me = meRef.current
    commit((d) => {
      const m = (d.moments || []).find((x) => x.id === mid)
      if (!m) return
      m.comments = [...(m.comments || []), { uid: me.uid, name: me.name || 'ضيف', text, ts: Date.now() }].slice(-20)
    })
  }, [commit])

  // غرف
  const createRoom = useCallback((data) => {
    const id = 'r' + rnd(8)
    commit((d) => {
      d.rooms.unshift({
        id, title: data.title, subtitle: data.subtitle || 'غرفة جديدة', category: data.category || 'دردشة',
        cover: Math.floor(Math.random() * 8), live: true, createdBy: meRef.current.uid,
        createdAt: Date.now(), endedAt: null, recent: [], muted: [], kicked: []
      })
      d.stats.roomsCreated = (d.stats.roomsCreated || 0) + 1
      d.events = [{ ts: Date.now(), kind: 'room', text: (meRef.current.name || 'ضيف') + ' فتح غرفة ' + data.title }, ...(d.events || [])]
    })
    return id
  }, [commit])

  const endRoom = useCallback((id) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (r) { r.live = false; r.endedAt = Date.now(); r.rts = Date.now() }
      d.events = [{ ts: Date.now(), kind: 'admin', text: 'المشرف قفل غرفة ' + (r ? r.title : '') }, ...(d.events || [])]
    })
  }, [commit])

  const reopenRoom = useCallback((id) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (r) { r.live = true; r.endedAt = null; r.rts = Date.now() }
    })
  }, [commit])

  const setMutedByAdmin = useCallback((id, uid, on) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (!r) return
      r.muted = r.muted || []
      r.muted = on ? Array.from(new Set([...r.muted, uid])) : r.muted.filter((x) => x !== uid)
      r.rts = Date.now()
      d.events = [{ ts: Date.now(), kind: 'admin', text: (on ? 'المشرف كتم ' : 'المشرف سمح بـ ') + uid + ' في ' + r.title }, ...(d.events || [])]
    })
  }, [commit])

  const kick = useCallback((id, uid) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (!r) return
      r.kicked = Array.from(new Set([...(r.kicked || []), uid]))
      r.rts = Date.now()
      d.events = [{ ts: Date.now(), kind: 'admin', text: 'المشرف طلّع ' + uid + ' من ' + r.title }, ...(d.events || [])]
    })
  }, [commit])

  const clearKick = useCallback((id, uid) => {
    commit((d) => {
      const r = d.rooms.find((x) => x.id === id)
      if (r) { r.kicked = (r.kicked || []).filter((x) => x !== uid); r.rts = Date.now() }
    })
  }, [commit])

  // بلاغات
  const reportMessage = useCallback((roomId, msg, reason) => {
    commit((d) => {
      const room = d.rooms.find((r) => r.id === roomId)
      d.reports = [{
        id: 'c' + rnd(8), roomId, roomTitle: room ? room.title : '', text: (reason || 'بلاغ') + ': "' + (msg.text || '').slice(0, 60) + '"',
        by: msg.name || 'مستخدم', level: 'متوسط', ts: Date.now(), status: 'open', msgId: msg.id
      }, ...(d.reports || [])]
      d.events = [{ ts: Date.now(), kind: 'report', text: 'بلاغ جديد في ' + (room ? room.title : '') }, ...(d.events || [])]
    })
  }, [commit])

  const dismissReport = useCallback((id) => {
    commit((d) => {
      const r = (d.reports || []).find((x) => x.id === id)
      if (r) { r.status = 'done'; r.dts = Date.now() }
    })
  }, [commit])

  const me = meRef.current
  const myPresence = presence[roomId] || {}

  return {
    world, link, presence, roomId, me,
    myPresence,
    actions: { register, setName, joinRoom, leaveRoom, sendMessage, sendGift, createRoom, endRoom, reopenRoom, setMutedByAdmin, kick, clearKick, reportMessage, dismissReport, publishPresence, topup, startGame, rollDice, endGame, addMoment, likeMoment, commentMoment },
    wallet: (uid) => (world?.wallets || {})[uid] || { coins: 0, earned: 0, spent: 0 },
    ledgerOf: (uid) => (world?.ledger || []).filter((l) => l.uid === uid).slice(0, 30),
    roomsIn: (id) => Object.entries(presence[id] || {}).map(([uid, p]) => ({ uid, ...p })).sort((a, b) => (a.ts || 0) - (b.ts || 0))
  }
}
