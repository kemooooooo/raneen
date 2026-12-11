import React from 'react'
import { GRADS } from './data.js'

const P = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11',
  mic: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v1a7 7 0 0 1-14 0v-1M12 19v3M8 22h8',
  micOff: 'M2 2l20 20M9 9v2a3 3 0 0 0 4.5 2.6M15 10.5V5a3 3 0 0 0-5.9-.7M19 10v1a7 7 0 0 1-10.7 6M5 10v1a7 7 0 0 0 3 5.7M12 19v3M8 22h8',
  headphones: 'M3 16v-4a9 9 0 0 1 18 0v4M3 16a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2zM21 16a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2z',
  dots: 'M12 6h.01M12 12h.01M12 18h.01',
  dotsV: 'M12 5h.01M12 12h.01M12 19h.01',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0',
  chevronDown: 'M6 9l6 6 6-6',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronRight: 'M9 18l6-6-6-6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  play: 'M6 4l14 8-14 8z',
  heart: 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
  message: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-3.8-.9L3 21l1.9-5a8.4 8.4 0 0 1-.9-3.8 8.4 8.4 0 0 1 8.4-8.4h.5A8.4 8.4 0 0 1 21 11v.5z',
  speaker: 'M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  addPerson: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
  chart: 'M18 20V10M12 20V4M6 20v-6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
  content: 'M4 3h16v18H4zM8 7h8M8 11h8M8 15h5',
  reports: 'M3 3v18h18M7 15l4-5 3 3 4-6',
  team: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v8M8 12h8',
  agency: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
  close: 'M18 6L6 18M6 6l12 12',
  check: 'M20 6L9 17l-5-5',
  arrowUp: 'M12 19V5M5 12l7-7 7 7',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  filter: 'M22 3H2l8 9.5V19l4 2v-8.5z',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18',
  plus: 'M12 5v14M5 12h14',
  playCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5l6 3.5-6 3.5z'
}

export function Icon({ name, size = 20, stroke = 1.9, fill = 'none', className = '' }) {
  const d = P[name] || P.dots
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export function Logo({ light = false, size = 'md' }) {
  const big = size === 'lg'
  return (
    <div className={'brand' + (light ? ' brand--light' : '') + (big ? ' brand--lg' : '')}>
      <svg className="logo-mark" width={big ? 40 : 32} height={big ? 40 : 32} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2f6bff" /><stop offset="1" stopColor="#123a9c" />
          </linearGradient>
          <linearGradient id="lg2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2ee6c9" /><stop offset="1" stopColor="#12a9a0" />
          </linearGradient>
        </defs>
        <path d="M10 40V8h11c6.6 0 11 4 11 10.2 0 5.6-3.6 9.2-9 9.8L36 40H25.6l-9-11.2h-2.4V40z" fill="url(#lg1)" />
        <path d="M28 8h6.6l-6.2 8H22z" fill="url(#lg2)" />
      </svg>
      <span className="brand__name">رنين</span>
      <span className="brand__latin">RANEEN</span>
    </div>
  )
}

export function Avatar({ name = '', seed = 0, size = 40, ring = false, style }) {
  const grad = GRADS[Math.abs(seed) % GRADS.length]
  const initials = name.trim().charAt(0) || '؟'
  return (
    <div className="avatar" style={{
      width: size, height: size, background: grad, fontSize: Math.max(10, size * 0.38),
      boxShadow: ring ? '0 0 0 2px #fff' : 'none', ...style
    }} title={name}>
      <span className="avatar__initials">{initials}</span>
    </div>
  )
}

export function StatusChip({ status }) {
  if (status === 'active') return <span className="chip chip--green">نشط</span>
  if (status === 'room') return <span className="chip chip--amber">في غرفة</span>
  if (status === 'inactive') return <span className="chip chip--gray">غير نشط</span>
  return null
}

function smooth(pts) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

export function Chart({ data, height = 150, area = true, showDots = true, axis = false, uid = 'a', w = 340 }) {
  const W = w, H = height
  const pad = { t: 12, r: 16, b: 20, l: axis ? 42 : 16 }
  const all = [...data.a, ...data.b]
  const max = Math.max(Math.max(...all) * 1.12, 1)
  const min = 0
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const x = (i) => pad.l + (data.labels.length === 1 ? iw / 2 : (i * iw) / (data.labels.length - 1))
  const y = (v) => pad.t + ih - ((v - min) / (max - min)) * ih
  const pa = data.a.map((v, i) => [x(i), y(v)])
  const pb = data.b.map((v, i) => [x(i), y(v)])
  const base = pad.t + ih
  const axisTicks = [0, 0.5, 1].map((f) => Math.round(max * f))

  return (
    <svg className="chart-wrap" viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img">
      <defs>
        <linearGradient id={`ga${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f6bff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#2f6bff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`gb${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16b8ab" stopOpacity="0.24" />
          <stop offset="1" stopColor="#16b8ab" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + ih * f} y2={pad.t + ih * f} stroke="#eef2f8" strokeWidth="1" />
      ))}
      {axis && axisTicks.map((v, i) => (
        <text key={i} x={pad.l - 8} y={y(v) + 4} fontSize="11" fill="#9aa6b8" textAnchor="end">{v >= 1000 ? Math.round(v / 1000) + 'k' : v}</text>
      ))}
      {area && <path d={`${smooth(pb)} L ${pb[pb.length - 1][0]} ${base} L ${pb[0][0]} ${base} Z`} fill={`url(#gb${uid})`} />}
      {area && <path d={`${smooth(pa)} L ${pa[pa.length - 1][0]} ${base} L ${pa[0][0]} ${base} Z`} fill={`url(#ga${uid})`} />}
      <path d={smooth(pb)} fill="none" stroke="#16b8ab" strokeWidth="2" strokeLinecap="round" />
      <path d={smooth(pa)} fill="none" stroke="#1f4fbf" strokeWidth="2" strokeLinecap="round" />
      {showDots && pa.map((p, i) => <circle key={'a' + i} cx={p[0]} cy={p[1]} r="3.4" fill="#1f4fbf" stroke="#fff" strokeWidth="1.8" />)}
      {showDots && pb.map((p, i) => <circle key={'b' + i} cx={p[0]} cy={p[1]} r="3.4" fill="#16b8ab" stroke="#fff" strokeWidth="1.8" />)}
      {data.labels.map((l, i) => (
        <text key={l + i} x={x(i)} y={H - 5} fontSize="11" fill="#9aa6b8" textAnchor="middle">{l}</text>
      ))}
    </svg>
  )
}

export function RoomCover({ index = 0, size = 86, radius = 14 }) {
  const scenes = [
    ['#123a63', '#0a1f38', '#f2c46b'],
    ['#1b3b5c', '#0d2236', '#8fd3ff'],
    ['#2a3a2e', '#141f18', '#e6c98a'],
    ['#101c33', '#050b18', '#6ad4ff'],
    ['#332a24', '#1a1410', '#e8b07a'],
    ['#2b1f3a', '#150f1f', '#d7a8ff'],
    ['#1d2a3d', '#0b1421', '#9ee6ff'],
    ['#243018', '#0f170b', '#c8e88a']
  ]
  const [c1, c2, glow] = scenes[index % scenes.length]
  return (
    <div style={{
      width: size, height: size, borderRadius: radius, overflow: 'hidden', position: 'relative',
      background: `radial-gradient(90% 80% at 70% 20%, ${c1}, ${c2})`, flex: '0 0 auto'
    }}>
      <div style={{ position: 'absolute', width: '70%', height: '70%', borderRadius: '50%', background: glow, opacity: 0.16, filter: 'blur(12px)', top: '18%', right: '16%' }} />
      <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <circle cx="72" cy="30" r="16" fill={glow} opacity="0.28" />
        <rect x="18" y="52" width="64" height="8" rx="4" fill={glow} opacity="0.35" />
        <rect x="26" y="64" width="48" height="6" rx="3" fill={glow} opacity="0.22" />
        <path d="M50 22c-4 0-7 3-7 7v10c0 4 3 7 7 7s7-3 7-7V29c0-4-3-7-7-7z" fill="#fff" opacity="0.82" />
        <path d="M61 39v2a11 11 0 0 1-22 0v-2" stroke="#fff" strokeWidth="2.4" fill="none" opacity="0.82" strokeLinecap="round" />
        <path d="M50 52v8" stroke="#fff" strokeWidth="2.4" opacity="0.82" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export function Crown({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#f6c33b" stroke="#e0a92a" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8l4.2 3.2L12 4l4.8 7.2L21 8l-1.6 10.2H4.6z" />
    </svg>
  )
}

export const GIFTS = [
  { id: 'rose', name: 'وردة', color: '#ef3b6e' },
  { id: 'coffee', name: 'قهوة', color: '#c47a06' },
  { id: 'crown', name: 'تاج', color: '#e0a92a' },
  { id: 'star', name: 'نجمة', color: '#7c5cf0' },
  { id: 'heart', name: 'قلب', color: '#ef3b4e' },
  { id: 'fireworks', name: 'ألعاب نارية', color: '#16b8ab' }
]

export function GiftIcon({ id, size = 26 }) {
  const c = (GIFTS.find((g) => g.id === id) || GIFTS[0]).color
  const paths = {
    rose: 'M12 21c0-5 0-8 0-9M12 12c3.5 0 6-2.4 6-5.4C18 3.9 15.4 2 12 2S6 3.9 6 6.6C6 9.6 8.5 12 12 12zM12 12c-2.6 0-4.5-1.7-4.5-4',
    coffee: 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M4 22h14',
    crown: 'M3 8l4.2 3.2L12 4l4.8 7.2L21 8l-1.6 10.2H4.6z',
    star: 'M12 2.5l2.9 6.1 6.6.9-4.8 4.7 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.5 9.5l6.6-.9z',
    heart: 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z',
    fireworks: 'M12 12V3M12 12l6-6M12 12h9M12 12l6 6M12 12v9M12 12l-6 6M12 12H3M12 12l-6-6'
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={id === 'star' || id === 'heart' || id === 'crown' ? c : 'none'}
      stroke={id === 'star' || id === 'heart' || id === 'crown' ? 'none' : c} strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[id] || paths.rose} />
    </svg>
  )
}
