// Poses y clips de animación: cada pose es un vector de canales; los clips interpolan con curvas monótonas (PCHIP)
export const SCHEMA = [
  ['hip', 3, 0], ['hr', 3, 1], ['to', 3, 1], ['hd', 3, 1],
  ['fl', 5, 2], ['fr', 5, 2],            // x, y, z, inclinación°, giro°
  ['g', 3, 0], ['d', 3, 0], ['e', 3, 0], // empuñadura (relativa al centro de hombros), dirección de la hoja, filo
  ['lh', 3, 0], ['lw', 1, 0],            // mano izquierda libre, peso de la izquierda sobre el arma
  ['rh', 3, 0], ['rw', 1, 0],            // mano derecha libre, peso de la derecha sobre el arma
  ['el', 2, 0], ['kn', 2, 0],            // apertura de codos (izq, der) y rodillas
  ['sh', 1, 0],                          // 1 = arma en la vaina / en la espalda
  ['b', 3, 0], ['bd', 3, 0], ['bw', 1, 0], // campana: posición, dirección, peso (0 = en la espalda)
  ['x', 1, 0]                            // canal extra (brillo, etc.)
];
export const OFF = {}; let n = 0; const DEG = [];
for (const [k, c, t] of SCHEMA) { OFF[k] = n; for (let i = 0; i < c; i++) DEG.push(t === 1 || (t === 2 && i > 2) ? Math.PI / 180 : 1); n += c; }
export const N = n;
const LEN = Object.fromEntries(SCHEMA.map(s => [s[0], s[1]]));

export function toVec(key, base) {
  const v = base ? Float32Array.from(base) : new Float32Array(N);
  for (const k in key) {
    if (!(k in OFF)) continue; const o = OFF[k], a = key[k];
    if (typeof a === 'number') v[o] = a * DEG[o]; else for (let i = 0; i < a.length && i < LEN[k]; i++) if (a[i] != null) v[o + i] = a[i] * DEG[o + i];
  }
  return v;
}
export class Clip {
  // keys: [{t, ...canales}], cada clave hereda de la anterior
  constructor(name, base, keys, opt = {}) {
    this.name = name; this.opt = opt; this.loop = !!opt.loop; const K = keys.length;
    this.t = new Float32Array(K); this.v = []; let p = base;
    keys.forEach((k, i) => { this.t[i] = k.t; p = toVec(k, p); this.v.push(p); });
    this.dur = this.t[K - 1]; this.m = this.v.map(() => new Float32Array(N));
    for (let c = 0; c < N; c++) {
      for (let i = 0; i < K; i++) {
        if (K < 2) break;
        const L = i > 0 ? i - 1 : (this.loop ? K - 2 : -1), R = i < K - 1 ? i + 1 : (this.loop ? 1 : -1);
        if (L < 0 || R < 0) { this.m[i][c] = 0; continue; }
        const h0 = i > 0 ? this.t[i] - this.t[i - 1] : this.t[K - 1] - this.t[K - 2], h1 = i < K - 1 ? this.t[i + 1] - this.t[i] : this.t[1] - this.t[0];
        const d0 = (this.v[i][c] - this.v[L][c]) / h0, d1 = (this.v[R][c] - this.v[i][c]) / h1;
        if (d0 * d1 <= 0) this.m[i][c] = 0; else { const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; this.m[i][c] = (w1 + w2) / (w1 / d0 + w2 / d1); }
      }
    }
  }
  sample(t, out) {
    const T = this.t, K = T.length; if (this.loop) t = ((t % this.dur) + this.dur) % this.dur;
    if (K < 2 || t <= T[0]) { out.set(this.v[0]); return out; } if (t >= T[K - 1]) { out.set(this.v[K - 1]); return out; }
    let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], s = (t - T[i]) / h, s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * h, c = -2 * s3 + 3 * s2, d = (s3 - s2) * h;
    const v0 = this.v[i], v1 = this.v[i + 1], m0 = this.m[i], m1 = this.m[i + 1];
    for (let k = 0; k < N; k++) out[k] = a * v0[k] + b * m0[k] + c * v1[k] + d * m1[k];
    return out;
  }
}
export const lerpPose = (a, b, t, out) => { for (let i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };

// Mezcla por inercia: al cambiar de clip se guarda la diferencia y se disuelve
export class Blender {
  constructor() { this.off = new Float32Array(N); this.t = 1; this.d = 0; this.last = new Float32Array(N); this.has = false; }
  start(next, d) { if (this.has) for (let i = 0; i < N; i++) this.off[i] = this.last[i] - next[i]; const w = Math.PI * 2; for (const o of [OFF.hr, OFF.hr + 1, OFF.fl + 4, OFF.fr + 4]) this.off[o] -= Math.round(this.off[o] / w) * w; this.t = 0; this.d = d; }
  apply(p, dt) {
    if (this.t < this.d) { this.t += dt; const s = Math.max(0, 1 - this.t / this.d), w = s * s * s * (s * (s * 6 - 15) + 10); for (let i = 0; i < N; i++) p[i] += this.off[i] * w; }
    this.last.set(p); this.has = true; return p;
  }
}
