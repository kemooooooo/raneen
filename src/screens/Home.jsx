import React, { useState } from 'react'
import { Avatar, Chart, Icon, Logo, StatusChip } from '../components.jsx'
import { ME } from '../data.js'

const WD = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

export function seriesFrom(daily, days) {
  const labels = [], a = [], b = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000)
    const k = d.toISOString().slice(0, 10)
    const rec = (daily && daily[k]) || { msgs: 0, joins: 0 }
    labels.push(days > 7 ? String(d.getDate()) : WD[d.getDay()])
    a.push(rec.msgs || 0)
    b.push(rec.joins || 0)
  }
  return { labels, a, b }
}

export function StatCards({ items }) {
  return (
    <div className="stats-grid">
      {items.map((s) => (
        <div className="stat" key={s.label}>
          <div className={'stat__icon stat__icon--' + s.tone}><Icon name={s.icon} size={20} /></div>
          <div className="stat__body">
            <span className="stat__label">{s.label}</span>
            <span className="stat__value">{typeof s.value === 'number' ? s.value.toLocaleString('en-US') : s.value}</span>
            <span className={'stat__delta' + (s.sub ? ' stat__delta--muted' : '')}>{s.sub || 'مباشر'}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Home({ go, w, openRoom, toast }) {
  const [range, setRange] = useState(7)
  const [notifOpen, setNotifOpen] = useState(false)
  const world = w.world
  const rooms = world ? world.rooms : []
  const users = world ? [...world.users].sort((a, b) => b.joinedAt - a.joinedAt) : []
  const liveRooms = rooms.filter((r) => r.live !== false && w.roomsIn(r.id).length > 0)
  const openRooms = rooms.filter((r) => r.live !== false)

  const stats = [
    { label: 'المستخدمون', value: world ? world.users.length : 0, icon: 'users', tone: 'blue' },
    { label: 'الغرف النشطة', value: liveRooms.length, icon: 'mic', tone: 'purple' },
    { label: 'الغرف المفتوحة', value: openRooms.length, icon: 'headphones', tone: 'teal' },
    { label: 'الرسائل', value: world ? world.stats.messages : 0, icon: 'message', tone: 'violet' }
  ]

  return (
    <div className="screen fade-in">
      <div className="scroll">
        <div className="home-head">
          <div className="home-head__id">
            <Avatar name={w.me.name || ME.name} seed={0} size={44} ring />
            <div className="home-head__text">
              <span className="home-head__hi">مرحباً، {w.me.name || 'أحمد'}</span>
              <span className="home-head__sub">مدير التطبيق · <span className={'dotlink dotlink--' + (w.link === 'online' ? 'on' : 'off')}>{w.link === 'online' ? 'متصل' : w.link === 'reconnecting' ? 'بيعيد الاتصال' : 'بيتصل'}</span></span>
            </div>
          </div>
          <div className="home-head__actions">
            <button className="bell" onClick={() => setNotifOpen((v) => !v)} aria-label="الإشعارات">
              <Icon name="bell" size={18} />
              {world && world.events.length > 0 && <span className="bell__dot" />}
            </button>
            <Logo />
          </div>
        </div>

        {notifOpen && (
          <div className="section" style={{ marginTop: 4 }}>
            <div className="list-card">
              {(world?.events || []).slice(0, 6).map((e, i) => (
                <div className="list-row" key={i}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#eef4ff', color: '#2f6bff', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
                    <Icon name={e.kind === 'gift' ? 'gift' : e.kind === 'join' ? 'users' : e.kind === 'msg' ? 'message' : 'bell'} size={16} />
                  </div>
                  <div>
                    <div className="list-row__title">{e.text}</div>
                    <div className="list-row__sub">{new Date(e.ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
              ))}
              {(!world || world.events.length === 0) && <div className="empty">مفيش نشاط لسه.</div>}
            </div>
          </div>
        )}

        <StatCards items={stats} />

        <div className="section">
          <div className="card chart-card">
            <div className="chart-card__head">
              <h3 className="section__title">نمو النشاط</h3>
              <button className="pill-select" onClick={() => setRange(range === 7 ? 30 : range === 30 ? 90 : 7)}>
                <Icon name="chevronDown" size={13} stroke={2.4} />
                آخر {range} يوم
              </button>
            </div>
            <Chart data={seriesFrom(world?.daily, range)} height={150} w={340} uid={'home' + range} />
            <div className="legend">
              <span className="legend__item"><i className="legend__dot" style={{ background: '#1f4fbf' }} />رسائل</span>
              <span className="legend__item"><i className="legend__dot" style={{ background: '#16b8ab' }} />دخول للغرف</span>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="section__head">
            <h3 className="section__title">غرف شغالة دلوقتي</h3>
            <button className="link" onClick={() => go('#/discover')}>كل الغرف</button>
          </div>
          <div className="list-card">
            {liveRooms.slice(0, 4).map((r) => {
              const n = w.roomsIn(r.id).length
              return (
                <button className="user-row" key={r.id} onClick={() => openRoom(r.id)} style={{ width: '100%', textAlign: 'right' }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: '#e9f0ff', color: '#2f6bff', display: 'grid', placeItems: 'center' }}>
                    <Icon name="mic" size={18} />
                  </div>
                  <div className="user-row__main">
                    <span className="user-row__name">{r.title}</span>
                    <span className="user-row__meta">{r.category} · {n} متصل</span>
                  </div>
                  <span className="chip chip--green">مباشر</span>
                </button>
              )
            })}
            {liveRooms.length === 0 && <div className="empty">مفيش غرفة فيها حد دلوقتي. افتح واحدة وابعت اللينك.</div>}
          </div>
        </div>

        <div className="section">
          <div className="section__head">
            <h3 className="section__title">أحدث المستخدمين</h3>
            <button className="link" onClick={() => go('#/admin/users')}>عرض الكل</button>
          </div>
          <div className="list-card">
            {users.slice(0, 5).map((u, i) => (
              <div className="user-row" key={u.uid}>
                <Avatar name={u.name} seed={i + 1} size={38} />
                <div className="user-row__main">
                  <span className="user-row__name">{u.name}</span>
                  <span className="user-row__meta">{new Date(u.joinedAt).toLocaleDateString('ar-EG')}</span>
                </div>
                <StatusChip status={Date.now() - (u.lastSeen || 0) < 120000 ? 'active' : 'inactive'} />
              </div>
            ))}
            {users.length === 0 && <div className="empty">لسه محدش سجل غيرك.</div>}
          </div>
        </div>
        <div className="spacer-16" />
      </div>
    </div>
  )
}
