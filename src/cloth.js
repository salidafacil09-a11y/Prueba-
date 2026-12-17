// Telas por integración de Verlet en el espacio del mundo, con cápsulas de colisión
import * as T from '../lib/three.module.min.js';
const v = new T.Vector3();
export class Cloth {
  // pins: fn(i, j, out) -> posición de reposo en el mundo; la fila 0 queda sujeta
  constructor(w, h, mat, o) {
    Object.assign(this, { w, h, stiff: 1, drag: .965, grav: -11, iters: 3, pinRows: 1, wind: 1, thick: .012 }, o); const n = w * h; this.n = n;
    this.x = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.links = []; this.first = true; this.acc = 0;
    const g = this.g = new T.BufferGeometry(); this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3); this.nor = new T.BufferAttribute(new Float32Array(n * 3), 3); this.pos.setUsage(T.DynamicDrawUsage); this.nor.setUsage(T.DynamicDrawUsage);
    const uv = [], col = [], ix = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / (w - 1), t = j / (h - 1); uv.push(u * (o.us || 1), t * (o.vs || 1)); const c = o.color ? o.color(u, t) : [1, 1, 1]; col.push(...c); if (i < w - 1 && j < h - 1) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }
  id(i, j) { return j * this.w + i; }
  reset() { this.first = true; }
  init() {
    const { w, h, x, o } = this; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { this.pins(i, j, v); const k = this.id(i, j) * 3; x[k] = o[k] = v.x; x[k + 1] = o[k + 1] = v.y; x[k + 2] = o[k + 2] = v.z; }
    if (!this.links.length) { const L = (a, b, s) => { const A = a * 3, B = b * 3; this.links.push(a, b, Math.hypot(x[A] - x[B], x[A + 1] - x[B + 1], x[A + 2] - x[B + 2]), s); }; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = this.id(i, j); if (j < h - 1) L(a, this.id(i, j + 1), 1); if (i < w - 1) L(a, this.id(i + 1, j), .9); if (i < w - 1 && j < h - 1) { L(a, this.id(i + 1, j + 1), .35); L(this.id(i + 1, j), this.id(i, j + 1), .35); } if (j < h - 2 && this.bend) L(a, this.id(i, j + 2), this.bend); } this.links = Float32Array.from(this.links); }
    this.first = false;
  }
  step(dt, caps, t, floor = 0) {
    if (this.first) this.init(); this.acc = Math.min(this.acc + dt, .05); const H = 1 / 60; let k = 0; while (this.acc >= H * .999 && k < 3) { this.sub(H, caps, t); this.acc -= H; k++; }
    const { w, h } = this, P = this.pos.array, N = this.nor.array, x = this.x; if (k === 0) this.pinNow(); P.set(x);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = this.id(Math.max(0, i - 1), j) * 3, b = this.id(Math.min(w - 1, i + 1), j) * 3, c = this.id(i, Math.max(0, j - 1)) * 3, d = this.id(i, Math.min(h - 1, j + 1)) * 3; const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[d] - x[c], vy = x[d + 1] - x[c + 1], vz = x[d + 2] - x[c + 2]; let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = Math.hypot(nx, ny, nz) || 1, q = this.id(i, j) * 3; N[q] = nx / l; N[q + 1] = ny / l; N[q + 2] = nz / l; }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  pinNow() { const x = this.x; for (let j = 0; j < this.pinRows; j++) for (let i = 0; i < this.w; i++) { this.pins(i, j, v); const k = this.id(i, j) * 3; x[k] = v.x; x[k + 1] = v.y; x[k + 2] = v.z; } }
  sub(H, caps, t) {
    const { x, o, n, w, links: L } = this, g = this.grav * H * H, dr = this.drag, pin = this.pinRows * w, W = this.wind;
    const wx = (Math.sin(t * 1.3) * .5 + Math.sin(t * 2.9 + 1) * .3) * W * H * H * 2.2, wz = (.35 + Math.sin(t * 1.7 + 2) * .5) * W * H * H * 2.0;
    for (let i = pin; i < n; i++) { const k = i * 3, f = 1 + .6 * Math.sin(i * .9 + t * 3.1); for (let c = 0; c < 3; c++) { const p = x[k + c]; let d = (p - o[k + c]) * dr; if (d > .35) d = .35; else if (d < -.35) d = -.35; o[k + c] = p; x[k + c] = p + d; } x[k] += wx * f; x[k + 1] += g; x[k + 2] += wz * f; }
    this.pinNow(); for (let i = 0; i < pin * 3; i++) o[i] = x[i];
    for (let it = 0; it < this.iters; it++) {
      for (let q = 0; q < L.length; q += 4) { const a = L[q], b = L[q + 1], A = a * 3, B = b * 3; const dx = x[B] - x[A], dy = x[B + 1] - x[A + 1], dz = x[B + 2] - x[A + 2], l = Math.hypot(dx, dy, dz) || 1e-6, f = (l - L[q + 2]) / l * L[q + 3] * (l < L[q + 2] ? .35 : 1), pa = a < pin, pb = b < pin; if (pa && pb) continue; const fa = pa ? 0 : pb ? 1 : .5, fb = pb ? 0 : pa ? 1 : .5; x[A] += dx * f * fa; x[A + 1] += dy * f * fa; x[A + 2] += dz * f * fa; x[B] -= dx * f * fb; x[B + 1] -= dy * f * fb; x[B + 2] -= dz * f * fb; }
      for (const c of caps) { const ax = c.a.x, ay = c.a.y, az = c.a.z, bx = c.b.x - ax, by = c.b.y - ay, bz = c.b.z - az, bb = bx * bx + by * by + bz * bz || 1e-6, r = c.r + this.thick; for (let i = pin; i < n; i++) { const k = i * 3, px = x[k] - ax, py = x[k + 1] - ay, pz = x[k + 2] - az; let s = (px * bx + py * by + pz * bz) / bb; s = s < 0 ? 0 : s > 1 ? 1 : s; const dx = px - bx * s, dy = py - by * s, dz = pz - bz * s, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-5, f = (r - d) / d; x[k] += dx * f; x[k + 1] += dy * f; x[k + 2] += dz * f; } } }
    }
    const fl = this.floorY || 0; for (let i = pin; i < n; i++) if (x[i * 3 + 1] < fl + .02) x[i * 3 + 1] = fl + .02;
  }
}
