/* =========================================================
   KRIMINACHT · Grafik (Porträts und Möbel als SVG)
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Porträts ---------- */
  function haar(p) {
    const h = p.hair;
    switch (p.hs) {
      case "kurz": return { vorne: `<path d="M19.5 28 Q19 13 32 13.5 Q45 13 44.5 28 Q42 19.5 32 19 Q22 19.5 19.5 28Z" fill="${h}"/>`, hinten: "" };
      case "lang": return { hinten: `<path d="M17.5 30 Q16.5 11 32 11.5 Q47.5 11 46.5 30 L48 46 Q41 43 39 36 L25 36 Q23 43 16 46Z" fill="${h}"/>`, vorne: `<path d="M20 26 Q22 14 32 14 Q42 14 44 26 Q39 18 33 20 Q27 17 20 26Z" fill="${h}"/>` };
      case "dutt": return { hinten: `<circle cx="32" cy="12.5" r="6.5" fill="${h}"/>`, vorne: `<path d="M19.5 28 Q19 14 32 14 Q45 14 44.5 28 Q43 21 32 20.5 Q21 21 19.5 28Z" fill="${h}"/>` };
      case "zopf": return { hinten: `<path d="M42 26 Q50 34 47 46 Q45 50 43 46 Q45 36 40 30Z" fill="${h}"/>`, vorne: `<path d="M19.5 28 Q19 13 32 13.5 Q45 13 44.5 28 Q40 18 30 20 Q24 21 19.5 28Z" fill="${h}"/>` };
      case "glatze": return { hinten: "", vorne: `<path d="M20 29 Q19.5 24 21.5 22 L22.5 29Z M44 29 Q44.5 24 42.5 22 L41.5 29Z" fill="${h}"/>` };
      case "stachel": return { hinten: "", vorne: `<path d="M19.5 28 L19 18 L23 20 L24 12 L28 17 L31 10 L34 16 L38 11 L39 18 L44 15 L44.5 28 Q41 20 32 20 Q23 20 19.5 28Z" fill="${h}"/>` };
    }
    return { hinten: "", vorne: "" };
  }
  function acc(p, a) {
    const h = p.hair;
    switch (a) {
      case "perlen": return `<g fill="#f4efe4">${[...Array(9)].map((_, i) => { const t = (i / 8) * Math.PI; return `<circle cx="${32 - Math.cos(t) * 8}" cy="${45 + Math.sin(t) * 3.4}" r="1.35"/>`; }).join("")}</g>`;
      case "fliege": return `<path d="M27 45 L32 47.5 L27 50Z M37 45 L32 47.5 L37 50Z" fill="#b31f2f"/><circle cx="32" cy="47.5" r="1.3" fill="#7a121c"/>`;
      case "schnurrbart": return `<path d="M26.5 34 Q29 32 32 33.5 Q35 32 37.5 34 Q35 36 32 34.8 Q29 36 26.5 34Z" fill="${h}"/>`;
      case "bart": return `<path d="M21 30 Q22 43 32 44 Q42 43 43 30 Q40 37 32 37.5 Q24 37 21 30Z" fill="${h}"/>`;
      case "kochmuetze": return `<g fill="#fbfaf6" stroke="#d9d2c3" stroke-width=".6"><rect x="22" y="12" width="20" height="7" rx="1.5"/><circle cx="25" cy="10" r="5"/><circle cx="32" cy="7.5" r="6"/><circle cx="39" cy="10" r="5"/></g>`;
      case "brille": return `<g fill="none" stroke="#1d1d1d" stroke-width="1.2"><circle cx="27.5" cy="29" r="3.4"/><circle cx="36.5" cy="29" r="3.4"/><path d="M30.9 29 L33.1 29"/></g>`;
      case "strohhut": return `<ellipse cx="32" cy="17.5" rx="18" ry="4.2" fill="#d9b25c"/><path d="M23 17.5 Q23 8 32 8 Q41 8 41 17.5Z" fill="#e8c46c"/><rect x="23" y="14" width="18" height="2.6" fill="#a8452f"/>`;
      case "zylinder": return `<rect x="22" y="15" width="20" height="3" rx="1" fill="#141418"/><rect x="24.5" y="3" width="15" height="13" fill="#1d1d24"/><rect x="24.5" y="12" width="15" height="2.2" fill="#7a1a2a"/>`;
      case "monokel": return `<circle cx="36.5" cy="29" r="3.6" fill="rgba(200,230,255,.25)" stroke="#d6aa3c" stroke-width="1.1"/><path d="M40 30.5 Q43 40 39 46" fill="none" stroke="#d6aa3c" stroke-width=".7"/>`;
      case "haube": return `<path d="M21 20 Q32 9 43 20 Q38 17 32 17 Q26 17 21 20Z" fill="#fbfaf6"/><path d="M21 20 Q22.5 18 24 20 Q25.5 18 27 20 Q28.5 18 30 20 Q31.5 18 33 20 Q34.5 18 36 20 Q37.5 18 39 20 Q40.5 18 42 20 L43 20" fill="none" stroke="#e3ddd0" stroke-width="1"/>`;
      case "muetze": return `<path d="M19.5 21 Q20 11 32 11 Q44 11 44.5 21Z" fill="#4c6a34"/><path d="M19 21 Q32 18 46 22 Q47 24 44 23.5 Q32 20.5 19 22.5Z" fill="#3a5528"/><path d="M38 12 L41 7 L42 12" fill="#b3402a"/>`;
      case "kapitaen": return `<path d="M19.5 20 Q20 9 32 9 Q44 9 44.5 20Z" fill="#f2f2f2"/><rect x="19.5" y="18" width="25" height="4" fill="#15223f"/><path d="M20 22 Q32 26 44 22 L44 24 Q32 28 20 24Z" fill="#0e1830"/><circle cx="32" cy="14.5" r="2.4" fill="#d6aa3c"/>`;
      case "barett": return `<ellipse cx="29" cy="15" rx="13.5" ry="5.5" fill="#b8283a" transform="rotate(-12 29 15)"/><circle cx="25" cy="10" r="1.6" fill="#b8283a"/>`;
      case "blume": return `<g transform="translate(43 19)"><circle r="2.4" cx="0" cy="-2.6" fill="#ff6a8a"/><circle r="2.4" cx="2.5" cy="0" fill="#ff6a8a"/><circle r="2.4" cx="0" cy="2.6" fill="#ff6a8a"/><circle r="2.4" cx="-2.5" cy="0" fill="#ff6a8a"/><circle r="1.6" fill="#ffd34d"/></g>`;
    }
    return "";
  }
  let uid = 0;
  function portrait(p, opt) {
    opt = opt || {};
    const id = "pc" + (uid++);
    const h = haar(p);
    const top = ["kochmuetze", "strohhut", "zylinder", "haube", "muetze", "kapitaen", "barett", "blume"];
    const face = (p.acc || []).filter(a => !top.includes(a) && a !== "perlen" && a !== "fliege");
    const hat = (p.acc || []).filter(a => top.includes(a));
    const neck = (p.acc || []).filter(a => a === "perlen" || a === "fliege");
    const dead = opt.tot;
    return `<svg viewBox="0 0 64 64" class="por${dead ? " tot" : ""}" aria-hidden="true">
      <defs><clipPath id="${id}"><circle cx="32" cy="32" r="31"/></clipPath>
      <radialGradient id="${id}g" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${p.bg}" stop-opacity="1"/><stop offset="1" stop-color="#0b0910"/></radialGradient></defs>
      <g clip-path="url(#${id})">
        <rect width="64" height="64" fill="url(#${id}g)"/>
        ${h.hinten}
        <path d="M9 66 Q11 47 32 45 Q53 47 55 66Z" fill="${p.cloth}"/>
        <path d="M27 40 L37 40 L36 46 Q32 48 28 46Z" fill="${p.skin}"/>
        <path d="M28 45 Q32 50 36 45" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
        ${neck.map(a => acc(p, a)).join("")}
        <ellipse cx="20.3" cy="30" rx="2" ry="3" fill="${p.skin}"/><ellipse cx="43.7" cy="30" rx="2" ry="3" fill="${p.skin}"/>
        <circle cx="32" cy="29" r="12.3" fill="${p.skin}"/>
        ${dead
          ? `<path d="M25.5 27 L29.5 31 M29.5 27 L25.5 31 M34.5 27 L38.5 31 M38.5 27 L34.5 31" stroke="#2a1f1a" stroke-width="1.5" stroke-linecap="round"/><path d="M28.5 36.5 Q32 35 35.5 36.5" fill="none" stroke="#5a3428" stroke-width="1.3" stroke-linecap="round"/>`
          : `<circle cx="27.5" cy="29.2" r="1.45" fill="#1f1712"/><circle cx="36.5" cy="29.2" r="1.45" fill="#1f1712"/><circle cx="27.9" cy="28.7" r=".45" fill="#fff"/><circle cx="36.9" cy="28.7" r=".45" fill="#fff"/>
             <path d="M25.3 25.4 Q27.5 24.4 29.6 25.3 M34.4 25.3 Q36.5 24.4 38.7 25.4" stroke="${p.hair === "#e8e8e8" || p.hair === "#d8d8d8" || p.hair === "#a7adb5" ? "#8a8a8a" : p.hair}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
             <circle cx="24.6" cy="33.2" r="2.4" fill="#ff8a8a" opacity=".22"/><circle cx="39.4" cy="33.2" r="2.4" fill="#ff8a8a" opacity=".22"/>
             <path d="M29.5 35.3 Q32 37.1 34.5 35.3" fill="none" stroke="#6a3a2c" stroke-width="1.2" stroke-linecap="round"/>`}
        ${h.vorne}
        ${face.map(a => acc(p, a)).join("")}
        ${hat.map(a => acc(p, a)).join("")}
      </g>
      <circle cx="32" cy="32" r="31" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
    </svg>`;
  }

  /* ---------- Möbel (von oben) ---------- */
  const M = {
    tisch: `<rect x="5" y="7" width="30" height="26" rx="4" fill="#7a4a26"/><rect x="5" y="7" width="30" height="26" rx="4" fill="url(#holz)" opacity=".5"/><rect x="7" y="9" width="26" height="22" rx="3" fill="none" stroke="#a8693a" stroke-width="1"/><circle cx="14" cy="16" r="3.4" fill="#ece6da"/><circle cx="26" cy="24" r="3.4" fill="#ece6da"/><circle cx="14" cy="16" r="1.6" fill="#c9b9a0"/><circle cx="26" cy="24" r="1.6" fill="#c9b9a0"/><rect x="24" y="12" width="1.6" height="6" rx=".8" fill="#e9d48a"/><circle cx="24.8" cy="11.5" r="1.3" fill="#ffcf6a"/>`,
    stuhl: `<rect x="11" y="9" width="18" height="5" rx="2" fill="#5a3418"/><rect x="11" y="13" width="18" height="16" rx="3" fill="#8a5428"/><rect x="13.5" y="15.5" width="13" height="11" rx="2" fill="#b0402f"/><rect x="13.5" y="15.5" width="13" height="11" rx="2" fill="none" stroke="#e27a5f" stroke-width=".6" stroke-dasharray="1.5 1.5"/>`,
    sessel: `<rect x="7" y="8" width="26" height="9" rx="4" fill="#6e1f2e"/><rect x="6" y="12" width="7" height="21" rx="3.5" fill="#7c2535"/><rect x="27" y="12" width="7" height="21" rx="3.5" fill="#7c2535"/><rect x="12" y="15" width="16" height="17" rx="4" fill="#a3344a"/><path d="M14 20 Q20 22 26 20" stroke="#c4566a" fill="none" stroke-width="1"/><circle cx="20" cy="25" r="1" fill="#6e1f2e"/>`,
    regal: `<rect x="4" y="6" width="32" height="28" rx="2" fill="#4a2c16"/><rect x="6" y="8" width="28" height="11" fill="#2a180c"/><rect x="6" y="21" width="28" height="11" fill="#2a180c"/>${[["#a33",7], ["#3a6aa8", 10], ["#d6aa3c", 13], ["#2e7d4f", 15.5], ["#7a3a8a", 18.5], ["#c4562a", 22], ["#ece6da", 25], ["#3a6aa8", 28], ["#a33", 30.5]].map(([c, x], i) => `<rect x="${x}" y="${i % 2 ? 9.5 : 8.5}" width="2.4" height="${i % 2 ? 9.5 : 10.5}" fill="${c}"/>`).join("")}${[["#2e7d4f", 7.5], ["#d6aa3c", 10.5], ["#a33", 13], ["#ece6da", 16], ["#3a6aa8", 18.5], ["#7a3a8a", 23], ["#c4562a", 26], ["#2e7d4f", 29]].map(([c, x], i) => `<rect x="${x}" y="${i % 2 ? 22.5 : 21.5}" width="2.4" height="${i % 2 ? 9.5 : 10.5}" fill="${c}"/>`).join("")}`,
    klavier: `<path d="M6 8 L34 8 L34 20 Q34 34 22 34 Q12 34 10 26 L6 26Z" fill="#151319"/><path d="M8 10 L32 10 L32 20 Q32 31 22 31.5 Q13 32 11.5 25 L8 25Z" fill="#26222c"/><rect x="6" y="5" width="28" height="4" fill="#efeae0"/>${[...Array(9)].map((_, i) => `<rect x="${8 + i * 3}" y="5" width="1.6" height="2.5" fill="#151319"/>`).join("")}<path d="M12 12 L30 26" stroke="#d6aa3c" stroke-width=".6" opacity=".6"/>`,
    bett: `<rect x="6" y="4" width="28" height="33" rx="3" fill="#5a3418"/><rect x="7.5" y="6" width="25" height="29" rx="2" fill="#eae4d8"/><rect x="9" y="7.5" width="10" height="6" rx="2.5" fill="#fff"/><rect x="21" y="7.5" width="10" height="6" rx="2.5" fill="#fff"/><rect x="7.5" y="16" width="25" height="19" rx="2" fill="#4a5ea8"/><path d="M7.5 19 L32.5 19" stroke="#6b80c8" stroke-width="1.5"/><path d="M12 24 l3 3 l3 -3 l3 3 l3 -3 l3 3" stroke="#8a9ad8" stroke-width=".8" fill="none"/>`,
    wanne: `<rect x="7" y="4" width="26" height="33" rx="11" fill="#f2f0ea"/><rect x="10" y="7" width="20" height="27" rx="9" fill="#7ec8e3"/><ellipse cx="17" cy="15" rx="3" ry="2" fill="#bfe8f5" opacity=".8"/><circle cx="24" cy="24" r="1.5" fill="#fff" opacity=".8"/><circle cx="20" cy="9" r="1.6" fill="#b8b4aa"/><circle cx="16" cy="27" r="2.2" fill="#ffd34d"/><circle cx="17.3" cy="26" r=".5" fill="#111"/>`,
    pflanze: `<circle cx="20" cy="20" r="9" fill="#8a4a2a"/><circle cx="20" cy="20" r="7" fill="#4a2a18"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="20" cy="9" rx="4" ry="9" fill="${a % 90 ? "#3f8a3a" : "#5aa84a"}" transform="rotate(${a} 20 20)"/>`).join("")}<circle cx="20" cy="20" r="3" fill="#2f6a2a"/>`,
    herd: `<rect x="5" y="5" width="30" height="30" rx="3" fill="#2a2a2e"/><rect x="5" y="30" width="30" height="5" rx="1" fill="#444"/>${[[13, 13], [27, 13], [13, 24], [27, 24]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="#111"/><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${i === 1 ? "#ff6a2b" : "#555"}" stroke-width="1.2"/>`).join("")}<circle cx="13" cy="13" r="4.5" fill="#7a7a80"/><rect x="16" y="12" width="8" height="2" fill="#5a5a60"/>`,
    schreibtisch: `<rect x="3" y="9" width="34" height="22" rx="2" fill="#5a3418"/><rect x="3" y="9" width="34" height="22" rx="2" fill="url(#holz)" opacity=".5"/><rect x="7" y="13" width="10" height="13" fill="#f2ead8" transform="rotate(-8 12 19)"/><path d="M9 16 h6 M9 18.5 h6 M9 21 h4" stroke="#8a8070" stroke-width=".7" transform="rotate(-8 12 19)"/><circle cx="29" cy="16" r="4.2" fill="#2e7d4f"/><circle cx="29" cy="16" r="2.4" fill="#ffe08a"/><rect x="20" y="22" width="9" height="1.4" rx=".7" fill="#1a1a1a" transform="rotate(25 24 23)"/>`,
    statue: `<rect x="7" y="7" width="26" height="26" rx="2" fill="#9a958c"/><rect x="9.5" y="9.5" width="21" height="21" rx="1" fill="#b8b2a8"/><circle cx="20" cy="18" r="6.5" fill="#d8d3ca"/><path d="M13 27 Q20 21 27 27Z" fill="#d8d3ca"/><circle cx="18" cy="16" r="2" fill="#eeeae2"/>`,
    fass: `<circle cx="20" cy="20" r="15" fill="#6a3a1c"/><circle cx="20" cy="20" r="15" fill="none" stroke="#3a3a3a" stroke-width="2.2"/><circle cx="20" cy="20" r="10.5" fill="none" stroke="#3a3a3a" stroke-width="1.6"/><circle cx="20" cy="20" r="6" fill="#8a4e26"/><circle cx="20" cy="20" r="1.6" fill="#2a1a0c"/>${[0, 60, 120].map(a => `<path d="M20 6 L20 34" stroke="#4a2810" stroke-width=".6" transform="rotate(${a} 20 20)"/>`).join("")}`,
    kamin: `<rect x="3" y="4" width="34" height="12" fill="#6a5a52"/><rect x="3" y="4" width="34" height="12" fill="url(#ziegel)"/><rect x="9" y="13" width="22" height="22" rx="2" fill="#1a1210"/><path d="M13 33 Q14 24 18 27 Q19 19 22 24 Q25 20 26 26 Q29 25 27 33Z" fill="#ff7a2b" class="flamme"/><path d="M16 33 Q17 27 20 29 Q22 25 24 30 Q25 31 24 33Z" fill="#ffd34d" class="flamme f2"/><rect x="3" y="34" width="34" height="3" fill="#4a3a32"/>`,
  };
  function moebel(kind) {
    if (!M[kind]) return "";
    return `<svg viewBox="0 0 40 40" class="moe moe-${kind}" aria-hidden="true">${M[kind]}</svg>`;
  }
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="holz" width="6" height="40" patternUnits="userSpaceOnUse"><path d="M0 0 L0 40 M3 0 Q4 20 3 40" stroke="#2a1608" stroke-width=".6" opacity=".6"/></pattern>
    <pattern id="ziegel" width="10" height="6" patternUnits="userSpaceOnUse"><path d="M0 0 H10 M0 3 H10 M5 0 V3 M0 3 V6 M10 3 V6" stroke="#3a2a24" stroke-width=".7"/></pattern>
  </defs></svg>`;

  window.KrimiGrafik = { portrait, moebel, DEFS };
})();
