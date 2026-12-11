import React from 'react'
import { Avatar, Icon } from '../components.jsx'

export function Agencies({ go, w }) {
  const rooms = w.world ? w.world.rooms : []
  return (
    <div className="screen fade-in">
      <div className="topline">
        <span style={{ width: 36 }} />
        <h2 className="topline__title">الوكلات</h2>
        <button className="kebab" aria-label="خيارات"><Icon name="dots" size={20} stroke={2.6} /></button>
      </div>
      <div className="scroll">
        <div style={{ padding: '8px 16px 18px' }}>
          <div className="card" style={{ padding: 18, textAlign: 'center' }}>
            <div style={{ width: 54, height: 54, borderRadius: 16, background: '#eef4ff', color: '#2f6bff', display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}>
              <Icon name="headphones" size={26} />
            </div>
            <div className="list-row__title">الوكلات لسه مش شغالة</div>
            <div className="list-row__sub" style={{ marginTop: 4 }}>
              الوكالة معناها حساب بيملك أكتر من غرفة. ده محتاج تسجيل دخول ودفع اشتراك، ومفيش حاجة منه شغالة دلوقتي.
            </div>
          </div>
          <div className="list-card" style={{ marginTop: 14 }}>
            <div className="list-row">
              <span className="list-row__title">الغرف الموجودة</span>
              <span className="list-row__chev small muted">{rooms.length}</span>
            </div>
            <div className="list-row">
              <span className="list-row__title">غرف فيها ناس</span>
              <span className="list-row__chev small muted">{rooms.filter((r) => w.roomsIn(r.id).length > 0).length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function More({ go, w }) {
  const coins = w.wallet(w.me.uid).coins || 0
  const rows = [
    { icon: 'gift', title: 'المحفظة', sub: coins + ' عملة · شحن تجريبي', to: '#/wallet' },
    { icon: 'heart', title: 'لحظات', sub: (w.world ? w.world.moments.length : 0) + ' لحظة', to: '#/moments' },
    { icon: 'chart', title: 'لوحة التحكم', sub: 'أرقام حقيقية من السيرفر', to: '#/admin' },
    { icon: 'users', title: 'المستخدمون', sub: (w.world ? w.world.users.length : 0) + ' مسجل', to: '#/admin/users' },
    { icon: 'content', title: 'البلاغات', sub: (w.world ? w.world.reports.filter((r) => r.status !== 'done').length : 0) + ' بلاغ مفتوح', to: '#/admin/content' },
    { icon: 'reports', title: 'خطة الكسب', sub: 'عملات وهدايا وVIP · تحصيل في مصر', to: '#/plan' },
    { icon: 'settings', title: 'الإعدادات', sub: 'الحساب والإشعارات', to: '#/admin/settings' }
  ]
  return (
    <div className="screen fade-in">
      <div className="topline">
        <span style={{ width: 36 }} />
        <h2 className="topline__title">المزيد</h2>
        <button className="kebab" aria-label="خيارات"><Icon name="dots" size={20} stroke={2.6} /></button>
      </div>
      <div className="scroll">
        <div style={{ padding: '6px 16px 18px' }}>
          <div className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name={w.me.name || 'أ'} seed={0} size={50} />
            <div style={{ flex: 1 }}>
              <div className="list-row__title" style={{ fontSize: 15 }}>{w.me.name || 'ضيف'}</div>
              <div className="list-row__sub">مدير التطبيق · {w.me.uid}</div>
            </div>
            <span className="chip chip--blue">مدير</span>
          </div>

          <div className="list-card" style={{ marginTop: 14 }}>
            {rows.map((r) => (
              <button className="list-row" key={r.title} onClick={() => go(r.to)}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: '#eef4ff', color: '#2f6bff', display: 'grid', placeItems: 'center' }}>
                  <Icon name={r.icon} size={17} />
                </span>
                <span style={{ flex: 1 }}>
                  <span className="list-row__title">{r.title}</span>
                  <span className="list-row__sub" style={{ display: 'block' }}>{r.sub}</span>
                </span>
                <Icon name="chevronLeft" size={17} className="list-row__chev" />
              </button>
            ))}
          </div>

          <div className="list-card" style={{ marginTop: 14 }}>
            <div className="list-row"><span className="list-row__title">النسخة</span><span className="list-row__chev small muted">2.0.0</span></div>
            <div className="list-row"><span className="list-row__title">حالة السيرفر</span><span className="list-row__chev small muted">{w.link}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
