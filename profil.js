/* =========================================================
   GLUTWERK · Profil (Name + Profilbild) und Willkommens-Fenster

   - Beim allerersten Besuch (noch kein Name) erscheint ein Willkommens-Fenster:
     Profilbild aussuchen, Namen eingeben. Erst danach kommen Tagesbonus-Fenster
     und Willkommensgeschenk (GlutwerkProfil.onReady).
   - Wird auf der Spieleseite und im Karten-Tab geladen (nach lang.js).
   - Name und Profilbild liegen nur auf dem Gerät (kein Login).

   Neues Spiel mit Namensfeld: seinen Speicher-Schlüssel in NAME_KEYS eintragen.
   Neues Profilbild: einen Eintrag in AVATARS ergänzen (SVG, viewBox 0 0 64 64).
   ========================================================= */
(function () {
  const L = window.L || ((de) => de);
  const NAME_KEYS = ["glutwerk-name", "kiko-name", "td_playerName"];
  /* Spiele, die den Namen in einem JSON-Spielstand speichern: [Schlüssel, Feld, max. Länge] */
  const NAME_JSON_KEYS = [["shardfall.save.v1", "playerName", 16]];
  const AV_KEY = "glutwerk-avatar";

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  const BASE = ((document.currentScript && document.currentScript.src) || "").replace(/profil\.js.*$/, "");
  const cleanName = s => String(s || "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮﻿]/g, "").trim().slice(0, 20);

  /* ---------- Namensfilter (gleiche Listen wie auf dem Server: glutwerk_name_ok) ---------- */
  const NF_NORM = t => String(t || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$!]/g, c => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" })[c]);
  const NF_COLL = t => t.replace(/(.)\1+/g, "$1");
  const NF_STRONG = ["hitler", "nigger", "nigga", "faggot", "fotze", "hurensohn", "wichser", "arschloch", "schlampe", "kanake", "vergewalt", "pussy", "cunt", "bitch", "fuck", "porn", "scheisse", "ficken", "ficker", "titten", "schwuchtel", "siegheil", "heilhitler", "pedo", "kinderficker", "holocaust", "auschwitz", "hakenkreuz"].map(NF_COLL);
  const NF_WORDS = ["nazi", "neger", "shit", "dick", "sex", "penis", "vagina", "arsch", "nutte", "hure", "spast", "mongo", "adolf", "rape", "slut", "whore", "ss", "kkk"].map(NF_COLL);
  const NF_OFFICIAL = ["admin", "administrator", "moderator", "glutwerk", "support", "system"].map(NF_COLL);
  /* "" = ok, sonst "bad" (Schimpfwort o. Ä.), "link" (Link/Mail/Telefon) oder "official" (gibt sich als Betreiber aus) */
  function checkName(n) {
    const raw = String(n || "");
    if (/https?:|www\.|@|\.(com|de|net|org|gg|io|ly|tv|me)($|[^a-z])/i.test(raw)) return "link";
    if (/\d{7}/.test(raw.replace(/[\s.\-]/g, ""))) return "link";
    if (!/[\p{L}\p{N}]/u.test(raw)) return "bad";
    const x = NF_COLL(NF_NORM(raw).replace(/[^a-z]+/g, " ").trim());
    const joined = x.replace(/ /g, "");
    const words = x.split(" ");
    if (NF_STRONG.some(t => joined.includes(t))) return "bad";
    if (NF_WORDS.some(t => words.includes(t))) return "bad";
    if (NF_OFFICIAL.some(t => words.includes(t) || joined === t)) return "official";
    return "";
  }

  /* ---------- Eindeutige Namen: Server fragen, ob der Name noch frei ist ---------- */
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  /* "ok" | "vergeben" | "ungueltig" | null (keine Verbindung: dann nicht blockieren, der Server prüft beim Synchronisieren nochmal) */
  function nameFrei(n) {
    const dev = store("glutwerk-device");
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, 5000);
    return fetch(`${DB_URL}/rest/v1/rpc/glutwerk_name_frei`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY },
      body: JSON.stringify({ p_device: /^[0-9a-f-]{36}$/i.test(dev || "") ? dev : null, p_name: n }),
      signal: ctl ? ctl.signal : undefined,
    }).then(r => (r.ok ? r.json() : null)).catch(() => null).then(v => { clearTimeout(t); return typeof v === "string" ? v : null; });
  }
  /* "" = Name ist in Ordnung, sonst "bad" | "link" | "official" | "taken" */
  async function pruefeName(n) {
    const c = checkName(n);
    if (c) return c;
    const r = await nameFrei(n);
    return r === "vergeben" ? "taken" : r === "ungueltig" ? "bad" : "";
  }
  function nameMsg(code) {
    return code === "taken" ? L("Dieser Name ist schon vergeben. Bitte nimm einen anderen.", "That name is already taken. Please pick another one.")
      : code === "link" ? L("Links, E-Mail-Adressen und Telefonnummern sind im Namen nicht erlaubt.", "Links, email addresses and phone numbers are not allowed in names.")
      : code === "official" ? L("Dieser Name klingt nach dem Betreiber der Seite. Bitte nimm einen anderen.", "That name sounds like the site's operator. Please pick another one.")
      : L("Dieser Name ist nicht erlaubt. Bitte nimm einen anderen.", "That name isn't allowed. Please pick another one.");
  }
  function getName() { for (const k of NAME_KEYS) { const n = cleanName(store(k)); if (n) return n; } return ""; }
  function setName(n) {
    n = cleanName(n);
    NAME_KEYS.forEach(k => store(k, n));
    NAME_JSON_KEYS.forEach(([k, field, max]) => {
      let data = {};
      try { data = JSON.parse(store(k) || "{}") || {}; } catch (e) { data = {}; }
      data[field] = n.slice(0, max);
      store(k, JSON.stringify(data));
    });
  }

  /* ---------- Die 5 Profilbilder (selbst gezeichnet) ---------- */
  const AVATARS = [
    { id: "fuchs", de: "Fuchs", en: "Fox", svg:
      `<circle cx="32" cy="32" r="32" fill="#1d2a44"/>
       <path d="M13 22 19 7l11 11q2-.5 4 0L45 7l6 15q4 12-3 22-8 10-16 10T16 44q-7-10-3-22z" fill="#ff7a2b"/>
       <path d="M20 13l5 8-8 4zM44 13l-5 8 8 4z" fill="#3a1600" opacity=".75"/>
       <path d="M18 38q8-2 14 8 6-10 14-8-4 14-14 16-10-2-14-16z" fill="#fff1e0"/>
       <circle cx="25" cy="31" r="2.7" fill="#2a1200"/><circle cx="39" cy="31" r="2.7" fill="#2a1200"/>
       <circle cx="25.9" cy="30" r=".9" fill="#fff"/><circle cx="39.9" cy="30" r=".9" fill="#fff"/>
       <ellipse cx="32" cy="46" rx="3.2" ry="2.3" fill="#2a1200"/>` },
    { id: "flamme", de: "Flamme", en: "Flame", svg:
      `<circle cx="32" cy="32" r="32" fill="#1c0d08"/>
       <circle cx="32" cy="40" r="22" fill="#ff6a2b" opacity=".18"/>
       <path d="M32 7c2 12 16 18 16 33a16 16 0 0 1-32 0c0-7 4-12 8-16 0 6 3 9 6 9-2-9-2-17 2-26z" fill="#ff7a24"/>
       <path d="M32 18c1 6 9 10 9 20H23c0-6 6-8 9-20z" fill="#ff9a35" opacity=".0"/><path d="M32 30c1 8 8 10 8 17a8 8 0 0 1-16 0c0-5 5-7 8-17z" fill="#ffe28a"/>` },
    { id: "kristall", de: "Kristall", en: "Crystal", svg:
      `<circle cx="32" cy="32" r="32" fill="#111833"/>
       <circle cx="32" cy="32" r="20" fill="#5aa9ff" opacity=".16"/>
       <path d="M32 7 18 22l14 8z" fill="#9fd0ff"/><path d="M32 7l14 15-14 8z" fill="#5aa9ff"/>
       <path d="M18 22l14 8-10 20z" fill="#7a6bff"/><path d="M46 22 32 30l10 20z" fill="#4a54d8"/>
       <path d="M32 30 22 50l10 8 10-8z" fill="#a78bff"/>
       <path d="M27 17l3-4" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>` },
    { id: "sieben", de: "Glückssieben", en: "Lucky Seven", svg:
      `<circle cx="32" cy="32" r="32" fill="#4a0b18"/>
       <circle cx="32" cy="32" r="25" fill="none" stroke="#ffcf5a" stroke-width="3"/>
       <path d="M19 18h27v5L34 47h-8l11-23H19z" fill="#ffd24a" stroke="#a8740a" stroke-width="1.5" stroke-linejoin="round"/>
       <path d="M50 12l1.5 3.5L55 17l-3.5 1.5L50 22l-1.5-3.5L45 17l3.5-1.5z" fill="#fff3b0"/>` },
    { id: "ameise", de: "Ameise", en: "Ant", svg:
      `<circle cx="32" cy="32" r="32" fill="#14301f"/>
       <g stroke="#5a2410" stroke-width="2.2" stroke-linecap="round" fill="none">
         <path d="M28 29 15 22M28 32 13 34M28 36 17 47M36 29l13-7M36 32l15 2M36 36l11 11M30 15l-6-8M34 15l6-8"/></g>
       <ellipse cx="32" cy="46" rx="8.5" ry="10.5" fill="#8b3a1a"/>
       <ellipse cx="32" cy="31" rx="5.5" ry="6.5" fill="#a64a22"/>
       <circle cx="32" cy="20" r="6.5" fill="#b9562a"/>
       <circle cx="29.5" cy="19" r="1.6" fill="#fff"/><circle cx="34.5" cy="19" r="1.6" fill="#fff"/>
       <circle cx="29.7" cy="19.2" r=".7" fill="#1a0a04"/><circle cx="34.3" cy="19.2" r=".7" fill="#1a0a04"/>` },
    { id: "mond", de: "Mondnacht", en: "Moon night", preis: 1000, svg:
      `<circle cx="32" cy="32" r="32" fill="#0d1230"/>
       <path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#f3e7b0"/>
       <circle cx="26" cy="30" r="3" fill="#d8c880" opacity=".7"/><circle cx="33" cy="42" r="2" fill="#d8c880" opacity=".7"/>
       <path d="M50 14l1.2 3 3 1.2-3 1.2L50 22l-1.2-3.6-3-1.2 3-1.2zM12 12l.9 2.2 2.2.9-2.2.9L12 18l-.9-2-2.2-.9 2.2-.9z" fill="#fff"/>` },
    { id: "pilz", de: "Pilz", en: "Mushroom", preis: 1000, svg:
      `<circle cx="32" cy="32" r="32" fill="#15301f"/>
       <path d="M25 38h14l2 14H23z" fill="#f3e3c6"/>
       <path d="M8 38C8 20 20 10 32 10s24 10 24 28z" fill="#e5484d"/>
       <circle cx="22" cy="26" r="4.5" fill="#fff"/><circle cx="38" cy="20" r="3.6" fill="#fff"/><circle cx="44" cy="31" r="3.2" fill="#fff"/><circle cx="30" cy="33" r="2.6" fill="#fff"/>
       <circle cx="28.5" cy="45" r="1.3" fill="#2a1a0a"/><circle cx="35.5" cy="45" r="1.3" fill="#2a1a0a"/>` },
    { id: "geist", de: "Geist", en: "Ghost", preis: 1200, svg:
      `<circle cx="32" cy="32" r="32" fill="#1b1535"/>
       <path d="M14 56V30a18 18 0 0 1 36 0v26l-6-5-6 5-6-5-6 5-6-5z" fill="#f1f4ff"/>
       <ellipse cx="25" cy="30" rx="3.2" ry="4.4" fill="#1b1535"/><ellipse cx="39" cy="30" rx="3.2" ry="4.4" fill="#1b1535"/>
       <ellipse cx="32" cy="41" rx="3" ry="3.6" fill="#1b1535"/><circle cx="22" cy="37" r="2.4" fill="#ffb3c8" opacity=".7"/><circle cx="42" cy="37" r="2.4" fill="#ffb3c8" opacity=".7"/>` },
    { id: "eule", de: "Eule", en: "Owl", preis: 1500, svg:
      `<circle cx="32" cy="32" r="32" fill="#1a1f3a"/>
       <path d="M13 11l10 8h18l10-8v20c0 14-8 24-19 24S13 45 13 31z" fill="#8a5a33"/>
       <ellipse cx="32" cy="44" rx="11" ry="9" fill="#dcb88e"/>
       <circle cx="24" cy="28" r="8.5" fill="#f6ead4"/><circle cx="40" cy="28" r="8.5" fill="#f6ead4"/>
       <circle cx="24" cy="28" r="5" fill="#ffc93a"/><circle cx="40" cy="28" r="5" fill="#ffc93a"/>
       <circle cx="24" cy="28" r="2.4" fill="#1a0f05"/><circle cx="40" cy="28" r="2.4" fill="#1a0f05"/>
       <path d="M29 34h6l-3 6z" fill="#ff8a1f"/>` },
    { id: "katze", de: "Katze", en: "Cat", preis: 1500, svg:
      `<circle cx="32" cy="32" r="32" fill="#2b2140"/>
       <path d="M11 9l13 11h16L53 9v24c0 12-9 20-21 20S11 45 11 33z" fill="#a4acbd"/>
       <path d="M15 14l7 7-7 4zM49 14l-7 7 7 4z" fill="#f2a6b8"/>
       <ellipse cx="24" cy="31" rx="3.4" ry="4.2" fill="#9be37a"/><ellipse cx="40" cy="31" rx="3.4" ry="4.2" fill="#9be37a"/>
       <ellipse cx="24" cy="31" rx="1.2" ry="3.6" fill="#111"/><ellipse cx="40" cy="31" rx="1.2" ry="3.6" fill="#111"/>
       <path d="M29.5 39h5l-2.5 3z" fill="#f2a6b8"/><path d="M32 42v2q-3 3-6 1M32 44q3 3 6 1" stroke="#555" stroke-width="1.4" fill="none" stroke-linecap="round"/>
       <path d="M8 37l11 2M8 42l11-1.5M56 37l-11 2M56 42l-11-1.5" stroke="#e8ecf6" stroke-width="1.3" stroke-linecap="round"/>` },
    { id: "roboter", de: "Roboter", en: "Robot", preis: 1800, svg:
      `<circle cx="32" cy="32" r="32" fill="#10202c"/>
       <path d="M32 6v8" stroke="#8fa6b8" stroke-width="2.4"/><circle cx="32" cy="6" r="3" fill="#ff5a4a"/>
       <rect x="12" y="14" width="40" height="34" rx="8" fill="#9db4c6"/><rect x="16" y="19" width="32" height="20" rx="5" fill="#122a3a"/>
       <circle cx="25" cy="29" r="4.4" fill="#4de1ff"/><circle cx="39" cy="29" r="4.4" fill="#4de1ff"/><circle cx="25" cy="29" r="1.6" fill="#fff"/><circle cx="39" cy="29" r="1.6" fill="#fff"/>
       <path d="M22 43h20" stroke="#586f82" stroke-width="2.4" stroke-dasharray="3 2.5"/><rect x="7" y="26" width="5" height="12" rx="2" fill="#6f8799"/><rect x="52" y="26" width="5" height="12" rx="2" fill="#6f8799"/>` },
    { id: "rakete", de: "Rakete", en: "Rocket", preis: 1800, svg:
      `<circle cx="32" cy="32" r="32" fill="#0c1030"/>
       <circle cx="12" cy="14" r="1.3" fill="#fff"/><circle cx="52" cy="20" r="1.6" fill="#fff"/><circle cx="48" cy="50" r="1.2" fill="#fff"/><circle cx="14" cy="46" r="1.4" fill="#fff"/>
       <path d="M32 6c9 7 11 20 8 32H24C21 26 23 13 32 6z" fill="#e9eef7"/>
       <path d="M24 30 14 42l10-3zM40 30l10 12-10-3z" fill="#e5484d"/><circle cx="32" cy="23" r="5" fill="#4dc3ff"/><circle cx="32" cy="23" r="5" fill="none" stroke="#9db4c6" stroke-width="1.6"/>
       <path d="M26 40h12l-6 16z" fill="#ff9a2b"/><path d="M29 40h6l-3 9z" fill="#ffe28a"/>` },
    { id: "wolf", de: "Wolf", en: "Wolf", preis: 2000, svg:
      `<circle cx="32" cy="32" r="32" fill="#18222e"/>
       <path d="M10 8l14 12h16L54 8l3 24c0 12-11 22-25 22S7 44 7 32z" fill="#7d8a9b"/>
       <path d="M14 14l6 7-7 4zM50 14l-6 7 7 4z" fill="#3b4552"/>
       <path d="M18 38c5-2 9 0 14 6 5-6 9-8 14-6-3 10-8 16-14 16s-11-6-14-16z" fill="#dfe6ee"/>
       <ellipse cx="24" cy="30" rx="3" ry="2.4" fill="#ffd54a"/><ellipse cx="40" cy="30" rx="3" ry="2.4" fill="#ffd54a"/><circle cx="24" cy="30" r="1.2" fill="#111"/><circle cx="40" cy="30" r="1.2" fill="#111"/>
       <path d="M29 44h6l-3 4z" fill="#1a1f27"/>` },
    { id: "schaedel", de: "Totenkopf", en: "Skull", preis: 2000, svg:
      `<circle cx="32" cy="32" r="32" fill="#1c1622"/>
       <path d="M12 30c0-12 9-20 20-20s20 8 20 20c0 7-3 11-8 14v8H20v-8c-5-3-8-7-8-14z" fill="#ece8dc"/>
       <ellipse cx="24" cy="31" rx="5.5" ry="6.2" fill="#1c1622"/><ellipse cx="40" cy="31" rx="5.5" ry="6.2" fill="#1c1622"/>
       <circle cx="24" cy="31" r="1.6" fill="#ff5a4a"/><circle cx="40" cy="31" r="1.6" fill="#ff5a4a"/>
       <path d="M32 38l-3 6h6z" fill="#1c1622"/><path d="M24 52v-5M29 52v-5M35 52v-5M40 52v-5" stroke="#1c1622" stroke-width="1.6"/>` },
    { id: "planet", de: "Ringplanet", en: "Ringed planet", preis: 2200, svg:
      `<circle cx="32" cy="32" r="32" fill="#0d1130"/>
       <circle cx="10" cy="12" r="1.2" fill="#fff"/><circle cx="54" cy="52" r="1.4" fill="#fff"/><circle cx="52" cy="10" r="1" fill="#fff"/>
       <circle cx="32" cy="32" r="15" fill="#ff9a4a"/><path d="M19 26c8 3 18 3 26-1M18 36c9 3 19 3 28-1" stroke="#d9672a" stroke-width="3" fill="none" opacity=".7"/>
       <ellipse cx="32" cy="34" rx="28" ry="8" fill="none" stroke="#ffe0a8" stroke-width="3" transform="rotate(-18 32 34)" stroke-dasharray="46 20"/>` },
    { id: "drache", de: "Drache", en: "Dragon", preis: 2500, svg:
      `<circle cx="32" cy="32" r="32" fill="#2a0f12"/>
       <path d="M16 6l8 14M48 6l-8 14" stroke="#e8d9b0" stroke-width="4" stroke-linecap="round"/>
       <path d="M11 24c0-8 9-12 21-12s21 4 21 12c0 10-4 14-6 22-2 6-8 10-15 10s-13-4-15-10c-2-8-6-12-6-22z" fill="#3fae5a"/>
       <path d="M22 44c3-4 17-4 20 0l-2 8H24z" fill="#8fe39a"/>
       <path d="M15 24l8 6-9 4zM49 24l-8 6 9 4z" fill="#2a7d41"/>
       <ellipse cx="25" cy="28" rx="3.6" ry="2.8" fill="#ffd54a"/><ellipse cx="39" cy="28" rx="3.6" ry="2.8" fill="#ffd54a"/><path d="M25 25.6v4.8M39 25.6v4.8" stroke="#111" stroke-width="1.6"/>
       <circle cx="29" cy="46" r="1.3" fill="#1d5a2d"/><circle cx="35" cy="46" r="1.3" fill="#1d5a2d"/>` },
    { id: "krone", de: "Goldkrone", en: "Gold crown", preis: 3000, svg:
      `<circle cx="32" cy="32" r="32" fill="#2a1250"/>
       <path d="M10 46 8 20l13 11 11-17 11 17 13-11-2 26z" fill="#ffc93a" stroke="#a8740a" stroke-width="1.6" stroke-linejoin="round"/>
       <rect x="10" y="46" width="44" height="7" rx="2" fill="#e0a519" stroke="#a8740a" stroke-width="1.4"/>
       <circle cx="32" cy="38" r="3.6" fill="#e5484d"/><circle cx="19" cy="41" r="2.4" fill="#4dc3ff"/><circle cx="45" cy="41" r="2.4" fill="#5bd17a"/>
       <circle cx="8" cy="20" r="2.4" fill="#fff3b0"/><circle cx="56" cy="20" r="2.4" fill="#fff3b0"/><circle cx="32" cy="14" r="2.4" fill="#fff3b0"/>` },
    { id: "flamme-an", de: "Lebendige Flamme", en: "Living flame", preis: 3500, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#1c0d08"/>
       <circle class="an-pulse" cx="32" cy="40" r="22" fill="#ff6a2b" opacity=".22"/>
       <path class="an-flk" d="M32 6c2 12 17 18 17 34a17 17 0 0 1-34 0c0-7 4-12 8-16 0 6 3 9 6 9-2-9-2-17 3-27z" fill="#ff7a24"/>
       <path class="an-flk2" d="M32 28c1 8 9 10 9 18a9 9 0 0 1-18 0c0-5 5-8 9-18z" fill="#ffe28a"/>
       <circle class="an-up" cx="22" cy="30" r="1.6" fill="#ffd27a"/><circle class="an-up d2" cx="44" cy="34" r="1.3" fill="#ffd27a"/><circle class="an-up d3" cx="38" cy="22" r="1.2" fill="#fff0b0"/>` },
    { id: "eule-an", de: "Blinzelnde Eule", en: "Blinking owl", preis: 3500, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#1a1f3a"/>
       <circle cx="12" cy="14" r="1.2" fill="#fff" class="an-twk"/><circle cx="54" cy="12" r="1.2" fill="#fff" class="an-twk d2"/><circle cx="52" cy="50" r="1" fill="#fff" class="an-twk d3"/>
       <path d="M13 11l10 8h18l10-8v20c0 14-8 24-19 24S13 45 13 31z" fill="#8a5a33"/>
       <ellipse cx="32" cy="44" rx="11" ry="9" fill="#dcb88e"/>
       <circle cx="24" cy="28" r="8.5" fill="#f6ead4"/><circle cx="40" cy="28" r="8.5" fill="#f6ead4"/>
       <g class="an-blink"><circle cx="24" cy="28" r="5" fill="#ffc93a"/><circle cx="24" cy="28" r="2.4" fill="#1a0f05"/></g>
       <g class="an-blink"><circle cx="40" cy="28" r="5" fill="#ffc93a"/><circle cx="40" cy="28" r="2.4" fill="#1a0f05"/></g>
       <path d="M29 34h6l-3 6z" fill="#ff8a1f"/>` },
    { id: "geist-an", de: "Schwebender Geist", en: "Floating ghost", preis: 4000, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#1b1535"/>
       <ellipse class="an-shadow" cx="32" cy="58" rx="12" ry="2.4" fill="#000" opacity=".35"/>
       <g class="an-bob"><path d="M14 54V30a18 18 0 0 1 36 0v24l-6-5-6 5-6-5-6 5-6-5z" fill="#f1f4ff"/>
       <g class="an-blink"><ellipse cx="25" cy="30" rx="3.2" ry="4.4" fill="#1b1535"/><ellipse cx="39" cy="30" rx="3.2" ry="4.4" fill="#1b1535"/></g>
       <ellipse cx="32" cy="41" rx="3" ry="3.6" fill="#1b1535"/><circle cx="22" cy="37" r="2.4" fill="#ffb3c8" opacity=".7"/><circle cx="42" cy="37" r="2.4" fill="#ffb3c8" opacity=".7"/></g>` },
    { id: "kristall-an", de: "Funkelkristall", en: "Sparkle crystal", preis: 4500, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#111833"/>
       <circle class="an-pulse" cx="32" cy="32" r="22" fill="#5aa9ff" opacity=".2"/>
       <g class="an-bob"><path d="M32 7 18 22l14 8z" fill="#9fd0ff"/><path d="M32 7l14 15-14 8z" fill="#5aa9ff"/>
       <path d="M18 22l14 8-10 20z" fill="#7a6bff"/><path d="M46 22 32 30l10 20z" fill="#4a54d8"/>
       <path d="M32 30 22 50l10 8 10-8z" fill="#a78bff"/></g>
       <path class="an-twk" d="M12 14l1.6 4.2 4.2 1.6-4.2 1.6L12 26l-1.6-4.6L6 19.8l4.4-1.6z" fill="#fff"/>
       <path class="an-twk d2" d="M52 40l1.3 3.4 3.4 1.3-3.4 1.3L52 49l-1.3-3-3.4-1.3 3.4-1.3z" fill="#fff"/>
       <path class="an-twk d3" d="M50 12l1 2.6 2.6 1-2.6 1L50 19l-1-2.4-2.6-1 2.6-1z" fill="#cfe6ff"/>` },
    { id: "planet-an", de: "Kreisender Mond", en: "Orbiting moon", preis: 5000, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#0d1130"/>
       <circle cx="10" cy="12" r="1.2" fill="#fff" class="an-twk"/><circle cx="54" cy="52" r="1.4" fill="#fff" class="an-twk d2"/><circle cx="52" cy="10" r="1" fill="#fff" class="an-twk d3"/>
       <circle cx="32" cy="32" r="14" fill="#ff9a4a"/><path d="M19 27c8 3 17 3 25-1M18 37c9 3 19 3 28-1" stroke="#d9672a" stroke-width="3" fill="none" opacity=".7"/>
       <g class="an-orbit"><circle cx="32" cy="6" r="4.2" fill="#e8ecf6"/><circle cx="33.4" cy="5" r="1.2" fill="#b8c0d2"/></g>` },
    { id: "mond-an", de: "Sternenhimmel", en: "Starry sky", preis: 3000, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#0d1230"/>
       <g class="an-bob"><path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#f3e7b0"/><circle cx="26" cy="30" r="3" fill="#d8c880" opacity=".7"/><circle cx="33" cy="42" r="2" fill="#d8c880" opacity=".7"/></g>
       <path class="an-twk" d="M50 14l1.2 3 3 1.2-3 1.2L50 22l-1.2-3.6-3-1.2 3-1.2z" fill="#fff"/><path class="an-twk d2" d="M12 12l.9 2.2 2.2.9-2.2.9L12 18l-.9-2-2.2-.9 2.2-.9z" fill="#fff"/>
       <circle class="an-twk d3" cx="54" cy="40" r="1.3" fill="#fff"/><circle class="an-twk" cx="10" cy="46" r="1.1" fill="#fff"/><circle class="an-twk d2" cx="22" cy="54" r="1" fill="#fff"/>` },
    { id: "drache-an", de: "Feuerdrache", en: "Fire dragon", preis: 6000, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#2a0f12"/>
       <path d="M16 6l8 14M48 6l-8 14" stroke="#e8d9b0" stroke-width="4" stroke-linecap="round"/>
       <path d="M11 24c0-8 9-12 21-12s21 4 21 12c0 10-4 14-6 22-2 6-8 10-15 10s-13-4-15-10c-2-8-6-12-6-22z" fill="#3fae5a"/>
       <path d="M22 44c3-4 17-4 20 0l-2 8H24z" fill="#8fe39a"/>
       <path d="M15 24l8 6-9 4zM49 24l-8 6 9 4z" fill="#2a7d41"/>
       <g class="an-glow"><ellipse cx="25" cy="28" rx="3.6" ry="2.8" fill="#ffd54a"/><ellipse cx="39" cy="28" rx="3.6" ry="2.8" fill="#ffd54a"/></g><path d="M25 25.6v4.8M39 25.6v4.8" stroke="#111" stroke-width="1.6"/>
       <circle cx="29" cy="46" r="1.3" fill="#1d5a2d"/><circle cx="35" cy="46" r="1.3" fill="#1d5a2d"/>
       <circle class="an-up" cx="28" cy="43" r="2.4" fill="#cfd6df" opacity=".8"/><circle class="an-up d2" cx="36" cy="43" r="2.4" fill="#cfd6df" opacity=".8"/>` },
    { id: "sieben-an", de: "Jackpot-Sieben", en: "Jackpot seven", preis: 6000, anim: 1, svg:
      `<circle cx="32" cy="32" r="32" fill="#4a0b18"/>
       <g class="an-spin"><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6" stroke="#ffcf5a" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></g>
       <circle cx="32" cy="32" r="25" fill="none" stroke="#ffcf5a" stroke-width="3"/>
       <g class="an-pop"><path d="M19 18h27v5L34 47h-8l11-23H19z" fill="#ffd24a" stroke="#a8740a" stroke-width="1.5" stroke-linejoin="round"/></g>
       <path class="an-twk" d="M50 12l1.5 3.5L55 17l-3.5 1.5L50 22l-1.5-3.5L45 17l3.5-1.5z" fill="#fff3b0"/><path class="an-twk d2" d="M12 46l1.1 2.6 2.6 1.1-2.6 1.1L12 54l-1.1-2.6-2.6-1.1 2.6-1.1z" fill="#fff3b0"/>` },
  ];
  const avById = id => AVATARS.find(a => a.id === id);
  /* Käufliche Profilbilder (mit preis) kommen aus dem Glut-Shop; nur besessene tauchen in der Auswahl auf */
  const avBesitz = a => { if (!a || !a.preis) return true; try { return ((JSON.parse(localStorage.getItem("glutwerk-shop") || "{}") || {}).own || []).includes("a-" + a.id); } catch (e) { return false; } };
  const avFrei = () => AVATARS.filter(a => !a.preis);
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  /* Wer schon einen Namen, aber noch kein Bild gewählt hat, bekommt eines passend zum Namen */
  function getAvatar() {
    const a = store(AV_KEY);
    if (avById(a)) return a;
    return avFrei()[hash(getName() || "glutwerk") % avFrei().length].id;
  }
  function setAvatar(id) { if (avById(id) && avBesitz(avById(id))) store(AV_KEY, id); }
  function avatarHTML(id, size, cls) {
    const a = avById(id || getAvatar()) || AVATARS[0];
    if (a.anim) addCss();
    return `<span class="gw-av ${cls || ""}" style="width:${size || 32}px;height:${size || 32}px" title="${a[window.EN ? "en" : "de"]}"><svg viewBox="0 0 64 64" aria-hidden="true">${a.svg}</svg></span>`;
  }

  /* ---------- Auswahl-Raster (auch im Namens-Fenster der Spieleseite benutzt) ---------- */
  function picker(el, current, onChange) {
    let sel = avById(current) ? current : getAvatar();
    function draw() {
      el.innerHTML = AVATARS.filter(avBesitz).map(a => `<button type="button" class="gw-pick${a.id === sel ? " on" : ""}" data-id="${a.id}" aria-pressed="${a.id === sel}" aria-label="${a[window.EN ? "en" : "de"]}">${avatarHTML(a.id, 56)}<span>${a[window.EN ? "en" : "de"]}</span></button>`).join("");
    }
    el.classList.add("gw-picks");
    el.onclick = e => { const b = e.target.closest(".gw-pick"); if (!b) return; sel = b.dataset.id; draw(); try { const n = [...el.querySelectorAll(".gw-pick")].find(x => x.dataset.id === sel); if (n && e.detail === 0) n.focus({ preventScroll: true }); } catch (x) {} onChange && onChange(sel); };
    el.onkeydown = e => {
      const k = e.key; if (!/^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(k)) return;
      const bs = [...el.querySelectorAll(".gw-pick")], i = bs.indexOf(document.activeElement); if (i < 0) return;
      let cols = 1; while (cols < bs.length && bs[cols].offsetTop === bs[0].offsetTop) cols++;
      let n = i;
      if (k === "ArrowRight") n = i + 1; else if (k === "ArrowLeft") n = i - 1; else if (k === "ArrowDown") n = i + cols; else if (k === "ArrowUp") n = i - cols; else if (k === "Home") n = 0; else n = bs.length - 1;
      if (n < 0 || n >= bs.length) return;
      e.preventDefault(); bs[n].focus();
    };
    draw();
    return { get: () => sel };
  }

  const css = `
.gw-av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;flex-shrink:0;vertical-align:middle;background:#12151d}
.gw-av svg{width:100%;height:100%;display:block}
.gw-av svg [class^=an-],.gw-av svg [class*=" an-"]{transform-box:fill-box;transform-origin:center}
.an-flk{animation:anFlk 1.3s ease-in-out infinite;transform-origin:50% 100%!important}.an-flk2{animation:anFlk 0.9s ease-in-out infinite reverse;transform-origin:50% 100%!important}
@keyframes anFlk{0%,100%{transform:scale(1,1) skewX(0)}30%{transform:scale(.94,1.07) skewX(3deg)}65%{transform:scale(1.04,.95) skewX(-3deg)}}
.an-pulse{animation:anPulse 2.4s ease-in-out infinite}@keyframes anPulse{50%{transform:scale(1.18);opacity:.4}}
.an-up{animation:anUp 2.6s ease-out infinite}.an-up.d2{animation-delay:.9s}.an-up.d3{animation-delay:1.7s}@keyframes anUp{0%{transform:translateY(8px);opacity:0}25%{opacity:1}100%{transform:translateY(-14px);opacity:0}}
.an-blink{animation:anBlink 4.2s infinite;transform-origin:50% 50%!important}@keyframes anBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
.an-bob{animation:anBob 3s ease-in-out infinite}@keyframes anBob{50%{transform:translateY(-3px)}}
.an-shadow{animation:anSh 3s ease-in-out infinite}@keyframes anSh{50%{transform:scale(.8);opacity:.2}}
.an-twk{animation:anTwk 2.2s ease-in-out infinite}.an-twk.d2{animation-delay:.7s}.an-twk.d3{animation-delay:1.4s}@keyframes anTwk{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
.an-orbit{animation:anSpin 5s linear infinite;transform-origin:32px 32px!important;transform-box:view-box!important}
.an-spin{animation:anSpin 12s linear infinite;transform-origin:32px 32px!important;transform-box:view-box!important}@keyframes anSpin{to{transform:rotate(360deg)}}
.an-glow{animation:anGlow 2.2s ease-in-out infinite}@keyframes anGlow{50%{filter:brightness(1.7) drop-shadow(0 0 2px #ffb000)}}
.an-pop{animation:anPop 2.4s ease-in-out infinite}@keyframes anPop{0%,100%{transform:scale(1)}45%{transform:scale(1.1)}}
html.gw-calm .gw-av svg *{animation:none!important}
@media (prefers-reduced-motion:reduce){.gw-av svg *{animation:none!important}}
.gw-picks{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:4px 0 16px}
.gw-pick{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 2px 6px;border-radius:12px;background:rgba(255,255,255,.04);border:2px solid transparent;cursor:pointer;color:#8a93a8;font:600 11px Inter,system-ui,sans-serif;transition:transform .15s,border-color .15s,background .15s}
.gw-pick .gw-av{width:100%!important;height:auto!important;max-width:56px;aspect-ratio:1}
.gw-pick:hover{background:rgba(255,255,255,.08);transform:translateY(-2px)}
.gw-pick.on{border-color:#ff6a2b;background:rgba(255,106,43,.14);color:#ffb347;box-shadow:0 0 18px rgba(255,106,43,.3)}
.gw-wrap{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,4,8,.86);backdrop-filter:blur(6px);animation:gwFade .3s;overflow:auto}
@keyframes gwFade{from{opacity:0}}
.gw-box{width:min(480px,100%);padding:26px 24px 22px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;background:radial-gradient(circle at 50% 0%,rgba(255,106,43,.3),transparent 62%),linear-gradient(160deg,#1f140e,#12151d);border:1px solid rgba(255,106,43,.45);box-shadow:0 20px 60px rgba(0,0,0,.6),0 0 40px rgba(255,106,43,.18);animation:gwPop .45s cubic-bezier(.2,1.3,.4,1);margin:auto}
@keyframes gwPop{from{transform:scale(.88) translateY(18px);opacity:0}}
.gw-box h2{font-family:Rajdhani,sans-serif;font-size:32px;text-transform:uppercase;letter-spacing:1px;line-height:1;text-align:center}
.gw-box .gw-sub{color:#c3c9d6;font-size:14px;line-height:1.55;text-align:center;margin:8px 0 18px}
.gw-box h3{font-family:Rajdhani,sans-serif;font-size:15px;letter-spacing:1.5px;text-transform:uppercase;color:#ffb347;margin-bottom:6px}
.gw-in{width:100%;background:#0b0d12;border:1px solid #2a3040;border-radius:10px;padding:13px 14px;color:#e8ebf2;font:600 18px Inter,sans-serif;outline:none;margin-bottom:6px}
.gw-in:focus{border-color:#ff6a2b}
.gw-hint{font-size:12px;color:#8a93a8;margin-bottom:16px}
.gw-err{color:#ff8a8a;font-size:13px;min-height:0;margin:-8px 0 10px}
.gw-err:empty{display:none}
.gw-priv{font-size:12px;color:#8a93a8;margin-top:12px;line-height:1.5}
.gw-priv a{color:#ffb347}
.gw-go{display:block;width:100%;padding:13px;border-radius:10px;border:none;cursor:pointer;font-family:Rajdhani,sans-serif;font-weight:700;font-size:20px;letter-spacing:1px;text-transform:uppercase;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;box-shadow:0 4px 20px rgba(255,106,43,.4);transition:opacity .15s}
.gw-go:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}
.gw-inv{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:rgba(255,138,43,.14);border:1px solid rgba(255,138,43,.5);color:#ffe3c8;font-size:13.5px;line-height:1.45;text-align:center}
.gw-gift{margin-top:12px;text-align:center;font-size:12.5px;color:#ffcf9c}
@media (max-width:420px){.gw-box{padding:22px 16px 18px}.gw-box h2{font-size:27px}.gw-picks{gap:5px}.gw-pick{font-size:10px}}`;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function addCss() { if (document.getElementById("gwProfilCss")) return; const s = document.createElement("style"); s.id = "gwProfilCss"; s.textContent = css; document.head.appendChild(s); }

  /* ---------- Bereit-Meldung: Tagesbonus & Co. warten, bis es einen Namen gibt ---------- */
  const waiting = [];
  let ready = !!getName();
  /* Angemeldet auf mehreren Geräten (anmelden.js): erst den Stand vom Server holen, dann Tagesbonus & Co. Notfalls nach 3,5 s trotzdem weiter. */
  const angemeldet = ready && (() => { try { return !!JSON.parse(store("glutwerk-accsync-" + store("glutwerk-device"))).t; } catch (e) { return false; } })();
  if (angemeldet) { ready = false; const t = setInterval(() => { if (!window.__gwLoginFrage) { clearInterval(t); freigeben(); } }, 3500); }
  function freigeben() { if (!ready && getName()) finish(); }
  function onReady(fn) { if (ready) { try { fn(); } catch (e) { console.error(e); } } else waiting.push(fn); }
  function finish() {
    ready = true;
    waiting.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
    try { window.dispatchEvent(new CustomEvent("glutwerk-profil")); } catch (e) {}
  }

  /* Tastatur: Tab bleibt im Fenster, Fenster hat einen Namen für Screenreader, Fokus kehrt zurück (optional Esc) */
  function fangen(w, name, esc) {
    const vorher = document.activeElement;
    w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", name);
    const h = e => {
      if (!document.body.contains(w)) { document.removeEventListener("keydown", h, true); try { if (vorher && vorher.focus && document.contains(vorher) && vorher !== document.body) vorher.focus({ preventScroll: true }); } catch (x) {} return; }
      if (e.key === "Escape" && esc) { e.preventDefault(); esc(); return; }
      if (e.key !== "Tab") return;
      const f = [...w.querySelectorAll("button, input, a[href], [tabindex='0']")].filter(x => !x.disabled && x.getClientRects().length > 0);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (!w.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", h, true);
  }

  /* ---------- Willkommens-Fenster (nur beim allerersten Besuch, nicht wegklickbar) ---------- */
  function willkommen() {
    addCss();
    const w = document.createElement("div");
    w.className = "gw-wrap";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    const inv = window.glutwerkEinladung;
    const invHtml = inv ? `<div class="gw-inv">🔗 ${inv.von ? "<b>" + esc(inv.von) + "</b> " : ""}${L("lädt dich zu einer Runde ein. Such dir kurz Bild und Namen aus, dann geht es direkt los.", "invites you to a game. Pick a picture and a name, then you'll jump right in.")}</div>` : "";
    w.innerHTML = `<div class="gw-box">
      ${invHtml}
      <h2>${L("Willkommen bei Glutwerk!", "Welcome to Glutwerk!")}</h2>
      <div class="gw-sub">${L("Hier findest du Foxys Browser-Spiele. Alles ohne Anmeldung, dein Fortschritt bleibt auf deinem Gerät. Such dir erst ein Profilbild und einen Namen aus.", "Here you'll find Foxy's browser games. No sign-up needed, your progress stays on your device. First pick a profile picture and a name.")}</div>
      <h3>${L("1 · Profilbild", "1 · Profile picture")}</h3>
      <div id="gwPicks"></div>
      <h3>${L("2 · Dein Name", "2 · Your name")}</h3>
      <input class="gw-in" id="gwName" maxlength="20" autocomplete="off" spellcheck="false" placeholder="${L("z. B. Foxy", "e.g. Foxy")}">
      <div class="gw-hint">${L("Maximal 20 Zeichen. Jeder Name kann nur einmal vergeben werden. Der Name gilt automatisch in allen Spielen und lässt sich später oben ändern.", "Up to 20 characters. Each name can only be used once. The name is used in every game automatically and can be changed later at the top.")}</div>
      <div class="gw-err" id="gwErr" role="alert"></div>
      <button class="gw-go" id="gwGo" disabled>${L("Los geht's!", "Let's go!")}</button>
      <div class="gw-priv">${L("Dein Name und dein Fortschritt werden gespeichert. ", "Your name and progress are saved. ")}<a href="${BASE}datenschutz/" target="_blank" rel="noopener">${L("Was genau gespeichert wird", "What exactly is saved")}</a></div>
      <div class="gw-gift">🎁 ${L("Zum Start schenken wir dir Glut für deine ersten Kartenpacks.", "To start you off, here's some Glut for your first card packs.")}</div>
    </div>`;
    document.body.appendChild(w);
    fangen(w, L("Willkommen bei Glutwerk", "Welcome to Glutwerk"));
    const pk = picker(w.querySelector("#gwPicks"), avFrei()[Math.floor(Math.random() * avFrei().length)].id);
    const input = w.querySelector("#gwName"), go = w.querySelector("#gwGo");
    const err = w.querySelector("#gwErr");
    input.addEventListener("input", () => { go.disabled = !cleanName(input.value); err.textContent = ""; });
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !go.disabled) go.click(); });
    go.onclick = async () => {
      const n = cleanName(input.value);
      if (!n) { input.focus(); return; }
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(go, L("Prüfe …", "Checking …")) : (go.disabled = true, () => { go.disabled = false; });
      const bad = await pruefeName(n);
      zurueck();
      if (bad) { err.textContent = nameMsg(bad); input.focus(); return; }
      setName(n); setAvatar(pk.get());
      w.remove();
      finish();
    };
    setTimeout(() => input.focus({ preventScroll: true }), 80);
  }

  window.GlutwerkProfil = { base: BASE, checkName, pruefeName, nameFrei, nameMsg, NAME_KEYS, NAME_JSON_KEYS, AVATARS, getName, setName, cleanName, getAvatar, setAvatar, avatarHTML, picker, onReady, addCss, fangen, freigeben, get ready() { return ready; } };

  if (!ready && !angemeldet) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", willkommen);
    else willkommen();
  } else if (!avById(store(AV_KEY))) {
    /* Bestehende Nutzer: Bild passend zum Namen festlegen, damit es überall gleich bleibt */
    setAvatar(getAvatar());
  }
})();
