import { useCallback, useEffect, useRef, useState } from 'react'
import Peer from 'peerjs'

const ICE = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
  ],
  iceCandidatePoolSize: 4
}

const slug = (s) => String(s).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)

async function getMic() {
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    })
    return { stream: s, real: true }
  } catch (e) {
    // من غير ميكروفون: مسار صامت عشان الاتصال يفضل حقيقي
    const AC = window.AudioContext || window.webkitAudioContext
    const ac = new AC()
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    gain.gain.value = 0.0001
    osc.frequency.value = 220
    const dest = ac.createMediaStreamDestination()
    osc.connect(gain); gain.connect(dest); osc.start()
    return { stream: dest.stream, real: false, ac }
  }
}

export function useVoice(roomId, uid, enabled = true) {
  const [status, setStatus] = useState('idle')
  const [peers, setPeers] = useState({}) // uid -> {state, speaking, level, hasAudio}
  const [muted, setMutedState] = useState(false)
  const [micReal, setMicReal] = useState(null)
  const [note, setNote] = useState('')
  const ctxRef = useRef(null)

  useEffect(() => {
    if (!enabled || !roomId || !uid) return
    let disposed = false
    const ctx = {
      peer: null, anchorPeer: null, stream: null, ac: null,
      calls: new Map(), conns: new Map(), els: new Map(), an: new Map(),
      levels: {}, roster: new Map(), isAnchor: false, extraAc: null
    }
    ctxRef.current = ctx

    const publish = () => {
      if (disposed) return
      const out = {}
      for (const [k, v] of Object.entries(ctx.levels)) out[k] = v
      setPeers(out)
    }
    const setLevel = (key, patch) => {
      ctx.levels[key] = { state: 'new', speaking: false, level: 0, hasAudio: false, ...(ctx.levels[key] || {}), ...patch }
      publish()
    }

    const analyserFor = (key, stream) => {
      if (!ctx.ac || ctx.an.has(key)) return
      try {
        const src = ctx.ac.createMediaStreamSource(stream)
        const an = ctx.ac.createAnalyser()
        an.fftSize = 512
        src.connect(an)
        ctx.an.set(key, an)
      } catch (e) { /* ignore */ }
    }

    const attachAudio = (key, stream) => {
      let el = ctx.els.get(key)
      if (!el) {
        el = document.createElement('audio')
        el.autoplay = true
        el.setAttribute('playsinline', 'true')
        el.style.display = 'none'
        document.body.appendChild(el)
        ctx.els.set(key, el)
      }
      el.srcObject = stream
      el.play().catch(() => {})
      analyserFor(key, stream)
      setLevel(key, { hasAudio: stream.getAudioTracks().length > 0 && stream.getAudioTracks()[0].readyState === 'live' })
    }

    const watchPc = (key, call) => {
      const pc = call.peerConnection
      if (!pc) return
      const sync = () => setLevel(key, { state: pc.connectionState })
      pc.addEventListener('connectionstatechange', sync)
      sync()
    }

    const bindCall = (key, call) => {
      ctx.calls.set(key, call)
      call.on('stream', (remote) => { if (!disposed) attachAudio(key, remote) })
      call.on('close', () => { setLevel(key, { state: 'closed', speaking: false, hasAudio: false }) })
      call.on('error', () => { setLevel(key, { state: 'failed' }) })
      watchPc(key, call)
    }

    const callPeer = (peerId, key) => {
      if (!ctx.peer || !ctx.stream) return
      try { bindCall(key, ctx.peer.call(peerId, ctx.stream)) } catch (e) { setLevel(key, { state: 'failed' }) }
    }

    const becomeAnchor = () => {
      const anchorId = 'rn1-' + slug(roomId) + '-anchor'
      const p = new Peer(anchorId, { debug: 0, config: ICE })
      ctx.anchorPeer = p
      p.on('open', () => {
        if (disposed) return
        ctx.isAnchor = true
        ctx.peer = p
        setStatus('ready')
      })
      p.on('error', (err) => {
        if (err.type === 'unavailable-id') { becomeMember() }
        else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') {
          setStatus('error'); setNote('سيرفر الإشارات مش متاح دلوقتي')
        }
      })
      p.on('connection', (conn) => {
        conn.on('data', (d) => {
          if (!d || d.t !== 'hello') return
          ctx.roster.set(d.uid, conn.peer)
          const ids = [{ id: conn.peer, uid: d.uid }, ...Array.from(ctx.roster.entries()).map(([u, id]) => ({ id, uid: u })).filter((x) => x.uid !== d.uid)]
          conn.send({ t: 'roster', me: { id: p.id }, peers: ids.filter((x) => x.uid !== d.uid) })
          callPeer(conn.peer, d.uid)
          setLevel(d.uid, { state: 'connecting' })
        })
        conn.on('close', () => { for (const [u, id] of ctx.roster) if (id === conn.peer) ctx.roster.delete(u) })
      })
      p.on('call', (call) => {
        call.answer(ctx.stream)
        const key = (call.peer || '').split('-').pop()
        bindCall(key, call)
      })
    }

    const becomeMember = () => {
      const myId = 'rn1-' + slug(roomId) + '-' + uid
      const p = new Peer(myId, { debug: 0, config: ICE })
      ctx.peer = p
      p.on('open', () => {
        if (disposed) return
        setStatus('ready')
        const conn = p.connect('rn1-' + slug(roomId) + '-anchor', { reliable: true })
        ctx.conns.set('anchor', conn)
        conn.on('open', () => conn.send({ t: 'hello', uid }))
        conn.on('error', () => setNote('الاتصال بالغرفة اتقطع'))
      })
      p.on('call', (call) => {
        call.answer(ctx.stream)
        const key = (call.peer || '').split('-').pop()
        bindCall(key, call)
      })
      p.on('error', (err) => {
        if (err.type === 'peer-unavailable') { setTimeout(() => { if (!disposed) becomeAnchor() }, 1200) }
        else if (err.type === 'network' || err.type === 'server-error') { setStatus('error'); setNote('سيرفر الإشارات مش متاح دلوقتي') }
      })
    }

    const start = async () => {
      setStatus('mic')
      const { stream, real, ac } = await getMic()
      if (disposed) { stream.getTracks().forEach((t) => t.stop()); return }
      ctx.stream = stream
      ctx.extraAc = ac || null
      setMicReal(real)
      if (!real) setNote('الميكروفون مش مسموح — الاتصال شغال بمسار صامت')
      try { ctx.ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { ctx.ac = null }
      if (ctx.ac) {
        try { ctx.ac.createMediaStreamSource(stream) } catch (e) {}
        analyserFor('me', stream)
      }
      setStatus('signalling')
      becomeAnchor()
    }

    start()

    // قياس الصوت: مين بيتكلم
    const iv = setInterval(() => {
      if (disposed || !ctx.ac) return
      for (const [key, an] of ctx.an) {
        const buf = new Uint8Array(an.frequencyBinCount)
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v }
        const rms = Math.sqrt(sum / buf.length)
        const speaking = rms > 0.045
        const prev = ctx.levels[key] || {}
        if (prev.speaking !== speaking || Math.abs((prev.level || 0) - rms) > 0.02) {
          setLevel(key, { speaking, level: rms })
        }
      }
    }, 220)

    return () => {
      disposed = true
      clearInterval(iv)
      try { ctx.calls.forEach((c) => c.close()) } catch (e) {}
      try { ctx.conns.forEach((c) => c.close()) } catch (e) {}
      try { ctx.anchorPeer && ctx.anchorPeer.destroy() } catch (e) {}
      try { ctx.peer && ctx.peer !== ctx.anchorPeer && ctx.peer.destroy() } catch (e) {}
      try { ctx.stream && ctx.stream.getTracks().forEach((t) => t.stop()) } catch (e) {}
      try { ctx.els.forEach((el) => { el.srcObject = null; el.remove() }) } catch (e) {}
      try { ctx.ac && ctx.ac.close() } catch (e) {}
      try { ctx.extraAc && ctx.extraAc.close() } catch (e) {}
      ctxRef.current = null
    }
  }, [roomId, uid, enabled])

  const setMuted = useCallback((v) => {
    setMutedState(v)
    const ctx = ctxRef.current
    if (ctx && ctx.stream) ctx.stream.getAudioTracks().forEach((t) => { t.enabled = !v })
  }, [])

  const toggleMute = useCallback(() => { setMuted(!muted) }, [muted, setMuted])

  const snapshot = useCallback(() => {
    const ctx = ctxRef.current
    const calls = []
    if (ctx) {
      ctx.calls.forEach((call, key) => {
        const pc = call.peerConnection
        calls.push({
          peer: key,
          connectionState: pc ? pc.connectionState : 'none',
          iceState: pc ? pc.iceConnectionState : 'none',
          remoteTracks: pc ? pc.getReceivers().filter((r) => r.track && r.track.kind === 'audio').map((r) => r.track.readyState) : [],
          bytesReceived: 0
        })
      })
    }
    return { status, isAnchor: ctx ? ctx.isAnchor : false, muted, micReal, calls, peers, note }
  }, [status, muted, micReal, peers, note])

  useEffect(() => {
    window.__raneenVoice = snapshot
    return () => { if (window.__raneenVoice === snapshot) delete window.__raneenVoice }
  }, [snapshot])

  const liveCalls = snapshot().calls
  return { status, peers, muted, micReal, note, toggleMute, setMuted, snapshot, calls: liveCalls }
}
