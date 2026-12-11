import React, { useMemo, useState } from 'react'
import { Avatar, Chart, Icon, Logo, StatusChip } from '../components.jsx'
import { seriesFrom } from './Home.jsx'

const NAV = [
  { key: '', label: 'الرئيسية', icon: 'home' },
  { key: 'users', label: 'المستخدمون', icon: 'users' },
  { key: 'rooms', label: 'الغرف', icon: 'mic' },
  { key: 'content', label: 'البلاغات', icon: 'content' },
  { key: 'reports', label: 'التقارير', icon: 'reports' },
  { key: 'settings', label: 'الإعدادات', icon: 'settings' }
]

const when = (ts) => {
  const d = new Date(ts)
  return d.toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
const clock = (ts) => new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })

export default function Admin({ page = '', go, w, toast }) {
  const [range, setRange] = useState(30)
  const [q, setQ] = useState('')
  const [openRoom, setOpenRoom] = useState(null)
  const [settings, setSettings] = useState({ rooms: true, chat: true, reports: false, join: true })
  const world = w.world
  const rooms = world ? world.rooms : []
  const users = world ? [...world.users].sort((a, b) => b.joinedAt - a.joinedAt) : []
  const reports = world ? world.reports.filter((r) => r.status !== 'done') : []
  const liveRooms = rooms.filter((r) => r.live !== false && w.roomsIn(r.id).length > 0)

  const filtered = useMemo(() => {
    const needle = q.trim()
    return users.filter((u) => !needle || u.name.includes(needle) || (u.role || '').includes(needle))
  }, [q, users])

  const title = NAV.find((n) => n.key === page)?.label || 'الرئيسية'
  const series = seriesFrom(world?.daily, range)

  const kick = (roomId, uid, name) => { w.actions.kick(roomId, uid); toast('تم طرد ' + name) }
  const mute = (roomId, uid, name) => { w.actions.setMutedByAdmin(roomId, uid, true); toast('تم كتم ' + name) }

  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="sidebar__brand"><Logo /></div>
        {NAV.map((n) => (
          <button key={n.key} className={'nav-item' + (page === n.key ? ' nav-item--on' : '')} onClick={() => go('#/admin' + (n.key ? '/' + n.key : ''))}>
            <Icon name={n.icon} size={18} />
            <span>{n.label}</span>
            {n.key === 'content' && reports.length > 0 && <span className="nav-item__badge">{reports.length}</span>}
          </button>
        ))}
        <div style={{ marginTop: 'auto', paddingTop: 16 }}>
          <button className="nav-item" onClick={() => go('#/home')}>
            <Icon name="logout" size={18} />
            <span>تطبيق الموبايل</span>
          </button>
        </div>
      </aside>

      <div className="admin__main">
        <div className="admin__top">
          <button className="bell" onClick={() => go('#/home')} aria-label="التطبيق"><Icon name="bell" size={18} /></button>
          <Avatar name={w.me.name || 'أ'} seed={0} size={38} />
          <div className="admin__search">
            <Icon name="search" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن مستخدم..." />
          </div>
        </div>

        <div className="admin__body">
          <div className="row-between">
            <div>
              <h1 className="admin__title">{title}</h1>
              <span className="admin__sub">
                بيانات حقيقية من السيرفر · <span className={'dotlink dotlink--' + (w.link === 'online' ? 'on' : 'off')}>{w.link === 'online' ? 'متصل' : 'بيتصل'}</span>
              </span>
            </div>
          </div>

          {page === '' && (
            <>
              <div className="admin__stats">
                {[
                  { label: 'المستخدمون', value: users.length, icon: 'users', tone: 'blue' },
                  { label: 'الغرف النشطة', value: liveRooms.length, icon: 'mic', tone: 'purple' },
                  { label: 'الرسائل', value: world ? world.stats.messages : 0, icon: 'message', tone: 'teal' },
                  { label: 'الهدايا', value: world ? world.stats.gifts : 0, icon: 'gift', tone: 'violet' }
                ].map((s) => (
                  <div className="stat" key={s.label}>
                    <div className={'stat__icon stat__icon--' + s.tone}><Icon name={s.icon} size={20} /></div>
                    <div className="stat__body">
                      <span className="stat__label">{s.label}</span>
                      <span className="stat__value">{s.value.toLocaleString('en-US')}</span>
                      <span className="stat__delta">مباشر</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="card chart-card">
                <div className="chart-card__head">
                  <h3 className="section__title">إحصائيات التطبيق</h3>
                  <button className="pill-select" onClick={() => setRange(range === 30 ? 7 : range === 7 ? 90 : 30)}>
                    <Icon name="chevronDown" size={13} stroke={2.4} />
                    آخر {range} يوم
                  </button>
                </div>
                <Chart data={series} height={300} w={1000} axis uid={'adm' + range} />
                <div className="legend">
                  <span className="legend__item"><i className="legend__dot" style={{ background: '#1f4fbf' }} />رسائل</span>
                  <span className="legend__item"><i className="legend__dot" style={{ background: '#16b8ab' }} />دخول</span>
                </div>
              </div>

              <div className="table-card">
                <div className="table-card__head">
                  <h3 className="section__title">غرف فيها ناس دلوقتي</h3>
                  <button className="link" onClick={() => go('#/admin/rooms')}>كل الغرف</button>
                </div>
                {liveRooms.length === 0 ? <div className="empty">مفيش غرفة فيها حد دلوقتي.</div> : (
                  <div className="table-scroll">
                    <table className="data">
                      <thead><tr><th>الغرفة</th><th>المتواجدون</th><th>الرسائل</th><th /></tr></thead>
                      <tbody>
                        {liveRooms.map((r) => {
                          const ppl = w.roomsIn(r.id)
                          return (
                            <tr key={r.id}>
                              <td><div className="td-user"><span className="chip chip--green">مباشر</span>{r.title}</div></td>
                              <td>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  {ppl.map((p) => (
                                    <span key={p.uid} className="ppl">
                                      <Avatar name={p.name} seed={3} size={22} />
                                      {p.name}
                                      <button className="mini" title="كتم" onClick={() => mute(r.id, p.uid, p.name)}><Icon name="micOff" size={12} /></button>
                                      <button className="mini mini--red" title="طرد" onClick={() => kick(r.id, p.uid, p.name)}><Icon name="close" size={12} /></button>
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td>{(r.recent || []).filter((m) => m.kind !== 'gift').length}</td>
                              <td><button className="btn btn--light" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => { w.actions.endRoom(r.id); toast('الغرفة اتقفلت') }}>قفل</button></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="table-card">
                <div className="table-card__head"><h3 className="section__title">أحدث النشاط</h3></div>
                <div style={{ padding: '4px 0 10px' }}>
                  {(world?.events || []).slice(0, 8).map((e, i) => (
                    <div className="event-row" key={i}>
                      <span className="event-row__dot" />
                      <span className="event-row__text">{e.text}</span>
                      <span className="event-row__time">{clock(e.ts)}</span>
                    </div>
                  ))}
                  {(!world || world.events.length === 0) && <div className="empty">مفيش نشاط لسه.</div>}
                </div>
              </div>
            </>
          )}

          {page === 'users' && (
            <>
              <div className="row-between"><span className="small muted">{filtered.length} من {users.length}</span></div>
              <div className="table-card">
                <div className="table-scroll">
                  <table className="data">
                    <thead><tr><th>الاسم</th><th>النوع</th><th>الحالة</th><th>آخر ظهور</th><th>الانضمام</th></tr></thead>
                    <tbody>
                      {filtered.map((u, i) => (
                        <tr key={u.uid}>
                          <td><div className="td-user"><Avatar name={u.name} seed={i + 1} size={28} />{u.name}</div></td>
                          <td className="muted">{u.role || 'مستخدم'}</td>
                          <td><StatusChip status={Date.now() - (u.lastSeen || 0) < 120000 ? 'active' : 'inactive'} /></td>
                          <td className="muted">{u.lastSeen ? clock(u.lastSeen) : '—'}</td>
                          <td className="muted">{when(u.joinedAt)}</td>
                        </tr>
                      ))}
                      {filtered.length === 0 && <tr><td colSpan="5"><div className="empty">مفيش مستخدم بالاسم ده.</div></td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {page === 'rooms' && (
            <div className="table-card">
              <div className="table-scroll">
                <table className="data">
                  <thead><tr><th>الغرفة</th><th>التصنيف</th><th>المتواجدون</th><th>الرسائل</th><th>الحالة</th><th /></tr></thead>
                  <tbody>
                    {rooms.map((r) => {
                      const n = w.roomsIn(r.id).length
                      return (
                        <tr key={r.id}>
                          <td><div className="td-user">{r.title}</div></td>
                          <td className="muted">{r.category}</td>
                          <td>{n}</td>
                          <td>{(r.recent || []).length}</td>
                          <td>{r.live === false ? <span className="chip chip--gray">مقفولة</span> : n > 0 ? <span className="chip chip--green">مباشر</span> : <span className="chip chip--blue">مفتوحة</span>}</td>
                          <td>
                            {r.live === false
                              ? <button className="btn btn--light" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => w.actions.reopenRoom(r.id)}>فتح</button>
                              : <button className="btn btn--light" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => { w.actions.endRoom(r.id); toast('الغرفة اتقفلت') }}>قفل</button>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {page === 'content' && (
            <div className="list-card">
              {reports.map((m) => (
                <div className="list-row" key={m.id} style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div className="list-row__title">{m.roomTitle || 'غرفة'}</div>
                    <div className="list-row__sub">{m.text} · من {m.by}</div>
                  </div>
                  <span className={'chip ' + (m.level === 'عالي' ? 'chip--red' : 'chip--amber')}>{m.level}</span>
                  <button className="btn btn--light" style={{ padding: '6px 10px', fontSize: 11 }}
                    onClick={() => { w.actions.dismissReport(m.id); toast('تم إغلاق البلاغ') }}>تم</button>
                </div>
              ))}
              {reports.length === 0 && <div className="empty">مفيش بلاغات. لو حد بلّغ من داخل غرفة هيظهر هنا.</div>}
            </div>
          )}

          {page === 'reports' && (
            <>
              <div className="card chart-card">
                <div className="chart-card__head"><h3 className="section__title">النشاط اليومي</h3>
                  <button className="pill-select" onClick={() => setRange(range === 30 ? 7 : 30)}><Icon name="chevronDown" size={13} stroke={2.4} />آخر {range} يوم</button>
                </div>
                <Chart data={series} height={280} w={1000} axis uid={'rep' + range} />
              </div>
              <div className="table-card" style={{ padding: '10px 4px' }}>
                {[
                  ['رسائل', world ? world.stats.messages : 0, '#2f6bff'],
                  ['دخول للغرف', world ? world.stats.joins : 0, '#16b8ab'],
                  ['هدايا', world ? world.stats.gifts : 0, '#7c5cf0'],
                  ['غرف اتفتحت', world ? world.stats.roomsCreated || 0 : 0, '#e0a92a'],
                  ['بلاغات', reports.length, '#ef3b4e']
                ].map(([l, v, c], i, arr) => {
                  const max = Math.max(...arr.map((x) => x[1]), 1)
                  return (
                    <div className="bar-row" key={l}>
                      <span style={{ width: 110 }}>{l}</span>
                      <div className="bar"><i style={{ width: Math.max(2, (v / max) * 100) + '%', background: c }} /></div>
                      <span className="muted" style={{ width: 40, textAlign: 'left' }}>{v}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {page === 'settings' && (
            <>
              <div className="list-card">
                {[
                  ['rooms', 'السماح بإنشاء غرف جديدة', 'إعداد محلي على الجهاز ده — مش مربوط بالسيرفر'],
                  ['chat', 'الشات داخل الغرف', 'إعداد محلي على الجهاز ده'],
                  ['reports', 'تقارير أسبوعية بالإيميل', 'مش متاح — محتاج خدمة إيميل'],
                  ['join', 'انضمام المستخدمين الجدد', 'إعداد محلي على الجهاز ده']
                ].map(([k, t, s]) => (
                  <div className="settings-row" key={k}>
                    <div>
                      <div className="list-row__title">{t}</div>
                      <div className="list-row__sub">{s}</div>
                    </div>
                    <button className={'switch' + (settings[k] ? ' switch--on' : '')} aria-label={t}
                      onClick={() => setSettings((v) => ({ ...v, [k]: !v[k] }))} />
                  </div>
                ))}
              </div>
              <div className="card" style={{ padding: 16 }}>
                <div className="list-row__title">السيرفر</div>
                <div className="list-row__sub">HiveMQ عام (بدون حساب) · حالة الاتصال: {w.link}</div>
                <div className="list-row__sub">الغرف: {rooms.length} · المستخدمون: {users.length} · الرسائل: {world?.stats.messages || 0}</div>
              </div>
            </>
          )}
        </div>
      </div>

      <nav className="mobile-nav">
        {NAV.slice(0, 5).map((n) => (
          <button key={n.key} className={'tab' + (page === n.key ? ' tab--active' : '')} onClick={() => go('#/admin' + (n.key ? '/' + n.key : ''))}>
            <Icon name={n.icon} size={20} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
