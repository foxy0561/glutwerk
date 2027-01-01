// Geschichte: kurzes Intro, Mentorin Ahnin Brasa, Boss-Auftritte, Ende. Wenig Text, alles überspringbar.
import * as THREE from 'three';
import { getLang } from './i18n.js';
import { buildDragon } from './dragon.js';

const L = (o) => o[getLang()] || o.de;

export const INTRO = [
  { de: 'Einst hüteten vier Elementar-Siegel das schwebende Reich Nebelhorst.', en: 'Once, four elemental seals guarded the floating realm of Mistperch.', cam: [[90, 50, 90], [0, 5, 0]] },
  { de: 'Doch der Aschenkönig Vorrak stahl sie und gab sie seinen vier Wächtern.', en: 'But the Ash King Vorrak stole them and gave them to his four wardens.', cam: [[22, 9, 22], [0, 4, 0]] },
  { de: 'Ohne die Siegel verblassen Wald, Glut, Frost und Wolken.', en: 'Without the seals, forest, ember, frost and cloud are fading.', cam: [[46, 14, -6], [36, 3, -36]] },
  { de: 'Im letzten Glutnest schlüpft ein junger Drache …', en: 'In the last ember nest, a young dragon hatches …', cam: [[6, 5, 44], [0, 2, 36]] },
  { de: '… und Ahnin Brasa weiß: Du bist unsere Hoffnung.', en: '… and Elder Brasa knows: you are our hope.', cam: [[-1, 4, 39], [-7, 2, 32]] },
];
export const OUTRO = [
  { de: 'Vorrak ist gefallen. Die vier Siegel leuchten wieder.', en: 'Vorrak has fallen. The four seals shine again.', cam: [[30, 20, 30], [0, 6, 0]] },
  { de: 'Wald, Glut, Frost und Wolken erwachen zu neuem Leben.', en: 'Forest, ember, frost and cloud awaken to new life.', cam: [[90, 50, 90], [0, 5, 0]] },
  { de: 'Und Nebelhorst erzählt sich noch lange von seinem jungen Drachen.', en: 'And Mistperch will long tell tales of its young dragon.', cam: [[-1, 4, 39], [-7, 2, 32]] },
];

export const BOSS_TEXT = {
  hub:    { de: 'Du willst meine Siegel? Dann hol sie dir!', en: 'You want my seals? Come and take them!' },
  forest: { de: 'Kein Funke betritt meinen Wald!', en: 'No spark shall enter my forest!' },
  lava:   { de: 'Quaak! Ich schlucke dich samt Feuer!', en: 'Croak! I will swallow you, fire and all!' },
  ice:    { de: 'Unter dem Eis höre ich jeden Schritt …', en: 'Beneath the ice I hear every step …' },
  cloud:  { de: 'Fang mich doch, kleiner Funke!', en: 'Catch me if you can, little spark!' },
};
export const PHASE_TEXT = { de: 'Jetzt wird es ernst!', en: 'Now it gets serious!' };

// Mentorin: Tipp je nach Fortschritt, dazwischen Kampf-Tipps
export function mentorLine(save, n) {
  const s = save.sigils.length;
  const prog = save.victory ? { de: 'Nebelhorst ist frei. Danke, kleiner Held!', en: 'Mistperch is free. Thank you, little hero!' }
    : s === 0 ? { de: 'Folge dem Pfad zum grünen Portal. Der Moosflüsterwald ruft!', en: 'Follow the path to the green portal. Whispermoss Wood calls!' }
    : s === 1 ? { de: 'Mit Erd-Atem brichst du Panzer. Die Glutinsel wartet!', en: 'Earth breath breaks armour. Cinder Isle awaits!' }
    : s === 2 ? { de: 'Eis kühlt sogar Lava. Auf in die Frostkluft!', en: 'Ice cools even lava. On to Rime Chasm!' }
    : s === 3 ? { de: 'Der Sturmgreif lauert über den Wolken. Blitz trifft weit!', en: 'The Storm Gryph lurks above the clouds. Lightning reaches far!' }
    : { de: 'Alle Siegel! Vorrak erscheint im Steinkreis. Sei mutig!', en: 'All seals! Vorrak appears in the stone circle. Be brave!' };
  const tips = [
    { de: 'Tipp: Dreimal Krallen = Schwanzwirbel!', en: 'Tip: three claw hits = tail spin!' },
    { de: 'Tipp: Springen halten + Angriff = Aufwärtshieb. Dann in der Luft weiterschlagen!', en: 'Tip: hold jump + attack = uppercut. Keep hitting in the air!' },
    { de: 'Tipp: In der Luft Ducken + Angriff = Stampfer.', en: 'Tip: in the air, crouch + attack = ground pound.' },
    { de: 'Tipp: Rote Flächen am Boden? Schnell raus da!', en: 'Tip: red marks on the ground? Get out fast!' },
    { de: 'Tipp: 💨 kurz antippen = ausweichen. Im letzten Moment trifft dein nächster Hieb doppelt!', en: 'Tip: tap 💨 (Shift) to dodge. At the last moment, your next hit deals double damage!' },
    { de: 'Tipp: Schild oben? Von hinten angreifen oder mit dem Schwanzwirbel brechen!', en: 'Tip: shield up? Attack from behind or break it with the tail spin!' },
    { de: 'Tipp: Locke Stachler gegen Bäume und Felsen, dann sind sie benommen!', en: 'Tip: lure spikers into trees and rocks to daze them!' },
    { de: 'Tipp: Triff fest genug, dann fällt der angekündigte Schlag aus!', en: 'Tip: hit hard enough and the announced attack is cancelled!' },
    { de: 'Tipp: Bosse taumeln nach großen Sprüngen. Jetzt zuschlagen!', en: 'Tip: bosses stagger after big leaps. Strike then!' },
  ];
  return L(n % 2 === 0 ? prog : tips[(n >> 1) % tips.length]);
}

export function buildMentor() {
  const d = buildDragon({ body: '#8a8f98', accent: '#ffd23f', wing: '#5a5fe0', eye: '#ffd23f', breath: '#ffe14b', pattern: 'crest', horns: 'ram', wings: 'feather', tail: 'whip', eyes: 'sleepy' });
  d.group.scale.setScalar(1.9);
  return d;
}

// Zwischensequenz: Kamerafahrten + eine Zeile Text je Bild
export class Cutscene {
  constructor(el) { this.el = el; this.active = false; }
  play(lines, onDone) {
    this.lines = lines; this.i = -1; this.t = 0; this.onDone = onDone; this.active = true;
    this.el.classList.add('show');
    const skip = () => this.finish();
    this.el.onclick = skip; this.el.ontouchend = (e) => { e.preventDefault(); skip(); };
    this.next();
  }
  next() {
    this.i++; this.t = 0;
    if (this.i >= this.lines.length) return this.finish();
    const ln = this.lines[this.i];
    this.el.innerHTML = `<div class="line">${L(ln)}</div><div class="skip">⏭</div>`;
  }
  finish() {
    if (!this.active) return;
    this.active = false; this.el.classList.remove('show'); this.el.innerHTML = '';
    const f = this.onDone; this.onDone = null; f && f();
  }
  // gibt Kameraposition und Blickziel zurück
  update(dt, camera, anyKey) {
    if (!this.active) return false;
    if (anyKey && this.t > 0.6) { this.next(); if (!this.active) return false; }
    this.t += dt;
    if (this.t > 4.6) { this.next(); if (!this.active) return false; }
    const [p, look] = this.lines[this.i].cam, k = Math.min(1, this.t / 4.6);
    const from = new THREE.Vector3(...p), drift = new THREE.Vector3(-p[2], 0, p[0]).normalize().multiplyScalar(6);
    camera.position.copy(from).addScaledVector(drift, k - 0.5);
    camera.lookAt(look[0], look[1], look[2]);
    return true;
  }
}
