// Online-Verbindung über PeerJS (wie Funkenflug): Der Raumersteller ist die Zentrale, alle anderen verbinden sich mit ihm.
// Gleiche Schnittstelle wie ein "Raum": join(name, neu) -> { presence(patch), onPeers(fn, fehler), onStatus(fn), leave(), alt }
// Bricht die Verbindung ab, hält die Zentrale den Platz GNADE lang frei (presence.weg = 1). Der Gast verbindet sich von selbst neu
// und bekommt über seinen geheimen Schlüssel (nur die Zentrale kennt ihn) dieselbe Kennung zurück, auch nach dem Neuladen der Seite.
'use strict';
const NETZ = (() => {
  const MAX = 8, TAKT = 50, STILL = 5000, GNADE = 45000, NEU = 4000; // höchstens 8 Leute, alle 50 ms senden, nach 5 s Stille gilt jemand als weg
  const opts = () => window.RG_PEER || { debug: 0 };
  const err = t => Object.assign(new Error(t), { art: t });
  let schluessel = ''; try { schluessel = sessionStorage.getItem('rummelgrab-schluessel') || ''; } catch (_) { }
  if (!/^[a-z0-9]{16,40}$/.test(schluessel)) { schluessel = [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(36).padStart(2, '0')).join(''); try { sessionStorage.setItem('rummelgrab-schluessel', schluessel); } catch (_) { } }
  function join(name, neu) {
    return new Promise((ok, no) => {
      if (!window.Peer) return no(err('netz'));
      const id = 'rummelgrab-' + name, all = new Map(), conns = new Map(), platz = new Map(); let mine = {}, myId = 'h', cb = null, bad = null, stat = null, dead = false, timer = 0, hub = null, seen = Date.now(), dirty = true, suche = 0, versuch = 0, peer = null, sig = 0;
      const fire = () => cb && cb({ peers: [{ peer: myId, sameTab: true, kind: 'viewer', presence: mine }, ...[...all].filter(a => a[0] !== myId).map(([k, v]) => ({ peer: k, sameTab: false, kind: 'viewer', presence: v }))] });
      const end = () => { if (dead) return; dead = true; clearInterval(timer); clearTimeout(wait); try { peer.destroy(); } catch (_) { } };
      const fail = t => { if (dead) return; const f = bad, open = started; end(); open ? f && f(err(t)) : no(err(t)); };
      let started = false; const wait = setTimeout(() => fail(neu ? 'netz' : 'raum'), 15000);
      const tschuess = () => { try { if (neu) conns.forEach(c => c.open && c.send({ ende: 1 })); else hub && hub.open && hub.send({ bye: 1 }); } catch (_) { } };
      const room = { name, alt: null, presence(p) { for (const k in p) p[k] === null ? delete mine[k] : mine[k] = p[k]; dirty = true; return Promise.resolve(); }, onPeers(f, e) { cb = f; bad = e; setTimeout(fire, 0); }, onStatus(f) { stat = f; }, leave() { tschuess(); setTimeout(end, 60); cb = bad = stat = null; } };
      const start = () => { started = true; clearTimeout(wait); timer = setInterval(tick, TAKT); ok(room); };
      const plain = p => p && typeof p === 'object' && !Array.isArray(p) && JSON.stringify(p).length < 4096;
      // Zentrale: Platz ganz frei machen oder für die Rückkehr aufheben
      const raus = k => { const c = conns.get(k); conns.delete(k); platz.delete(k); all.delete(k); dirty = true; try { c && c.close(); } catch (_) { } fire(); };
      const weg = k => { const q = platz.get(k), p = all.get(k); if (!q || q.weg) return; if (!p) return raus(k); q.weg = Date.now(); all.set(k, { ...p, weg: 1, m: 0, L: 0, ru: 0, al: 0, rp: '', b: 0, hz: 0 }); fire(); };
      function tick() {
        const now = Date.now(); if (peer.disconnected && !peer.destroyed && now - sig > NEU) { sig = now; try { peer.reconnect(); } catch (_) { } }
        if (neu) {
          platz.forEach((q, k) => { const c = conns.get(k); if (q.weg) { if (now - q.weg > GNADE) raus(k); } else if (!c || now - c.seen > STILL) weg(k); });
          all.set('h', mine); const l = [...all]; conns.forEach((c, k) => { if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 60000)) try { c.send({ me: k, l }); } catch (_) { } });
        } else if (suche) { if (now - suche > GNADE) return fail('weg'); if (now - versuch > NEU) { versuch = now; nochmal(); } }
        else if (now - seen > STILL) verloren(); else if (hub && hub.open && mine.j) try { hub.send({ p: mine }); } catch (_) { }
        if (dirty) { dirty = false; fire(); }
      }
      // Gast: verbinden, Abbruch bemerken, neu versuchen
      const verloren = () => { if (!started) return fail('raum'); if (suche || dead) return; suche = Date.now(); versuch = suche - NEU + 700; stat && stat('weg', GNADE); };
      const nochmal = () => { const h = hub; hub = null; try { h && h.close(); } catch (_) { } if (peer.destroyed) machPeer(); else if (peer.disconnected) { try { peer.reconnect(); } catch (_) { } } else if (peer.open) verbinden(); };
      function verbinden() {
        const h = hub = peer.connect(id, { reliable: true, serialization: 'json' }); if (!h) { hub = null; return; }
        h.on('open', () => { try { h.send({ hi: schluessel }); } catch (_) { } });
        h.on('data', d => { if (h !== hub || dead || !d) return; seen = Date.now(); if (d.voll) return fail('voll'); if (d.ende) return fail('zu'); if (!Array.isArray(d.l)) return; myId = String(d.me); all.clear(); d.l.slice(0, MAX).forEach(a => { if (Array.isArray(a) && a[1] && typeof a[1] === 'object') all.set(String(a[0]), a[1]); }); if (!started) { room.alt = all.get(myId) || null; start(); } if (suche) { suche = 0; stat && stat('da'); } fire(); });
        h.on('close', () => { if (h === hub) verloren(); }); h.on('error', () => { if (h === hub) verloren(); });
      }
      function gast(c) { let k = '';
        c.on('data', d => {
          if (!d || dead) return; c.seen = Date.now();
          if (!k) { const tk = typeof d.hi === 'string' && /^[a-z0-9]{16,40}$/.test(d.hi) ? d.hi : ''; if (!tk) return; for (const [i, q] of platz) if (q.tk === tk) k = i;
            if (!k) { if (platz.size >= MAX - 1) { c.send({ voll: 1 }); setTimeout(() => c.close(), 400); return; } do k = 'g' + Math.random().toString(36).slice(2, 8); while (platz.has(k)); platz.set(k, { tk, weg: 0 }); }
            const alt = conns.get(k); conns.set(k, c); if (alt && alt !== c) try { alt.close(); } catch (_) { } return; }
          if (conns.get(k) !== c) return; if (d.bye) return raus(k); if (plain(d.p)) { platz.get(k).weg = 0; delete d.p.weg; all.set(k, d.p); fire(); } });
        const zu = () => { if (k && conns.get(k) === c) { conns.delete(k); weg(k); } }; c.on('close', zu); c.on('error', zu); }
      function machPeer() {
        peer = neu ? new window.Peer(id, opts()) : new window.Peer(opts()); const p = peer;
        p.on('error', e => { if (p !== peer || started) return; if (e.type === 'unavailable-id') fail('belegt'); else if (e.type === 'peer-unavailable') fail('raum'); else fail('netz'); });
        p.on('open', () => { if (p !== peer || dead) return; if (neu) started || start(); else if (!hub) verbinden(); });
        if (neu) p.on('connection', gast);
      }
      machPeer();
    });
  }
  return { join };
})();
