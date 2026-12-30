// Freie Sicht: Vor Bergen und schwebenden Inseln rückt die Kamera näher heran. Kleines (Bäume, Felsen,
// Säulen, Eiszapfen) wird zwischen Kamera und Drache durchsichtig, damit die Kamera nicht dauernd springt.
import * as THREE from 'three';

// Abstand Kamera–Drache; 0 = nichts ausblenden (Titel, Zwischenbilder, Weltflug)
export const sightDist = { value: 0 };

export function seeThrough(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSight = sightDist;
    sh.fragmentShader = 'uniform float uSight;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
       if (uSight > 0.0) {
         float hide = (1.0 - smoothstep(1.1, 2.2, length(vViewPosition.xy))) * (1.0 - smoothstep(uSight - 1.4, uSight - 0.6, vViewPosition.z));
         if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < hide * 0.92) discard;
       }`);
  };
  return mat;
}

const MIN = 1.2, STEP = 0.3, p = new THREE.Vector3(), dir = new THREE.Vector3();
// Wie weit reicht die freie Strecke von `from` nach `to`? (world.solidAt kennt Gelände und Inseln)
export function freeDist(world, from, to) {
  dir.copy(to).sub(from); const len = dir.length(); dir.divideScalar(len || 1);
  for (let d = STEP; d < len + STEP; d += STEP) {
    const k = Math.min(d, len); p.copy(from).addScaledVector(dir, k);
    if (world.solidAt(p.x, p.y, p.z, 0.3)) return Math.max(Math.min(MIN, len), k - STEP);
  }
  return len;
}
