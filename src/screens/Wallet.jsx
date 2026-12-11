import React, { useState } from 'react'
import { Icon } from '../components.jsx'
import { COIN_EGP, PACKS } from '../lib/world.js'

const egp = (n) => (Math.round(n * 10) / 10).toLocaleString('ar-EG')

const kindLabel = {
  welcome: 'رصيد ترحيبي',
  topup: 'شحن',
  gift: 'هدية',
  earn: 'أرباح'
}

export default function Wallet({ w, go, toast }) {
  const [open, setOpen] = useState(false)
  const coins = w.wallet(w.me.uid).coins || 0
  const earned = w.wallet(w.me.uid).earned || 0
  const spent = w.wallet(w.me.uid).spent || 0
  const ledger = w.ledgerOf(w.me.uid)
  const rev = (w.world && w.world.revenue) || {}

  const buy = (pack) => {
    w.actions.topup(pack)
    setOpen(false)
    toast('اتشحن ' + pack.coins + ' عملة (تجريبي — مدفعش فلوس)')
  }

  return (
    <div className="screen fade-in">
      <div className="topline">
        <button className="kebab" aria-label="رجوع" onClick={() => go('#/more')}><Icon name="chevronRight" size={20} /></button>
        <h2 className="topline__title">المحفظة</h2>
        <span style={{ width: 36 }} />
      </div>
      <div className="scroll">
        <div style={{ padding: '6px 16px 20px' }}>
          <div className="walletcard">
            <div className="walletcard__label">رصيدك</div>
            <div className="walletcard__coins">🪙 {coins.toLocaleString('ar-EG')}</div>
            <div className="walletcard__egp">≈ {egp(coins * COIN_EGP)} ج.م</div>
            <button className="btn btn--primary btn--block" style={{ marginTop: 14 }} onClick={() => setOpen(true)}>اشحن عملات</button>
            <div className="walletcard__note">
              الشحن دلوقتي <b>تجريبي</b>: الرصيد بيتزود على السيرفر وبيتخصم منه فعلاً لما تبعت هدية،
              لكن مفيش فلوس حقيقية بتتحصل ومفيش بوابة دفع مصرية متوصلة.
            </div>
          </div>

          <div className="wstats">
            <div className="wstat"><span>أرباحك من الهدايا</span><b>{earned}</b></div>
            <div className="wstat"><span>اتصرف</span><b>{spent}</b></div>
          </div>

          <div className="card" style={{ marginTop: 14, padding: 14 }}>
            <div className="list-row__title" style={{ marginBottom: 8 }}>اقتصاد التطبيق (على السيرفر)</div>
            <div className="kv"><span>عملات اتصرفت في هدايا</span><b>{rev.coinsSpent || 0}</b></div>
            <div className="kv"><span>منها للمضيفين (٦٠٪)</span><b>{rev.hostCoins || 0}</b></div>
            <div className="kv"><span>نصيب المنصة (٤٠٪)</span><b>{rev.platformCoins || 0}</b></div>
            <div className="kv"><span>شحن تجريبي</span><b>{rev.topups || 0} عملية · {rev.topupEGP || 0} ج.م</b></div>
          </div>

          <div className="list-card" style={{ marginTop: 14 }}>
            <div className="list-row"><span className="list-row__title">آخر الحركات</span><span className="small muted">{ledger.length}</span></div>
            {ledger.length === 0 && <div className="list-row"><span className="list-row__sub">مفيش حركات لسه</span></div>}
            {ledger.map((l) => (
              <div className="list-row" key={l.id}>
                <span style={{ flex: 1 }}>
                  <span className="list-row__title">{kindLabel[l.kind] || l.kind}</span>
                  <span className="list-row__sub" style={{ display: 'block' }}>{l.note}</span>
                </span>
                <b style={{ color: l.coins < 0 ? '#e0455f' : '#12a37a' }}>{l.coins > 0 ? '+' : ''}{l.coins}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__grip" />
            <div className="sheet__title">باقات الشحن</div>
            <div className="small muted" style={{ marginBottom: 10 }}>تجريبي — مفيش بوابة دفع متوصلة، مفيش فلوس بتتحصل.</div>
            {PACKS.map((p) => (
              <button className="pack" key={p.id} onClick={() => buy(p)}>
                <span className="pack__coins">🪙 {p.coins}</span>
                <span className="pack__egp">{p.egp} ج.م</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
