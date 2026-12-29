// Mehrspieler-Transport. Zwei Varianten mit gleicher Schnittstelle:
//  - PeerJS (WebRTC, online, über das Internet)
//  - BroadcastChannel (?net=local, mehrere Tabs im selben Browser – zum Testen)
// Host: startHost(code, onConn) -> Promise. onConn(conn) mit conn.send(obj), conn.onData, conn.onClose, conn.close()
// Gast: joinRoom(code) -> Promise<conn>

const PREFIX = 'funkenflug-';
export const MAX_PLAYERS = 4;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode() { let s = ''; for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]; return s; }
export function cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }

function makeConn(sendFn, closeFn) {
  return { send: sendFn, close: closeFn, onData: () => {}, onClose: () => {}, closed: false };
}

// ---------- PeerJS ----------
function peerOptions() { return { debug: 0 }; }

export function createTransport(kind) {
  return kind === 'local' ? localTransport() : peerTransport();
}

function peerTransport() {
  let peer = null;
  return {
    kind: 'peer',
    startHost(code, onConn) {
      return new Promise((resolve, reject) => {
        if (!window.Peer) return reject(new Error('netErr'));
        peer = new window.Peer(PREFIX + code, peerOptions());
        const to = setTimeout(() => reject(new Error('netErr')), 15000);
        peer.on('open', () => { clearTimeout(to); resolve(); });
        peer.on('error', (e) => { clearTimeout(to); reject(new Error(e.type === 'unavailable-id' ? 'taken' : 'netErr')); });
        peer.on('connection', (dc) => {
          const conn = makeConn((m) => { if (dc.open) dc.send(m); }, () => dc.close());
          dc.on('open', () => onConn(conn));
          dc.on('data', (d) => conn.onData(d));
          dc.on('close', () => { if (!conn.closed) { conn.closed = true; conn.onClose(); } });
          dc.on('error', () => { if (!conn.closed) { conn.closed = true; conn.onClose(); } });
        });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { /* egal */ } });
      });
    },
    joinRoom(code) {
      return new Promise((resolve, reject) => {
        if (!window.Peer) return reject(new Error('netErr'));
        peer = new window.Peer(undefined, peerOptions());
        const to = setTimeout(() => reject(new Error('noRoom')), 15000);
        peer.on('error', (e) => { clearTimeout(to); reject(new Error(e.type === 'peer-unavailable' ? 'noRoom' : 'netErr')); });
        peer.on('open', () => {
          const dc = peer.connect(PREFIX + code, { reliable: true });
          const conn = makeConn((m) => { if (dc.open) dc.send(m); }, () => dc.close());
          dc.on('open', () => { clearTimeout(to); resolve(conn); });
          dc.on('data', (d) => conn.onData(d));
          dc.on('close', () => { if (!conn.closed) { conn.closed = true; conn.onClose(); } });
        });
      });
    },
    destroy() { try { peer && peer.destroy(); } catch (e) { /* egal */ } peer = null; },
  };
}

// ---------- BroadcastChannel (lokaler Test) ----------
function localTransport() {
  let ch = null, bye = () => {};
  const me = Math.random().toString(36).slice(2);
  return {
    kind: 'local',
    startHost(code, onConn) {
      ch = new BroadcastChannel(PREFIX + code);
      const conns = new Map();
      ch.onmessage = ({ data }) => {
        if (data.to !== me && data.to !== '*') return;
        if (data.k === 'ping') { ch.postMessage({ k: 'pong', to: data.from, from: me }); return; }
        if (data.k === 'open') {
          const peerId = data.from;
          const conn = makeConn((m) => ch.postMessage({ k: 'd', to: peerId, from: me, m }), () => { ch.postMessage({ k: 'bye', to: peerId, from: me }); conns.delete(peerId); });
          conns.set(peerId, conn); onConn(conn); return;
        }
        const c = conns.get(data.from); if (!c) return;
        if (data.k === 'd') c.onData(data.m);
        if (data.k === 'bye') { conns.delete(data.from); c.closed = true; c.onClose(); }
      };
      bye = () => { for (const id of conns.keys()) ch.postMessage({ k: 'bye', to: id, from: me }); };
      addEventListener('beforeunload', () => ch && bye());
      return Promise.resolve();
    },
    joinRoom(code) {
      return new Promise((resolve, reject) => {
        ch = new BroadcastChannel(PREFIX + code);
        let host = null, conn = null;
        const to = setTimeout(() => reject(new Error('noRoom')), 1500);
        ch.onmessage = ({ data }) => {
          if (data.to !== me) return;
          if (data.k === 'pong' && !host) {
            clearTimeout(to); host = data.from;
            conn = makeConn((m) => ch.postMessage({ k: 'd', to: host, from: me, m }), () => ch.postMessage({ k: 'bye', to: host, from: me }));
            ch.postMessage({ k: 'open', to: host, from: me });
            bye = () => ch.postMessage({ k: 'bye', to: host, from: me });
            addEventListener('beforeunload', () => ch && bye());
            resolve(conn); return;
          }
          if (data.from !== host || !conn) return;
          if (data.k === 'd') conn.onData(data.m);
          if (data.k === 'bye') { conn.closed = true; conn.onClose(); }
        };
        ch.postMessage({ k: 'ping', to: '*', from: me });
      });
    },
    destroy() { try { if (ch) { bye(); ch.close(); } } catch (e) { /* egal */ } ch = null; },
  };
}
