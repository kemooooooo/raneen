import React, { useMemo, useState } from 'react'
import { Avatar, Icon, RoomCover } from '../components.jsx'
import { CATEGORIES } from '../data.js'

export default function Discover({ rooms = [], w, openRoom, go, title = 'اكتشف الغرف' }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('الكل')

  const list = useMemo(() => {
    const needle = q.trim()
    return rooms.filter((r) => {
      const inCat = cat === 'الكل' || r.category === cat
      const inText = !needle || r.title.includes(needle) || (r.subtitle || '').includes(needle)
      return inCat && inText
    })
  }, [q, cat, rooms])

  return (
    <div className="screen fade-in">
      <div className="topline">
        <button className="icon-btn icon-btn--ghost" onClick={() => go('#/home')} aria-label="رجوع">
          <Icon name="chevronDown" size={20} stroke={2.2} />
        </button>
        <h2 className="topline__title">{title}</h2>
        <button className="kebab" aria-label="خيارات"><Icon name="dots" size={20} stroke={2.6} /></button>
      </div>

      <div className="searchbar">
        <Icon name="search" size={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن غرفة أو موضوع" />
        {q && <button onClick={() => setQ('')} aria-label="مسح"><Icon name="close" size={15} /></button>}
      </div>

      <div className="filters">
        {CATEGORIES.map((c) => (
          <button key={c} className={'filter' + (cat === c ? ' filter--on' : '')} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="scroll">
        <div className="rooms">
          {list.map((r) => {
            const people = w.roomsIn(r.id)
            return (
              <button className="room-card" key={r.id} onClick={() => openRoom(r.id)}>
                <div className="room-card__cover">
                  <RoomCover index={r.cover} size={86} />
                  <span className="room-card__play"><Icon name="play" size={13} fill="currentColor" stroke={0} /></span>
                </div>
                <div className="room-card__body">
                  <div className="room-card__top">
                    <span className="room-card__title">{r.title}</span>
                    {people.length > 0 && <span className="chip--live">مباشر</span>}
                  </div>
                  <span className="room-card__sub">{r.subtitle}</span>
                  <div className="room-card__foot">
                    <span className="room-card__count">
                      <Icon name="headphones" size={13} stroke={2} />
                      {people.length}
                    </span>
                    <div className="stack">
                      {people.slice(0, 4).map((p, i) => (
                        <Avatar key={p.uid} name={p.name} seed={i + 2} size={22} />
                      ))}
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
          {list.length === 0 && <div className="empty">مفيش غرفة بالاسم ده. جرّب كلمة تانية.</div>}
        </div>
      </div>
    </div>
  )
}
