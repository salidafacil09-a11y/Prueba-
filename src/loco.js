// Marcha procedural: los pies siguen la velocidad real, así no patinan
import { OFF, N } from './pose.js';
const o = OFF, S = Math.sin, C = Math.cos, PI2 = Math.PI * 2, R = Math.PI / 180;
export class Gait {
  constructor(K) { this.K = K; this.ph = 0; this.amt = 0; this.dx = 0; this.dz = 1; this.step = null; this.lastL = 0; this.lastR = 0; }
  // base: pose quieta (se modifica en sitio). vx, vz: velocidad local (izquierda +x, adelante +z)
  apply(p, vx, vz, dt, o2 = {}) {
    const K = this.K, sp = Math.hypot(vx, vz), tgt = Math.min(1, sp / (K.walk * .55)); this.amt += (tgt - this.amt) * Math.min(1, dt * 11);
    if (sp > .05) { const k = Math.min(1, dt * 12); this.dx += (vx / sp - this.dx) * k; this.dz += (vz / sp - this.dz) * k; const l = Math.hypot(this.dx, this.dz) || 1; this.dx /= l; this.dz /= l; }
    const A = this.amt; if (A < .002) { this.ph = 0; return; }
    const r = Math.min(1, Math.max(0, (sp - K.walk) / (K.run - K.walk))), sr = Math.min(1, Math.max(0, (sp - K.run) / (K.sprint - K.run)));
    const stride = (K.sWalk + (K.sRun - K.sWalk) * r + (K.sSprint - K.sRun) * sr), duty = .62 - .24 * r - .05 * sr; this.ph = (this.ph + dt * sp / stride) % 1;
    const half = Math.min(stride * duty * .5, K.maxHalf), lift = (K.lift * (.55 + .75 * r + .45 * sr)), dx = this.dx, dz = this.dz, cr = o2.crouch ? .6 : 1;
    const back = dz < -.35 ? -1 : 1, hy = Math.atan2(dx * back, Math.abs(dz) + .0001), hipYaw = Math.max(-.95, Math.min(.95, hy * .62)) * A;
    let contactL = 0, contactR = 0;
    for (const s of [1, -1]) {
      const f = s > 0 ? o.fl : o.fr; let q = (this.ph + (s > 0 ? 0 : .5)) % 1, a, y, pit;
      if (q < duty) { const t = q / duty; a = half * (1 - 2 * t); y = 0; pit = t > .55 ? (t - .55) / .45 : 0; pit = pit * pit * (38 + 22 * r) * R * back; if (t < .14) pit = -(1 - t / .14) * (14 + 4 * r) * R * back; if (pit < 0 && back < 0) pit = -pit; if (s > 0) contactL = 1; else contactR = 1; }
      else { const t = (q - duty) / (1 - duty), e = t * t * (3 - 2 * t); a = -half + 2 * half * (e * .85 + t * .15); y = lift * S(Math.PI * Math.pow(t, .82)) * (1 + .25 * r); pit = ((60 + 25 * r) * (1 - t) * (1 - t) - 16 * t) * R * back * (.5 + .5 * r + .3); if (back < 0) pit *= .5; }
      const w = K.width * (1 - .35 * r), x = s * w + dx * a * cr, z = dz * a * cr + .02 * r, cross = Math.abs(dx) > .5 ? -s * 0 : 0;
      p[f] += (x + cross - p[f]) * A; p[f + 1] += (y * cr - p[f + 1]) * A; p[f + 2] += (z - p[f + 2]) * A; p[f + 3] += (pit - p[f + 3]) * A; p[f + 4] += (hipYaw + s * .12 - p[f + 4]) * A;
    }
    const c2 = C(PI2 * 2 * (this.ph - duty * .5)), s1 = S(PI2 * (this.ph + .06)), run = r;
    p[o.hip + 1] += A * (-K.bob * (.6 + 1.5 * run) * (.5 + .5 * c2) - K.sink * run - .25 * K.sink * A);
    p[o.hip] += A * K.sway * C(PI2 * (this.ph - duty * .5)) * (1 - .5 * run) * 1; p[o.hip + 2] += A * .03 * run;
    const lean = (K.leanW + (K.leanR - K.leanW) * run + K.leanS * sr) * R; const tw = (o2.twist == null ? 1 : o2.twist);
    p[o.hr] += (lean * dz * .8 - p[o.hr] * .6) * A; p[o.hr + 2] += -lean * dx * .55 * A;
    const py = s1 * K.hipTw * (.6 + .7 * run) * R; const keep = p[o.hr + 1]; p[o.hr + 1] += (hipYaw + py * back - keep) * A * (o2.keep || .85);
    const undo = (keep - p[o.hr + 1]); p[o.to + 1] += undo * (o2.face == null ? .35 : o2.face) - py * back * 1.5 * A * tw; p[o.hd + 1] += undo * .3 + py * back * .7 * A;
    p[o.to] += (3 + 5 * run) * R * A + .03 * c2 * run * A; p[o.hd] -= lean * dz * .9 * A; p[o.to + 2] += s1 * 2.5 * R * A;
    if (o2.arms) { const m = A * (o2.arms), sw = s1 * back; // brazos: balanceo opuesto a las piernas
      const L = [.30 - .04 * run, -.44 + .10 * run + .10 * run * Math.max(0, -sw), .05 - sw * (.15 + .20 * run)], G = [-.31, -.47 + .03 * run, -.02 + sw * (.06 + .05 * run) - .04 * run], D = [-.24 + .02 * sw, -.16 - .04 * sw, -.95];
      if (o2.low) { D[0] = -.22; D[1] = -.42 + .05 * sw; D[2] = .88; G[2] = .14 + sw * .07; G[1] = -.49; }
      for (let i = 0; i < 3; i++) { p[o.lh + i] += (L[i] - p[o.lh + i]) * m * (o2.armL == null ? 1 : o2.armL); p[o.g + i] += (G[i] - p[o.g + i]) * m; p[o.d + i] += (D[i] - p[o.d + i]) * m; }
      const e = [-.1, -.95, .3]; for (let i = 0; i < 3; i++) p[o.e + i] += (e[i] - p[o.e + i]) * m; p[o.lw] *= 1 - m; p[o.el] += .25 * run * m;
    } else p[o.g + 1] += .012 * c2 * A;
    if (this.step) { if (contactL && !this.lastL && A > .4) this.step(1, sp); if (contactR && !this.lastR && A > .4) this.step(-1, sp); } this.lastL = contactL; this.lastR = contactR;
  }
}
