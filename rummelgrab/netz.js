// Online-Verbindung über PeerJS (wie Funkenflug): Der Raumersteller ist die Zentrale, alle anderen verbinden sich mit ihm.
// Gleiche Schnittstelle wie ein "Raum": join(name, neu) -> { presence(patch), onPeers(fn, fehler), leave() }
'use strict';
const NETZ = (() => {
  const MAX = 8, TAKT = 50, WEG = 9000; // höchstens 8 Leute, alle 50 ms senden, nach 9 s Stille gilt jemand als weg
  const opts = () => window.RG_PEER || { debug: 0 };
  const err = t => Object.assign(new Error(t), { art: t });
  function join(name, neu) {
    return new Promise((ok, no) => {
      if (!window.Peer) return no(err('netz'));
      const id = 'rummelgrab-' + name, all = new Map(), conns = new Map(); let mine = {}, myId = 'h', cb = null, bad = null, dead = false, timer = 0, hub = null, seen = Date.now(), dirty = true;
      const peer = neu ? new window.Peer(id, opts()) : new window.Peer(opts());
      const fire = () => cb && cb({ peers: [{ peer: myId, sameTab: true, kind: 'viewer', presence: mine }, ...[...all].filter(a => a[0] !== myId).map(([k, v]) => ({ peer: k, sameTab: false, kind: 'viewer', presence: v }))] });
      const end = () => { if (dead) return; dead = true; clearInterval(timer); clearTimeout(wait); try { peer.destroy(); } catch (_) { } };
      const fail = t => { if (dead) return; const f = bad, open = started; end(); open ? f && f(err(t)) : no(err(t)); };
      let started = false; const wait = setTimeout(() => fail(neu ? 'netz' : 'raum'), 15000);
      const room = { name, presence(p) { for (const k in p) p[k] === null ? delete mine[k] : mine[k] = p[k]; dirty = true; return Promise.resolve(); }, onPeers(f, e) { cb = f; bad = e; setTimeout(fire, 0); }, leave() { try { hub && hub.open && hub.send({ bye: 1 }); } catch (_) { } setTimeout(end, 60); cb = bad = null; } };
      const start = () => { started = true; clearTimeout(wait); timer = setInterval(tick, TAKT); ok(room); };
      const drop = k => { const c = conns.get(k); conns.delete(k); all.delete(k); dirty = true; try { c && c.close(); } catch (_) { } fire(); };
      const plain = p => p && typeof p === 'object' && !Array.isArray(p) && JSON.stringify(p).length < 4096;
      function tick() {
        const now = Date.now();
        if (neu) { conns.forEach((c, k) => { if (now - c.seen > WEG) drop(k); }); all.set('h', mine); const l = [...all]; conns.forEach((c, k) => { if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 60000)) c.send({ me: k, l }); }); }
        else { if (now - seen > WEG) return fail('weg'); if (hub.open) hub.send({ p: mine }); }
        if (dirty) { dirty = false; fire(); }
      }
      peer.on('error', e => { if (e.type === 'unavailable-id') fail('belegt'); else if (e.type === 'peer-unavailable') fail('raum'); else if (!started) fail('netz'); });
      peer.on('disconnected', () => { if (!dead) setTimeout(() => { try { !dead && peer.disconnected && peer.reconnect(); } catch (_) { } }, 1500); });
      if (neu) {
        peer.on('open', () => started || start());
        peer.on('connection', c => { let k = ''; do k = 'g' + Math.random().toString(36).slice(2, 8); while (conns.has(k));
          c.on('open', () => { if (conns.size >= MAX - 1) { c.send({ voll: 1 }); setTimeout(() => c.close(), 400); return; } c.seen = Date.now(); conns.set(k, c); });
          c.on('data', d => { if (!conns.has(k) || !d) return; c.seen = Date.now(); if (d.bye) return drop(k); if (plain(d.p)) { all.set(k, d.p); fire(); } }); c.on('close', () => conns.has(k) && drop(k)); c.on('error', () => conns.has(k) && drop(k)); });
      } else peer.on('open', () => { if (hub) return; hub = peer.connect(id, { reliable: true, serialization: 'json' });
        hub.on('data', d => { if (!d) return; seen = Date.now(); if (d.voll) return fail('voll'); if (!Array.isArray(d.l)) return; myId = String(d.me); all.clear(); d.l.slice(0, MAX).forEach(a => { if (Array.isArray(a) && a[1] && typeof a[1] === 'object') all.set(String(a[0]), a[1]); }); if (!started) { seen = Date.now(); start(); } fire(); }); hub.on('close', () => fail('weg')); });
    });
  }
  return { join };
})();
