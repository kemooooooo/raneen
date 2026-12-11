import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar, Icon } from './components.jsx'
import { useAuth, useWorld } from './lib/supa.js'
import { useVoice } from './lib/voice.js'
import Home from './screens/Home.jsx'
import Discover from './screens/Discover.jsx'
import Room from './screens/Room.jsx'
import Admin from './screens/Admin.jsx'
import { Agencies, More } from './screens/More.jsx'
import Wallet from './screens/Wallet.jsx'
import Moments from './screens/Moments.jsx'
import Plan from './screens/Plan.jsx'

const roomIdFromRoute = (route) => {
  const m = route.match(/^#\/room\/([^/?]+)/)
  return m ? m[1] : null
}

function RoomScreen({ room, w, onLeave, onShare, toast }) {
  const coins = w.wallet(w.me.uid).coins || 0
  const voice = useVoice(room.id, w.me.uid, true)
  const presence = w.roomsIn(room.id)
  const mePresent = presence.find((p) => p.uid === w.me.uid)
  const people = mePresent ? presence : [{ uid: w.me.uid, name: w.me.name || 'ضيف', ts: Date.now() }, ...presence]
  const mutedByAdmin = (room.muted || []).includes(w.me.uid)

  useEffect(() => { if (mutedByAdmin && !voice.muted) voice.setMuted(true) }, [mutedByAdmin])
  useEffect(() => {
    if ((room.kicked || []).includes(w.me.uid)) {
      toast('المشرف طلّعك من الغرفة')
      w.actions.clearKick(room.id, w.me.uid)
      onLeave()
    }
  }, [room.kicked])

  return (
    <Room
      room={room}
      people={people}
      me={w.me}
      voice={voice}
      actions={w.actions}
      onLeave={onLeave}
      onShare={onShare}
      toast={toast}
      coins={coins}
    />
  )
}

function AuthScreen({ auth }) {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const res = mode === 'signup'
      ? await auth.signUp(email.trim(), password, name.trim() || 'ضيف')
      : await auth.signIn(email.trim(), password)
    setBusy(false)
    if (!res.ok) setErr(res.error || 'حصلت مشكلة')
  }

  return (
    <div className="app-shell">
      <div className="phone">
        <div className="demobar">نسخة تجريبية · مفيش فلوس حقيقية</div>
        <div className="screen" style={{ padding: 22, justifyContent: 'center', gap: 14 }}>
          <div style={{ textAlign: 'center', marginBottom: 6 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>رنين</h2>
            <p className="muted small" style={{ marginTop: 4 }}>
              {mode === 'signin' ? 'ادخل بحسابك' : 'اعمل حساب جديد في رنين'}
            </p>
          </div>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mode === 'signup' && (
              <label className="field"><span>اسمك</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك في الغرف" maxLength={24} required />
              </label>
            )}
            <label className="field"><span>الإيميل</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required dir="ltr" />
            </label>
            <label className="field"><span>كلمة السر</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="٨ حروف على الأقل" minLength={8} required dir="ltr" />
            </label>
            {err && <div className="small" style={{ color: '#e0455f' }}>{err}</div>}
            <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
              {busy ? 'لحظة...' : mode === 'signin' ? 'دخول' : 'إنشاء الحساب'}
            </button>
          </form>
          <button className="link" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr('') }}>
            {mode === 'signin' ? 'معنديش حساب — اعمل واحد' : 'عندي حساب — ادخل'}
          </button>
          <p className="small muted" style={{ textAlign: 'center', marginTop: 8 }}>
            الحسابات بقت حقيقية ومحفوظة على السيرفر. العملات لسه تجريبية.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const auth = useAuth()
  const w = useWorld(auth.session)
  const [route, setRoute] = useState(window.location.hash || '#/home')
  const [toastMsg, setToastMsg] = useState(null)
  const [fabOpen, setFabOpen] = useState(false)
  const [newRoom, setNewRoom] = useState({ title: '', category: 'دردشة' })
  const toastTimer = useRef(null)
  const registered = useRef(false)

  const toast = useCallback((text) => {
    setToastMsg(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(null), 2400)
  }, [])

  const go = useCallback((hash) => {
    if (window.location.hash === hash) setRoute(hash)
    else window.location.hash = hash
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash || '#/home')
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/home'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (w.world && !registered.current && w.me.name) registered.current = true
  }, [w.world, w.me.name])

  const roomId = roomIdFromRoute(route)
  const room = (w.world?.rooms || []).find((r) => r.id === roomId)

  useEffect(() => {
    if (roomId && w.world) w.actions.joinRoom(roomId)
    else w.actions.leaveRoom()
    return () => { if (roomId) w.actions.leaveRoom() }
  }, [roomId, !!w.world])

  const openRoom = (id) => go('#/room/' + id)
  const leaveRoom = () => go('#/discover')

  const share = async () => {
    const url = window.location.origin + window.location.pathname + '#/room/' + (roomId || '')
    try {
      if (navigator.share) await navigator.share({ title: 'رنين', text: 'تعال الغرفة على رنين', url })
      else { await navigator.clipboard.writeText(url); toast('اللينك اتنسخ — ابعته لصاحبك') }
    } catch (e) { toast('اللينك: ' + url) }
  }

  const createRoom = () => {
    const title = newRoom.title.trim() || 'غرفة ' + (w.me.name || 'جديدة')
    const id = w.actions.createRoom({ title, category: newRoom.category, subtitle: 'دردشة صوتية مباشرة' })
    setFabOpen(false)
    setNewRoom({ title: '', category: 'دردشة' })
    go('#/room/' + id)
  }

  const isAdmin = route.startsWith('#/admin')
  const showTabs = !isAdmin && !roomId

  let screen
  if (isAdmin) {
    const page = route.replace('#/admin', '').replace(/^\//, '')
    screen = <Admin page={page} go={go} w={w} toast={toast} />
  } else if (roomId) {
    screen = room ? (
      room.live === false ? (
        <div className="screen" style={{ padding: 24, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <h2 style={{ fontSize: 17 }}>الغرفة اتقفلت</h2>
          <p className="muted small">المشرف قفل الغرفة دي.</p>
          <button className="btn btn--primary" onClick={() => go('#/discover')}>ارجع للغرف</button>
        </div>
      ) : <RoomScreen room={room} w={w} onLeave={leaveRoom} onShare={share} toast={toast} />
    ) : <div className="empty">الغرفة مش موجودة</div>
  } else if (route === '#/discover') {
    screen = <Discover rooms={(w.world?.rooms || []).filter((r) => r.live !== false)} w={w} openRoom={openRoom} go={go} />
  } else if (route === '#/agencies') {
    screen = <Agencies go={go} w={w} />
  } else if (route === '#/more') {
    screen = <More go={go} w={w} />
  } else if (route === '#/wallet') {
    screen = <Wallet w={w} go={go} toast={toast} />
  } else if (route === '#/moments') {
    screen = <Moments w={w} toast={toast} />
  } else if (route === '#/plan') {
    screen = <Plan go={go} />
  } else {
    screen = <Home go={go} w={w} openRoom={openRoom} toast={toast} />
  }

  const shell = (
    <>
      {screen}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  )

  if (!auth.ready) {
    return (
      <div className="app-shell"><div className="phone">
        <div className="empty" style={{ margin: 'auto' }}>بيفتح رنين...</div>
      </div></div>
    )
  }
  if (!auth.session) return <AuthScreen auth={auth} />

  if (isAdmin) return <div className="admin-shell">{shell}</div>

  return (
    <div className="app-shell">
      <div className="phone">
        <div className="demobar">نسخة تجريبية · الحسابات حقيقية · العملات والفلوس لسه تجريبية</div>
        {screen}

        {showTabs && (
          <nav className="tabbar">
            <button className={'tab' + (route === '#/home' ? ' tab--active' : '')} onClick={() => go('#/home')}>
              <Icon name="home" size={21} /><span>الرئيسية</span>
            </button>
            <button className={'tab' + (route === '#/discover' ? ' tab--active' : '')} onClick={() => go('#/discover')}>
              <Icon name="users" size={21} /><span>الفرق</span>
            </button>
            <button className="tab" onClick={() => setFabOpen(true)} aria-label="غرفة جديدة">
              <span className="tab__fab"><Icon name="mic" size={24} stroke={2} /></span>
            </button>
            <button className={'tab' + (route === '#/agencies' ? ' tab--active' : '')} onClick={() => go('#/agencies')}>
              <Icon name="headphones" size={21} /><span>الوكلات</span>
            </button>
            <button className={'tab' + (route === '#/more' ? ' tab--active' : '')} onClick={() => go('#/more')}>
              <Icon name="dots" size={21} stroke={2.8} /><span>المزيد</span>
            </button>
          </nav>
        )}

        {toastMsg && <div className="toast">{toastMsg}</div>}

        {fabOpen && (
          <div className="sheet-backdrop" onClick={() => setFabOpen(false)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <div className="sheet__grip" />
              <div className="sheet__title">افتح غرفة</div>
              <label className="field">
                <span>اسم الغرفة</span>
                <input value={newRoom.title} onChange={(e) => setNewRoom({ ...newRoom, title: e.target.value })} placeholder="مثلاً: جلسة الأصدقاء" />
              </label>
              <div className="chipsrow">
                {['دردشة', 'موسيقى', 'ثقافة', 'ترفيه'].map((c) => (
                  <button key={c} className={'filter' + (newRoom.category === c ? ' filter--on' : '')} onClick={() => setNewRoom({ ...newRoom, category: c })}>{c}</button>
                ))}
              </div>
              <button className="btn btn--primary btn--block" style={{ marginTop: 12 }} onClick={createRoom}>افتح الغرفة</button>
              <button className="sheet__row" onClick={() => { setFabOpen(false); go('#/discover') }}>
                <Icon name="headphones" size={18} /><span>أو انضم لغرفة موجودة</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
