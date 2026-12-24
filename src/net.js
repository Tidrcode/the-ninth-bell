// Two browsers, one tale. The host runs the game; the guest connects straight to it with a room code (WebRTC via PeerJS).
// ?net=local swaps in a same-computer channel, for testing with two tabs.
const Q = new URLSearchParams(location.search), DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), LOCAL = Q.get('net') === 'local', PRE = 'the-ninth-bell-v1-';
export const isLocal = LOCAL;
const store = LOCAL ? sessionStorage : localStorage;
export const speed = DEV ? Math.max(1, +Q.get('fast') || 1) : 1; globalThis.__spd = speed; // tests only
export const myId = (DEV && Q.get('pid')) || store.getItem('tnb_pid') || (() => { const v = 'p' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''); store.setItem('tnb_pid', v); return v; })();
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
let lib; const loadPeer = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(new Error('Could not load the connection library. Are you online?')); }; document.head.append(s); }));

// Everything crosses the wire as JSON text; anything unreadable is dropped.
const enc = JSON.stringify, dec = d => { try { return typeof d === 'string' ? JSON.parse(d) : null; } catch { return null; } };

export class HostNet {
  constructor(h) { this.h = h; this.conns = new Map(); } // h: {open, hello(pid)->reason|null, msg(pid,m), gone(pid), error}
  async open(code) {
    this.code = code; if (LOCAL) { const ch = this.ch = new BroadcastChannel(PRE + code); ch.onmessage = e => { const m = e.data; if (m.to !== 'host') return; let c = this.conns.get(m.from); if (m.d.t === 'hello') c = this.wire({ send: d => ch.postMessage({ to: m.from, d }), close() { } }, m.from); if (c) this.got(c, m.d); }; return this.h.open(code); }
    const Peer = await loadPeer(); const p = this.peer = new Peer(PRE + code); p.on('open', () => this.h.open(code)); p.on('error', e => { if (e.type === 'unavailable-id') this.h.error('That room is still open somewhere. Close the other tab, or wait a minute.'); else if (e.type !== 'peer-unavailable') this.h.error('Connection trouble: ' + e.type); }); p.on('disconnected', () => setTimeout(() => !p.destroyed && p.reconnect(), 1500));
    p.on('connection', c => { const w = this.wire({ send: d => c.open && c.send(enc(d)), close: () => c.close() }, c.connectionId); c.on('data', d => this.got(w, dec(d))); c.on('close', () => this.lost(w)); });
  }
  wire(c, id) { c.id = id; c.seen = Date.now(); this.conns.set(id, c); return c; }
  got(c, m) {
    c.seen = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'ping') return c.send({ t: 'pong' });
    if (m.t === 'hello') { const pid = String(m.pid || '').slice(0, 40), no = this.h.refuse(pid); if (no) { c.send({ t: 'no', why: no }); return setTimeout(() => c.close(), 400); } for (const o of this.conns.values()) if (o !== c && o.pid === pid) { o.pid = null; o.close(); this.conns.delete(o.id); } c.pid = pid; c.send({ t: 'yes' }); return this.h.hello(pid); }
    if (c.pid) this.h.msg(c.pid, m);
  }
  lost(c) { this.conns.delete(c.id); if (c.pid) this.h.gone(c.pid); }
  sweep() { for (const c of [...this.conns.values()]) if (Date.now() - c.seen > 25000) { try { c.close(); } catch { } this.lost(c); } }
  send(m) { for (const c of this.conns.values()) if (c.pid) c.send(m); }
}
export class GuestNet {
  constructor(h) { this.h = h; } // h: {yes, no(why), msg(m), state(connected)}
  async join(code) {
    this.code = code = code.trim().toUpperCase(); this.seen = Date.now(); clearInterval(this.iv); this.iv = setInterval(() => { this.raw && this.raw({ t: 'ping' }); if (Date.now() - this.seen > 16000 && !this.dead) { this.h.state(false); this.seen = Date.now(); this.dial(); } }, 4000);
    if (LOCAL) { const me = 'c' + Math.random(), ch = new BroadcastChannel(PRE + code); ch.onmessage = e => { if (e.data.to === me) this.got(e.data.d); }; this.raw = d => ch.postMessage({ to: 'host', from: me, d }); this.dial = () => this.raw({ t: 'hello', pid: myId }); return this.dial(); }
    const Peer = await loadPeer(); this.dial = () => {
      try { this.peer && this.peer.destroy(); } catch { } const p = this.peer = new Peer(); p.on('error', e => { if (p !== this.peer) return; if (e.type === 'peer-unavailable') this.h.no('No tale is being told under that code. Check the letters, and that your friend has the game open.', !this.ok); else if (!this.ok) this.h.no('Connection trouble: ' + e.type, true); });
      p.on('open', () => { const c = p.connect(PRE + code, { reliable: true }); this.raw = d => c.open && c.send(enc(d)); c.on('open', () => this.raw({ t: 'hello', pid: myId })); c.on('data', d => this.got(dec(d))); c.on('close', () => { if (p === this.peer && !this.dead) { this.h.state(false); setTimeout(() => p === this.peer && this.dial(), 2500); } }); });
    }; this.dial();
  }
  got(m) { if (!m || typeof m !== 'object') return; this.seen = Date.now(); if (m.t === 'pong') return; if (m.t === 'yes') { this.ok = 1; this.h.state(true); return this.h.yes(); } if (m.t === 'no') { this.dead = 1; clearInterval(this.iv); return this.h.no(m.why, true); } this.h.msg(m); }
  send(m) { this.raw && this.raw(m); }
}
