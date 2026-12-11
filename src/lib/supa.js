// طبقة البيانات الحقيقية على Supabase — نفس واجهة useWorld القديمة علشان الشاشات تفضل زي ما هي
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { GIFTS } from '../components.jsx'

const SUPA_URL = 'https://nnajgpvmhuwevvoetglg.supabase.co'
const SUPA_KEY = 'sb_publishable_sj4ea9JEDJZ24TNEV9p8DQ_FqzJUjTW'

export const supa = createClient(SUPA_URL, SUPA_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
})

const GIFT_NAME = Object.fromEntries(GIFTS.map((g) => [g.id, g.name]))
const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10)
const ms = (iso) => (iso ? +new Date(iso) : 0)

export function useAuth() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    supa.auth.getSession().then(({ data }) => {
      if (!alive) return
      setSession(data.session || null)
      setReady(true)
    })
    const { data: sub } = supa.auth.onAuthStateChange((_e, s) => { setSession(s || null) })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [])

  const signUp = useCallback(async (email, password, name) => {
    const base = (email.split('@')[0] || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14) || 'user'
    const handle = (base.length >= 3 ? base : base + 'user').slice(0, 18) + Math.floor(Math.random() * 900 + 100)
    const { data, error } = await supa.auth.signUp({ email, password, options: { data: { handle, name } } })
    if (error) return { ok: false, error: error.message }
    if (!data.session) return { ok: false, error: 'الحساب اتعمل بس محتاج تأكيد الإيميل الأول' }
    return { ok: true }
  }, [])

  const signIn = useCallback(async (email, password) => {
    const { error } = await supa.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }, [])

  const signOut = useCallback(async () => { await supa.auth.signOut() }, [])

  return { session, ready, signUp, signIn, signOut }
}

export function useWorld(session) {
  const [rooms, setRooms] = useState([])
  const [messages, setMessages] = useState([])
  const [members, setMembers] = useState([])
  const [profiles, setProfiles] = useState([])
  const [reports, setReports] = useState([])
  const [ledger, setLedger] = useState([])
  const [moments, setMoments] = useState([])
  const [likes, setLikes] = useState([])
  const [comments, setComments] = useState([])
  const [games, setGames] = useState({})
  const [loaded, setLoaded] = useState(false)
  const [roomId, setRoomId] = useState(null)
  const [link, setLink] = useState('connecting')
  const roomRef = useRef(null)
  const reloadTimer = useRef(null)

  const me = useMemo(() => {
    const p = profiles.find((x) => x.id === session?.user?.id)
    return { uid: session?.user?.id || '', name: p?.name || '', role: p?.role || 'user', coins: p?.coins || 0 }
  }, [profiles, session])

  const load = useCallback(async () => {
    if (!session) return
    try {
      const [r, m, mb, pr, rp, lg, mo, lk, cm, gm] = await Promise.all([
        supa.from('rooms').select('*').order('created_at', { ascending: false }),
        supa.from('messages').select('*').order('created_at', { ascending: false }).limit(300),
        supa.from('members').select('*'),
        supa.from('profiles').select('id,name,coins,created_at'),
        supa.from('reports').select('*').order('created_at', { ascending: false }).limit(50),
        supa.from('ledger').select('*').order('created_at', { ascending: false }).limit(60),
        supa.from('moments').select('*').order('created_at', { ascending: false }).limit(40),
        supa.from('moment_likes').select('*'),
        supa.from('moment_comments').select('*').order('created_at'),
        supa.from('room_games').select('*')
      ])
      if (r.data) setRooms(r.data)
      if (m.data) setMessages(m.data)
      if (mb.data) setMembers(mb.data)
      if (pr.data) setProfiles(pr.data)
      setReports(rp.data || [])
      setLedger(lg.data || [])
      setMoments(mo.data || [])
      setLikes(lk.data || [])
      setComments(cm.data || [])
      if (gm.data) setGames(Object.fromEntries(gm.data.map((g) => [g.room_id, g.state])))
      setLoaded(true)
      setLink('online')
    } catch (e) { setLink('error') }
  }, [session])

  useEffect(() => { load() }, [load])

  // تحديث لحظي: أي تغيير في الجداول → نعيد القراءة
  useEffect(() => {
    if (!session) return
    const bump = () => {
      clearTimeout(reloadTimer.current)
      reloadTimer.current = setTimeout(() => load(), 350)
    }
    const ch = supa.channel('raneen-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_games' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'moments' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'moment_likes' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'moment_comments' }, bump)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, bump)
      .subscribe((s) => { window.__raneenRT = s; if (s === 'SUBSCRIBED') setLink('online') })
    const hb = setInterval(() => { if (roomRef.current) heartbeat(roomRef.current) }, 15000)
    const poll = setInterval(() => { if (roomRef.current) load() }, 4000)
    return () => { clearInterval(hb); clearInterval(poll); clearTimeout(reloadTimer.current); supa.removeChannel(ch) }
  }, [session, load])

  const heartbeat = async (rid) => {
    if (!session) return
    await supa.from('members').update({ last_seen: new Date().toISOString() }).eq('room_id', rid).eq('user_id', session.user.id)
  }

  const nameOf = useCallback((uid) => (profiles.find((p) => p.id === uid) || {}).name || 'ضيف', [profiles])

  const world = useMemo(() => {
    if (!loaded) return null
    const byRoom = {}
    for (const m of messages) (byRoom[m.room_id] = byRoom[m.room_id] || []).push(m)
    const daily = {}
    for (const m of messages) {
      const k = dayKey(ms(m.created_at))
      daily[k] = daily[k] || { msgs: 0, gifts: 0, joins: 0 }
      if (m.kind === 'gift') daily[k].gifts++
      else if (m.kind === 'text') daily[k].msgs++
    }
    for (const m of members) {
      const k = dayKey(ms(m.joined_at))
      daily[k] = daily[k] || { msgs: 0, gifts: 0, joins: 0 }
      daily[k].joins++
    }
    const events = messages.slice(0, 40).map((m) => ({
      ts: ms(m.created_at),
      kind: m.kind === 'gift' ? 'gift' : 'msg',
      text: m.kind === 'gift' ? nameOf(m.user_id) + ' أرسل ' + (GIFT_NAME[m.gift_id] || 'هدية') : nameOf(m.user_id) + ' كتب'
    }))
    const revenue = ledger.reduce((acc, l) => {
      if (l.kind === 'gift_spend') acc.coinsSpent += -l.coins
      if (l.kind === 'host_earn') acc.hostCoins += l.coins
      if (l.kind === 'platform') acc.platformCoins += l.coins
      if (l.kind === 'topup') { acc.topupCoins += l.coins; acc.topups++ }
      return acc
    }, { coinsSpent: 0, hostCoins: 0, platformCoins: 0, topupCoins: 0, topups: 0 })

    return {
      rooms: rooms.map((r) => ({
        id: r.id, title: r.title, subtitle: r.subtitle, category: r.category,
        live: r.live, createdBy: r.created_by, createdAt: ms(r.created_at),
        endedAt: r.ended_at ? ms(r.ended_at) : null,
        recent: (byRoom[r.id] || []).slice().reverse().map((m) => ({
          id: m.id, uid: m.user_id, name: nameOf(m.user_id), text: m.text || '',
          ts: ms(m.created_at), kind: m.kind, gift: m.gift_id, giftName: GIFT_NAME[m.gift_id] || ''
        })),
        muted: members.filter((x) => x.room_id === r.id && x.muted).map((x) => x.user_id),
        kicked: members.filter((x) => x.room_id === r.id && x.kicked).map((x) => x.user_id),
        game: games[r.id] || null
      })),
      users: profiles.map((p) => ({ uid: p.id, name: p.name, role: 'مستخدم', lastSeen: ms(p.created_at) })),
      reports: reports.map((r) => ({
        id: r.id, roomTitle: (rooms.find((x) => x.id === r.room_id) || {}).title || 'غرفة',
        text: r.reason, by: nameOf(r.by_user), level: 'متوسط', ts: ms(r.created_at), status: r.status
      })),
      stats: {
        messages: messages.filter((m) => m.kind === 'text').length,
        gifts: messages.filter((m) => m.kind === 'gift').length,
        joins: members.length,
        roomsCreated: rooms.length
      },
      daily, events,
      moments: moments.map((m) => ({
        id: m.id, uid: m.user_id, name: nameOf(m.user_id), text: m.text, mood: m.mood, ts: ms(m.created_at),
        likes: likes.filter((l) => l.moment_id === m.id).map((l) => l.user_id),
        comments: comments.filter((c) => c.moment_id === m.id).map((c) => ({ uid: c.user_id, name: nameOf(c.user_id), text: c.text, ts: ms(c.created_at) }))
      })),
      wallets: { [me.uid]: { coins: me.coins, earned: 0, spent: 0 } },
      ledger: ledger.map((l) => ({ id: l.id, uid: l.user_id, kind: l.kind, coins: l.coins, note: l.note, ts: ms(l.created_at) })),
      revenue
    }
  }, [loaded, rooms, messages, members, profiles, reports, ledger, moments, likes, comments, games, me, nameOf])

  const roomsIn = useCallback((id) => {
    const cut = Date.now() - 45000
    return members
      .filter((m) => m.room_id === id && !m.kicked && ms(m.last_seen) > cut)
      .map((m) => ({ uid: m.user_id, name: nameOf(m.user_id), muted: m.muted, ts: ms(m.joined_at) }))
      .sort((a, b) => a.ts - b.ts)
  }, [members, nameOf])

  const actions = useMemo(() => ({
    register: async (name) => { await supa.from('profiles').update({ name }).eq('id', session.user.id); load() },
    setName: async (name) => { await supa.from('profiles').update({ name }).eq('id', session.user.id); load() },
    joinRoom: async (id) => {
      roomRef.current = id
      setRoomId(id)
      const uid = session.user.id
      const existing = members.find((m) => m.room_id === id && m.user_id === uid)
      const now = new Date().toISOString()
      if (existing) await supa.from('members').update({ last_seen: now, kicked: false }).eq('room_id', id).eq('user_id', uid)
      else await supa.from('members').insert({ room_id: id, user_id: uid, last_seen: now })
      load()
    },
    leaveRoom: async () => {
      const rid = roomRef.current
      roomRef.current = null
      setRoomId(null)
      if (rid) { await supa.from('members').update({ last_seen: new Date(0).toISOString() }).eq('room_id', rid).eq('user_id', session.user.id); load() }
    },
    sendMessage: async (id, text) => {
      const { error } = await supa.from('messages').insert({ room_id: id, user_id: session.user.id, kind: 'text', text })
      if (error) return { ok: false, reason: error.message }
      load(); return { ok: true }
    },
    sendGift: async (id, gift) => {
      const { data, error } = await supa.rpc('send_gift', { p_room: id, p_gift: gift.id })
      if (error) return { ok: false, reason: error.message.includes('insufficient') ? 'رصيد العملات مش كفاية' : error.message }
      load(); return { ok: true, coins: data?.coins }
    },
    createRoom: async (data) => {
      const { data: rows, error } = await supa.from('rooms').insert({
        title: data.title, subtitle: data.subtitle || 'دردشة صوتية مباشرة',
        category: data.category || 'دردشة', created_by: session.user.id
      }).select('id')
      if (error) return null
      load(); return rows[0].id
    },
    endRoom: async (id) => { await supa.from('rooms').update({ live: false, ended_at: new Date().toISOString() }).eq('id', id); load() },
    reopenRoom: async (id) => { await supa.from('rooms').update({ live: true, ended_at: null }).eq('id', id); load() },
    setMutedByAdmin: async (id, uid, on) => { await supa.from('members').update({ muted: !!on }).eq('room_id', id).eq('user_id', uid); load() },
    kick: async (id, uid) => { await supa.from('members').update({ kicked: true, last_seen: new Date(0).toISOString() }).eq('room_id', id).eq('user_id', uid); load() },
    clearKick: async (id, uid) => { await supa.from('members').update({ kicked: false }).eq('room_id', id).eq('user_id', uid); load() },
    reportMessage: async (id, msg, reason) => {
      await supa.from('reports').insert({ room_id: id, message_id: msg.id, by_user: session.user.id, reason: (reason || 'بلاغ') + ': "' + (msg.text || '').slice(0, 60) + '"' })
      load()
    },
    dismissReport: async (id) => { await supa.from('reports').update({ status: 'done', resolved_at: new Date().toISOString() }).eq('id', id); load() },
    topup: async (pack) => { const { error } = await supa.rpc('demo_topup', { p_coins: pack.coins }); if (!error) load(); return { ok: !error } },
    startGame: async (id) => {
      const state = { id: 'g' + Math.random().toString(36).slice(2, 8), kind: 'dice', round: 1, rolls: [], scores: {}, over: false, ts: Date.now() }
      await supa.from('room_games').upsert({ room_id: id, state, updated_at: new Date().toISOString() })
      load()
    },
    rollDice: async (id) => {
      const cur = games[id]
      if (!cur || cur.over) return { ok: false }
      const a = 1 + Math.floor(Math.random() * 6)
      const b = 1 + Math.floor(Math.random() * 6)
      const state = {
        ...cur, round: (cur.round || 1) + 1, ts: Date.now(),
        rolls: [...(cur.rolls || []), { uid: session.user.id, name: me.name || 'ضيف', a, b, ts: Date.now() }].slice(-20),
        scores: { ...(cur.scores || {}), [session.user.id]: ((cur.scores || {})[session.user.id] || 0) + a + b }
      }
      await supa.from('room_games').update({ state, updated_at: new Date().toISOString() }).eq('room_id', id)
      load(); return { ok: true, a, b }
    },
    endGame: async (id) => {
      const cur = games[id]
      if (!cur) return
      await supa.from('room_games').update({ state: { ...cur, over: true, ts: Date.now() } }).eq('room_id', id)
      load()
    },
    addMoment: async (text, mood) => { await supa.from('moments').insert({ user_id: session.user.id, text, mood }); load() },
    likeMoment: async (mid) => {
      const mine = likes.find((l) => l.moment_id === mid && l.user_id === session.user.id)
      if (mine) await supa.from('moment_likes').delete().eq('moment_id', mid).eq('user_id', session.user.id)
      else await supa.from('moment_likes').insert({ moment_id: mid, user_id: session.user.id })
      load()
    },
    commentMoment: async (mid, text) => { await supa.from('moment_comments').insert({ moment_id: mid, user_id: session.user.id, text }); load() },
    publishPresence: async () => { if (roomRef.current) heartbeat(roomRef.current) }
  }), [session, members, games, me, likes, load])

  return {
    world, link, roomId, me, loaded,
    myPresence: {},
    actions,
    roomsIn,
    wallet: (uid) => (uid === me.uid ? { coins: me.coins, earned: 0, spent: 0 } : { coins: 0, earned: 0, spent: 0 }),
    ledgerOf: (uid) => (uid === me.uid ? (world?.ledger || []) : [])
  }
}
