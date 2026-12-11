import React, { useState } from 'react'
import { Avatar, Icon } from '../components.jsx'

const MOODS = ['🙂', '🎙️', '🎵', '🌙', '🔥']
const ago = (ts) => {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'دلوقتي'
  if (m < 60) return 'من ' + m + ' دقيقة'
  const h = Math.round(m / 60)
  return h < 24 ? 'من ' + h + ' ساعة' : 'من ' + Math.round(h / 24) + ' يوم'
}

export default function Moments({ w, toast }) {
  const [text, setText] = useState('')
  const [mood, setMood] = useState('🙂')
  const list = (w.world && w.world.moments) || []

  const post = (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    w.actions.addMoment(t, mood)
    setText('')
    toast('نزلت لحظتك')
  }

  return (
    <div className="screen fade-in">
      <div className="topline">
        <span style={{ width: 36 }} />
        <h2 className="topline__title">لحظات</h2>
        <button className="kebab" aria-label="خيارات"><Icon name="dots" size={20} stroke={2.6} /></button>
      </div>
      <div className="scroll">
        <div style={{ padding: '6px 16px 20px' }}>
          <form className="momentform" onSubmit={post}>
            <div className="momentform__moods">
              {MOODS.map((m) => (
                <button type="button" key={m} className={'mood' + (mood === m ? ' mood--on' : '')} onClick={() => setMood(m)}>{m}</button>
              ))}
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب لحظة قصيرة لأصحابك..." maxLength={180} rows={3} />
            <button className="btn btn--primary btn--block" type="submit" disabled={!text.trim()}>انشر</button>
          </form>

          {list.length === 0 && <div className="empty" style={{ marginTop: 18 }}>مفيش لحظات لسه. اكتب أول واحدة.</div>}

          {list.map((m, i) => {
            const liked = (m.likes || []).includes(w.me.uid)
            return (
              <div className="moment" key={m.id}>
                <div className="moment__head">
                  <Avatar name={m.name} seed={i + 1} size={38} />
                  <div style={{ flex: 1 }}>
                    <div className="list-row__title">{m.uid === w.me.uid ? 'أنت' : m.name}</div>
                    <div className="list-row__sub">{ago(m.ts)}</div>
                  </div>
                  <span className="moment__mood">{m.mood}</span>
                </div>
                <div className="moment__text">{m.text}</div>
                <div className="moment__foot">
                  <button className={'likebtn' + (liked ? ' likebtn--on' : '')} onClick={() => w.actions.likeMoment(m.id)}>
                    <Icon name="heart" size={15} fill={liked ? 'currentColor' : 'none'} />{(m.likes || []).length}
                  </button>
                  <span className="small muted">{(m.comments || []).length} تعليق</span>
                </div>
                {(m.comments || []).map((c) => (
                  <div className="moment__comment" key={c.ts}><b>{c.uid === w.me.uid ? 'أنت' : c.name}</b> {c.text}</div>
                ))}
                <form className="moment__cform" onSubmit={(e) => { e.preventDefault(); const el = e.target.elements.c; if (el.value.trim()) { w.actions.commentMoment(m.id, el.value.trim()); el.value = '' } }}>
                  <input name="c" placeholder="علّق..." maxLength={90} />
                </form>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
