/* Glut am unteren Rand. Ruhig im Leerlauf, beim Download steigt mehr auf. */
import { ruhig } from "./kern";
let kraft = 0.25, ziel = 0.25;
export const glutKraft = (n: number): void => { ziel = n; };
export function funkenAn(c: HTMLCanvasElement): void {
  const x = c.getContext("2d")!; let b = 0, h = 0, t0 = 0;
  const p: { x: number; y: number; v: number; s: number; l: number; w: number }[] = [];
  const mass = () => { b = c.width = innerWidth; h = c.height = innerHeight; };
  mass(); addEventListener("resize", mass);
  const bild = (t: number) => {
    requestAnimationFrame(bild);
    if (document.hidden || t - t0 < 32) return;             // höchstens 30 Bilder pro Sekunde, das reicht dafür
    const dt = Math.min((t - t0) / 1000, 0.1); t0 = t;
    x.clearRect(0, 0, b, h);
    if (ruhig()) return;
    kraft += (ziel - kraft) * Math.min(1, dt * 2);
    if (p.length < 90 && Math.random() < kraft * dt * 60) p.push({ x: Math.random() * b, y: h + 6, v: 25 + Math.random() * 55 * (0.6 + kraft), s: 0.8 + Math.random() * 1.6, l: 1, w: Math.random() * 6.3 });
    x.globalCompositeOperation = "lighter";
    for (let i = p.length - 1; i >= 0; i--) {
      const f = p[i]; f.y -= f.v * dt; f.l -= dt * (0.16 + 0.1 * (1 - kraft)); f.w += dt * 2; f.x += Math.sin(f.w) * 12 * dt;
      if (f.l <= 0) { p.splice(i, 1); continue; }
      x.fillStyle = `rgba(255,${(110 + 90 * f.l) | 0},${(40 * f.l) | 0},${f.l * 0.8})`;
      x.beginPath(); x.arc(f.x, f.y, f.s, 0, 6.3); x.fill();
    }
  };
  requestAnimationFrame(bild);
}
