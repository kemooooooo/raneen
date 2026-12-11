import React, { useEffect, useRef, useState } from 'react'
import { Avatar, GiftIcon, GIFTS, Icon } from '../components.jsx'
import { GIFT_PRICE } from '../lib/world.js'

const timeOf = (ts) => {
  const d = new Date(ts)
  return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0')
}

const statusText = (voice, count) => {
  if (voice.status === 'error') return 'الصوت مش متاح'
  if (voice.status === 'mic') return 'بيفتح الميكروفون...'
  if (voice.status === 'signalling') return 'بيوصل الصوت...'
  if (voice.status === 'ready') return count > 0 ? 'الصوت متصل · ' + count : 'الصوت جاهز'
  return 'الصوت'
}

export default function Room({ room, people, me, voice, actions, onLeave, onShare, toast, coins }) {
  const [draft, setDraft] = useState('')
  const [giftsOpen, setGiftsOpen] = useState(false)
  const [showGift, setShowGift] = useState(null)
  const chatRef = useRef(null)
  const seenGift = useRef(null)

  const items = room.recent || []
  const others = people.filter((p) => p.uid !== me.uid)
  const connected = (voice.calls || []).filter((c) => c.connectionState === 'connected').length

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [items.length])

  // مين أرسل هدية دلوقتي → الأنيميشن للكل
  useEffect(() => {
    const last = items[items.length - 1]
    if (last && last.kind === 'gift' && last.id !== seenGift.current) {
      seenGift.current = last.id
      setShowGift(last)
      const t = setTimeout(() => setShowGift(null), 3200)
      return () => clearTimeout(t)
    }
  }, [items])

  const send = (e) => {
    e.preventDefault()
    const t = draft.trim()
    if (!t) return
    actions.sendMessage(room.id, t)
    setDraft('')
  }

  const give = (gift) => {
    const price = GIFT_PRICE[gift.id] || 1
    if ((coins || 0) < price) { toast('محتاج ' + price + ' عملة — اشحن من المحفظة'); setGiftsOpen(false); return }
    const res = actions.sendGift(room.id, gift)
    setGiftsOpen(false)
    if (res && res.ok === false) { toast(res.reason || 'مش قادر أبعت الهدية'); return }
    toast('أرسلت ' + gift.name + ' · -' + price + ' عملة')
  }
  const game = room.game

  return (
    <div className="screen room fade-in">
      <div className="room__head">
        <span className="room__count"><Icon name="users" size={14} stroke={2.2} />{people.length}</span>
        <span className="coinchip" title="رصيدك">🪙 {coins || 0}</span>
        <h2 className="room__title">{room.title}</h2>
        <div className="row-between" style={{ gap: 6 }}>
          <button className="room__kebab" onClick={onShare} aria-label="مشاركة"><Icon name="plus" size={16} stroke={2.4} /></button>
          <button className="room__chev" onClick={onLeave} aria-label="خروج">
            <Icon name="chevronDown" size={18} stroke={2.4} />
          </button>
        </div>
      </div>

      <div className="topic">
        <span className="wave" aria-hidden="true">
          {[9, 14, 6, 16, 10, 13, 7, 15, 9, 12].map((h, i) => (
            <span key={i} style={{ height: h, animationDelay: (i * 0.08).toFixed(2) + 's' }} />
          ))}
        </span>
        {room.subtitle}
      </div>

      <div className={'voicebar voicebar--' + (voice.status === 'ready' ? 'on' : voice.status === 'error' ? 'off' : 'wait')}>
        <span className="voicebar__dot" />
        <Icon name="mic" size={12} stroke={2.2} />
        {statusText(voice, connected)}
        {voice.micReal === false && <span className="voicebar__note">بدون ميكروفون</span>}
      </div>

      <div className="grid-people">
        {people.slice(0, 8).map((p, i) => {
          const v = voice.peers[p.uid] || {}
          const speaking = p.uid === me.uid ? (voice.peers.me || {}).speaking : v.speaking
          const muted = p.uid === me.uid ? voice.muted : (p.muted || v.muted)
          const host = p.uid === room.createdBy || i === 0
          return (
            <div className="person" key={p.uid}>
              <div className={'person__ring ' + (speaking ? 'person__ring--speaking' : muted ? 'person__ring--muted' : 'person__ring--idle')}>
                {host && <span className="person__crown"><Crown size={19} /></span>}
                <Avatar name={p.name} seed={i + 2} size={64} />
                <span className={'person__mic ' + (muted ? 'person__mic--off' : 'person__mic--on')}>
                  <Icon name={muted ? 'micOff' : 'mic'} size={11} stroke={2.4} />
                </span>
              </div>
              <span className="person__name">{p.uid === me.uid ? 'أنت' : p.name}</span>
              {v.state === 'connected' && <span className="person__you">صوت</span>}
            </div>
          )
        })}
        {people.length === 1 && (
          <div className="person person--empty">
            <button className="person__ring person__ring--idle person__invite" onClick={onShare}>
              <Icon name="plus" size={22} stroke={2.2} />
            </button>
            <span className="person__name">ادعُ صاحبك</span>
          </div>
        )}
      </div>

      <div className="gamecard">
        {!game || game.over ? (
          <button className="gamecard__start" onClick={() => actions.startGame(room.id)}>
            🎲 ابدأ لعبة النرد — الكل هيشوف نفس الرمية
          </button>
        ) : (
          <>
            <div className="gamecard__head">
              <b>🎲 نرد · جولة {game.round}</b>
              <span className="small muted">{game.rolls.length} رمية</span>
            </div>
            <div className="gamecard__last">
              {game.rolls.length === 0
                ? 'محدش رمى لسه'
                : game.rolls.slice(-1).map((r) => (
                    <span key={r.ts}>{r.name} رمى <b className="dice">{r.a}</b> و <b className="dice">{r.b}</b> = {r.a + r.b}</span>
                  ))}
            </div>
            <div className="gamecard__scores">
              {Object.entries(game.scores || {}).map(([uid, sc]) => (
                <span className={'scorechip' + (uid === me.uid ? ' scorechip--me' : '')} key={uid}>
                  {(people.find((p) => p.uid === uid) || {}).name || (uid === me.uid ? 'أنت' : 'لاعب')}: {sc}
                </span>
              ))}
            </div>
            <button className="btn btn--primary btn--block" style={{ marginTop: 8 }} onClick={() => actions.rollDice(room.id)}>ارمِ النرد</button>
          </>
        )}
      </div>

      <div className="chat" ref={chatRef}>
        {items.length === 0 && (
          <div className="empty" style={{ color: '#7f97b5' }}>
            الغرفة فاضية دلوقتي.<br />ابعت اللينك لصاحبك وادخلوا سوا.
          </div>
        )}
        {items.map((m) => (
          m.kind === 'gift' ? (
            <div className="giftline" key={m.id}>
              <GiftIcon id={m.gift} size={16} />
              <b>{m.name}</b> أرسل {m.giftName}
              <span className="giftline__time">{timeOf(m.ts)}</span>
            </div>
          ) : (
            <div className={'msg' + (m.uid === me.uid ? ' msg--mine' : '')} key={m.id}>
              <Avatar name={m.name} seed={m.name.length + 3} size={28} />
              <div>
                <div className="msg__who">
                  <b>{m.uid === me.uid ? 'أنت' : m.name}</b>
                  <span>{timeOf(m.ts)}</span>
                </div>
                <div className="msg__bubble">{m.text}</div>
              </div>
              {m.uid !== me.uid && (
                <div className="msg__side">
                  <button className="msg__react" aria-label="بلّغ" onClick={() => { actions.reportMessage(room.id, m, 'بلاغ'); toast('تم إرسال البلاغ للمشرف') }}>
                    <Icon name="filter" size={12} stroke={2.2} />
                  </button>
                </div>
              )}
            </div>
          )
        ))}
      </div>

      <div className="room__controls">
        <button className="ctrl" aria-label="هدية" onClick={() => setGiftsOpen(true)}><GiftIcon id="crown" size={20} /></button>
        <button className="ctrl" aria-label="السماعة"><Icon name="speaker" size={19} /></button>
        <button className={'ctrl ctrl--main' + (voice.muted ? ' ctrl--muted' : '')} onClick={voice.toggleMute} aria-label="تحدث">
          <Icon name={voice.muted ? 'micOff' : 'mic'} size={26} stroke={2} />
        </button>
        <button className={'ctrl ' + (voice.muted ? 'ctrl--muted' : 'ctrl--on')} onClick={voice.toggleMute} aria-label="الميكروفون">
          <Icon name={voice.muted ? 'micOff' : 'mic'} size={19} />
        </button>
        <button className="ctrl" aria-label="الشات"><Icon name="message" size={19} /></button>
      </div>

      <form className="composer" onSubmit={send} style={{ marginBottom: 14 }}>
        <button type="button" aria-label="هدية" onClick={() => setGiftsOpen(true)} style={{ color: '#8aa6c6' }}><Icon name="gift" size={18} /></button>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="اكتب رسالة..." />
        <button type="submit" className="composer__send" disabled={!draft.trim()} aria-label="إرسال">
          <Icon name="send" size={15} stroke={2} />
        </button>
      </form>

      {giftsOpen && (
        <div className="sheet-backdrop" onClick={() => setGiftsOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__grip" />
            <div className="sheet__title">ابعت هدية</div>
            <div className="giftgrid">
              {GIFTS.map((g) => {
                const price = GIFT_PRICE[g.id] || 1
                return (
                  <button className={'giftpick' + ((coins || 0) < price ? ' giftpick--off' : '')} key={g.id} onClick={() => give(g)}>
                    <span className="giftpick__icon"><GiftIcon id={g.id} size={30} /></span>
                    <span>{g.name}</span>
                    <span className="giftpick__price">🪙 {price}</span>
                  </button>
                )
              })}
            </div>
            <div className="small muted" style={{ textAlign: 'center', marginTop: 8 }}>رصيدك: {coins || 0} عملة · العملات دلوقتي تجريبية</div>
          </div>
        </div>
      )}

      {showGift && (
        <div className="giftfx" key={showGift.id} onClick={() => setShowGift(null)}>
          <div className="giftfx__glow" />
          <div className="giftfx__icon"><GiftIcon id={showGift.gift} size={96} /></div>
          <div className="giftfx__who">{showGift.uid === me.uid ? 'أنت' : showGift.name} أرسل {showGift.giftName}</div>
          <div className="giftfx__sparks">
            {Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ '--a': (i * 30) + 'deg', '--d': (0.5 + (i % 5) * 0.12) + 's' }} />)}
          </div>
        </div>
      )}
    </div>
  )
}

function Crown({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#f6c33b" stroke="#e0a92a" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8l4.2 3.2L12 4l4.8 7.2L21 8l-1.6 10.2H4.6z" />
    </svg>
  )
}
