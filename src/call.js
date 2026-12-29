// שיחה ישירה בין המכשירים (WebRTC). נטען רק כשפותחים שיחה. שרת PeerJS הציבורי משמש רק להיכרות בין המכשירים
import { Peer } from 'peerjs';
const MAX = 8, ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sidrei-limud|' + s)))].slice(0, 14).map(b => b.toString(16).padStart(2, '0')).join('');
function silent() { const a = new (window.AudioContext || window.webkitAudioContext)(), d = a.createMediaStreamDestination(); return d.stream }
export async function join(room, { name, video, on, text, hist }) {
  const id = 'sl' + await hash(room), opt = { ...(window.__peer || {}), config: ICE }, P = new Map(); let me, host = false, dead = false, facing = 'user', local, muted = false, hasMic = true, hasCam = false;
  const up = () => dead || on({ peers: [...P.entries()].map(([k, p]) => ({ id: k, name: p.name, stream: p.stream, on: !!p.data?.open })), local, muted, hasMic, cam: hasCam && !!local?.getVideoTracks()[0]?.enabled, host });
  if (!text) try { local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { facingMode: facing, width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 20 } } : false }); hasCam = !!video }
  catch { try { local = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { local = silent(); hasMic = false } }
  const get = k => P.get(k) || P.set(k, { name: '' }).get(k), drop = k => { const p = P.get(k); if (!p) return; P.delete(k); try { p.call?.close(); p.data?.close() } catch { } up(); if (k === id && !host && !dead) on({ lost: 1 }) };
  const media = (c, inc) => { const p = get(c.peer); p.call = c; if (inc && c.metadata?.name) p.name = String(c.metadata.name).slice(0, 40); c.on('stream', s => { p.stream = s; up() }); c.on('close', () => { if (P.get(c.peer)?.call !== c) return; if (p.data?.open) { p.call = p.stream = null; up() } else drop(c.peer) }); c.on('error', () => { }) };
  const data = d => {
    d.on('open', () => { get(d.peer).data = d; d.send({ t: 'hi', name }); if (text) d.send({ t: 'msgs', l: hist() }); if (host && d.metadata?.join) { if (P.size > MAX - 1) { d.send({ t: 'full' }); return setTimeout(() => drop(d.peer), 500) } d.send({ t: 'roster', ids: [...P.keys()].filter(k => k !== d.peer) }) } up() });
    d.on('data', m => { if (!m || typeof m !== 'object') return; const p = get(d.peer); if (m.t === 'hi') { p.name = String(m.name || '').slice(0, 40); up() } else if (m.t === 'bye') drop(d.peer); else if (m.t === 'full') { on({ full: 1 }) } else if (m.t === 'roster' && Array.isArray(m.ids)) { dial(d.peer); m.ids.filter(k => typeof k === 'string').slice(0, MAX).forEach(k => { data(me.connect(k, { reliable: true })); dial(k) }) } else if (text && m.t === 'msgs') { if (m.l?.length === 1 && m.l[0]?.n) { p.name = String(m.l[0].n).slice(0, 40); up() } on({ msgs: m.l }) } else if (m.t === 'page' && m.v) on({ page: m.v, from: p.name }) });
    d.on('close', () => { if (P.get(d.peer)?.data === d) drop(d.peer) }); d.on('error', () => { });
  };
  const dial = k => text || media(me.call(k, local, { metadata: { name } }));
  const wire = p => { p.on('call', c => { if (text || P.size >= MAX && !P.has(c.peer)) return c.close(); media(c, 1); c.answer(local) }); p.on('connection', data); p.on('disconnected', () => { if (!dead) try { p.reconnect() } catch { } }) };
  const mk = k => new Promise((ok, no) => { const p = k ? new Peer(k, opt) : new Peer(opt); const t = setTimeout(() => no(Error('timeout')), 15000); p.on('open', () => { clearTimeout(t); ok(p) }); p.on('error', e => { clearTimeout(t); if (e.type === 'unavailable-id') { p.destroy(); no(e) } else if (e.type === 'peer-unavailable') { on({ gone: 1 }) } else no(e) }) });
  try { me = await mk(id); host = true } catch (e) { if (e.type !== 'unavailable-id') { local?.getTracks().forEach(t => t.stop()); throw e } me = await mk() }
  wire(me); if (!host) data(me.connect(id, { reliable: true, metadata: { join: 1 } })); up();
  addEventListener('pagehide', () => { if (!dead) for (const p of P.values()) try { p.data?.send({ t: 'bye' }) } catch { } });
  return {
    mute() { muted = !muted; local.getAudioTracks().forEach(t => t.enabled = !muted); up() },
    async cam() {
      const v = local.getVideoTracks()[0]; if (v) { v.enabled = !v.enabled; return up() }
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 480 }, height: { ideal: 360 } } }), t = s.getVideoTracks()[0]; local.addTrack(t); hasCam = true;
      for (const [k, p] of P) { const o = p.call; p.call = null; try { o?.close() } catch { } dial(k) } up();
    },
    async flip() { const o = local.getVideoTracks()[0]; if (!o) return; facing = facing === 'user' ? 'environment' : 'user'; o.stop(); const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 480 } } }), t = s.getVideoTracks()[0]; local.removeTrack(o); local.addTrack(t); for (const p of P.values()) p.call?.peerConnection?.getSenders().find(x => x.track?.kind === 'video' || x.track === o)?.replaceTrack(t); up() },
    send(m) { for (const p of P.values()) try { p.data?.send({ t: 'msgs', l: [m] }) } catch { } return P.size },
    page(v) { for (const p of P.values()) try { p.data?.send({ t: 'page', v }) } catch { } return P.size },
    leave() { for (const p of P.values()) try { p.data?.send({ t: 'bye' }) } catch { } dead = true; local?.getTracks().forEach(t => t.stop()); setTimeout(() => { try { me.destroy() } catch { } }, 200) },
  };
}
window.SLCall = { join };
