import mqtt from 'mqtt'

// مساحة أسماء ثابتة للتطبيق على broker عام مجاني (HiveMQ) — من غير حساب ولا سيرفر
export const WORLD = 'rnsojrow2iwl'
const ROOT = 'raneen/' + WORLD
export const T = {
  state: ROOT + '/state',
  events: ROOT + '/events',
  presence: ROOT + '/p/+/+',
  presenceTopic: (room, uid) => ROOT + '/p/' + room + '/' + uid,
  msg: (room) => ROOT + '/m/' + room,
  gift: (room) => ROOT + '/g/' + room,
  admin: ROOT + '/admin'
}

let client = null
const subs = new Map()
let statusCb = () => {}

function matches(pattern, topic) {
  const p = pattern.split('/')
  const t = topic.split('/')
  if (p.length !== t.length && !p.includes('#')) return false
  for (let i = 0; i < p.length; i++) {
    if (p[i] === '#') return true
    if (p[i] === '+') continue
    if (p[i] !== t[i]) return false
  }
  return true
}

export function connect(onStatus) {
  if (onStatus) statusCb = onStatus
  if (client) return client
  client = mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
    clientId: 'raneen_' + Math.random().toString(16).slice(2, 10),
    clean: true,
    reconnectPeriod: 3000,
    connectTimeout: 8000,
    keepalive: 30
  })
  client.on('connect', () => { statusCb('online'); for (const p of subs.keys()) client.subscribe(p, { qos: 1 }) })
  client.on('reconnect', () => statusCb('reconnecting'))
  client.on('offline', () => statusCb('offline'))
  client.on('error', () => statusCb('error'))
  client.on('message', (topic, buf) => {
    let data = null
    try { data = JSON.parse(buf.toString()) } catch (e) { return }
    for (const [pattern, fns] of subs) {
      if (matches(pattern, topic)) fns.forEach((fn) => fn(data, topic))
    }
  })
  return client
}

export function sub(pattern, fn) {
  if (!subs.has(pattern)) {
    subs.set(pattern, new Set())
    if (client && client.connected) client.subscribe(pattern, { qos: 1 })
  }
  subs.get(pattern).add(fn)
  return () => {
    const s = subs.get(pattern)
    if (s) s.delete(fn)
  }
}

export function pub(topic, obj, opts = {}) {
  if (!client) return
  const payload = typeof obj === 'string' ? obj : JSON.stringify(obj)
  client.publish(topic, payload, { qos: 1, retain: !!opts.retain })
}
