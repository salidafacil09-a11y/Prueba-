// Esqueleto plano (todos los huesos en espacio del personaje) con cinemática inversa en brazos y piernas.
// Adelante = +Z, arriba = +Y, derecha del personaje = -X
import * as T from '../lib/three.module.min.js';
import { OFF } from './pose.js';
const V = () => new T.Vector3(), Q = () => new T.Quaternion();
const E = new T.Euler(0, 0, 0, 'YXZ'), UP = new T.Vector3(0, 1, 0);
const a = V(), b = V(), c = V(), m = new T.Matrix4(), X = V(), Y = V(), Z = V(), pole = V(), hinge = V(), q1 = Q(), q2 = Q();
export const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'weapon', 'extra'];
export const BI = Object.fromEntries(BONES.map((k, i) => [k, i]));

export class Rig {
  constructor(P) {
    this.P = P; this.root = new T.Group(); this.bones = {}; this.list = BONES.map(k => { const o = new T.Bone(); o.name = k; o.matrixAutoUpdate = false; this.root.add(o); this.bones[k] = o; return o; });
    this.shC = V(); this.grip = V(); this.wd = new T.Vector3(0, 1, 0); this.we = new T.Vector3(0, 0, 1); this.bell = V(); this.bellQ = Q(); this.look = { yaw: 0, pitch: 0 };
    this.groundAt = null; this.joints = {}; for (const k of ['hipL', 'hipR', 'kneeL', 'kneeR', 'ankL', 'ankR', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'neck', 'headTop']) this.joints[k] = V();
  }
  bind(pose) { this.solve(pose); this.bindInv = this.list.map(o => { o.updateMatrix(); return o.matrix.clone().invert(); }); this.skeleton = new T.Skeleton(this.list, this.bindInv); }
  seg(bone, from, to, h) { // Y = -dirección, X = bisagra
    Y.copy(from).sub(to).normalize(); X.copy(h).addScaledVector(Y, -h.dot(Y)).normalize(); Z.crossVectors(X, Y);
    bone.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z)); bone.position.copy(from);
  }
  ik(A, T_, l1, l2, p, mid, end) { // devuelve codo/rodilla en mid y extremo alcanzado en end
    a.copy(T_).sub(A); let d = a.length(); const mx = (l1 + l2) * .9985, mn = Math.abs(l1 - l2) * 1.05; if (d < 1e-4) { a.set(0, -1, 0); d = 1e-4; } a.multiplyScalar(1 / d);
    const D = Math.min(mx, Math.max(mn, d)), ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), x = l1 * ca, y = l1 * Math.sqrt(Math.max(0, 1 - ca * ca));
    b.copy(p).addScaledVector(a, -p.dot(a)); if (b.lengthSq() < 1e-5) b.set(0, 0, 1).addScaledVector(a, -a.z); b.normalize();
    hinge.copy(a).multiplyScalar(-1).cross(b).normalize(); mid.copy(A).addScaledVector(a, x).addScaledVector(b, y); end.copy(A).addScaledVector(a, D);
  }
  solve(p) {
    const P = this.P, B = this.bones, J = this.joints, o = OFF;
    // tronco
    const pel = B.pelvis; pel.position.set(p[o.hip], P.hipH + p[o.hip + 1], p[o.hip + 2]); E.set(p[o.hr], p[o.hr + 1], p[o.hr + 2]); pel.quaternion.setFromEuler(E);
    E.set(p[o.to] * .42, p[o.to + 1] * .42, p[o.to + 2] * .42); q1.setFromEuler(E); B.spine.quaternion.copy(pel.quaternion).multiply(q1); B.spine.position.copy(a.set(0, P.spineY, 0).applyQuaternion(pel.quaternion)).add(pel.position);
    E.set(p[o.to] * .58, p[o.to + 1] * .58, p[o.to + 2] * .58); q1.setFromEuler(E); B.chest.quaternion.copy(B.spine.quaternion).multiply(q1); B.chest.position.copy(a.set(0, P.chestY, 0).applyQuaternion(B.spine.quaternion)).add(B.spine.position);
    const ch = B.chest; this.shC.set(0, P.shY, P.shZ || 0).applyQuaternion(ch.quaternion).add(ch.position);
    // cabeza (parte relativa al pecho, parte al mundo del personaje para que mire al frente)
    B.neck.position.set(0, P.neckY, P.neckZ || 0).applyQuaternion(ch.quaternion).add(ch.position); J.neck.copy(B.neck.position);
    E.set(p[o.hd] * .4 + this.look.pitch * .4, p[o.hd + 1] * .4 + this.look.yaw * .45, p[o.hd + 2] * .4); B.neck.quaternion.copy(ch.quaternion).multiply(q1.setFromEuler(E));
    B.head.position.set(0, P.headY, P.headZ || 0).applyQuaternion(B.neck.quaternion).add(B.neck.position);
    E.set(p[o.hd] * .6 + this.look.pitch * .6, p[o.hd + 1] * .6 + this.look.yaw * .55, p[o.hd + 2] * .6); B.head.quaternion.copy(B.neck.quaternion).multiply(q1.setFromEuler(E));
    J.headTop.set(0, P.headTop, 0).applyQuaternion(B.head.quaternion).add(B.head.position);
    // arma
    const D = this.wd.set(p[o.d], p[o.d + 1], p[o.d + 2]); if (D.lengthSq() < 1e-4) D.set(0, 1, 0); D.normalize();
    const F = this.we.set(p[o.e], p[o.e + 1], p[o.e + 2]); F.addScaledVector(D, -F.dot(D)); if (F.lengthSq() < 1e-4) F.set(D.y, -D.x, .01).addScaledVector(D, -F.dot(D)); F.normalize();
    const W = B.weapon; W.position.set(p[o.g], p[o.g + 1], p[o.g + 2]).add(this.shC); X.crossVectors(D, F); W.quaternion.setFromRotationMatrix(m.makeBasis(X, D, F));
    const sh = p[o.sh]; if (sh > .001 && P.sheath) { const s = P.sheath, hb = B[s.bone]; a.copy(s.p).applyQuaternion(hb.quaternion).add(hb.position); q1.copy(hb.quaternion).multiply(s.q); const k = Math.min(1, sh); W.position.lerp(a, k); W.quaternion.slerp(q1, k); D.set(0, 1, 0).applyQuaternion(W.quaternion); F.set(0, 0, 1).applyQuaternion(W.quaternion); }
    this.grip.copy(W.position);
    // campana (solo jefe)
    if (P.bell) {
      const s = P.bell, hb = B[s.bone], w = p[o.bw]; a.copy(s.p).applyQuaternion(hb.quaternion).add(hb.position); q1.copy(hb.quaternion).multiply(s.q);
      this.bell.copy(a); this.bellQ.copy(q1);
      if (w > .001) { b.set(p[o.b], p[o.b + 1], p[o.b + 2]); c.set(p[o.bd], p[o.bd + 1], p[o.bd + 2]); if (c.lengthSq() < 1e-4) c.set(0, 1, 0); c.normalize(); q2.setFromUnitVectors(UP, c); this.bell.lerp(b, Math.min(1, w)); this.bellQ.slerp(q2, Math.min(1, w)); }
      B.extra.position.copy(this.bell); B.extra.quaternion.copy(this.bellQ);
    }
    // brazos
    for (const s of [-1, 1]) { // -1 derecha, 1 izquierda
      const L = s > 0, sfx = L ? 'L' : 'R', sh_ = J['sh' + sfx], el = J['el' + sfx], wr = J['wr' + sfx];
      sh_.set(s * P.shW, P.shY, P.shZ || 0).applyQuaternion(ch.quaternion).add(ch.position);
      const w = Math.min(1, Math.max(0, L ? p[o.lw] : p[o.rw])), fo = L ? o.lh : o.rh;
      const tg = c.copy(this.grip).addScaledVector(D, L ? -P.gripSep : 0); if (w < .999) { X.set(p[fo], p[fo + 1], p[fo + 2]).add(this.shC); tg.lerp(X, 1 - w); }
      // encogimiento de hombro hacia el objetivo
      X.copy(tg).sub(sh_); const len = X.length() || 1; sh_.addScaledVector(X, P.shrug * Math.min(1, len / (P.uarm + P.farm)) / len); sh_.y += P.shrug * .9 * Math.max(0, X.y / len);
      X.copy(tg).sub(sh_).normalize(); tg.addScaledVector(X, -P.palm);
      const open = p[o.el + (L ? 0 : 1)]; pole.set(s * (.55 + open), -.75 + Math.max(0, open) * .5, -.62).applyQuaternion(q1.copy(pel.quaternion).slerp(ch.quaternion, .6));
      this.ik(sh_, tg, P.uarm, P.farm, pole, el, wr);
      this.seg(B['uarm' + sfx], sh_, el, hinge); this.seg(B['farm' + sfx], el, wr, hinge);
      const h = B['hand' + sfx]; h.position.copy(wr);
      if (w > .02) { // puño cerrado sobre la empuñadura
        Y.copy(el).sub(wr).normalize(); X.copy(D); Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < .02) Y.copy(F).multiplyScalar(-1); Y.normalize(); Z.crossVectors(X, Y); q1.setFromRotationMatrix(m.makeBasis(X, Y, Z)); q2.copy(B['farm' + sfx].quaternion); h.quaternion.copy(q2).slerp(q1, w);
      } else h.quaternion.copy(B['farm' + sfx].quaternion);
    }
    // piernas
    for (const s of [-1, 1]) {
      const L = s > 0, sfx = L ? 'L' : 'R', f = L ? o.fl : o.fr, hj = J['hip' + sfx], kn = J['knee' + sfx], an = J['ank' + sfx];
      hj.set(s * P.hipW, P.hipY || 0, 0).applyQuaternion(pel.quaternion).add(pel.position);
      const yaw = p[f + 4], pit = p[f + 3], sy = Math.sin(yaw), cy = Math.cos(yaw); let gy = 0; if (this.groundAt) gy = this.groundAt(p[f], p[f + 2]);
      E.set(pit, yaw, 0); const fb = B['foot' + sfx]; fb.quaternion.setFromEuler(E);
      c.set(0, P.ankH, -P.ballZ).applyQuaternion(fb.quaternion); c.x += p[f] + sy * P.ballZ; c.y += p[f + 1] + gy; c.z += p[f + 2] + cy * P.ballZ;
      pole.set(Math.sin(yaw) + s * (.12 + p[o.kn + (L ? 0 : 1)]), .15, Math.cos(yaw)); a.set(0, 0, 1).applyQuaternion(pel.quaternion); pole.addScaledVector(a, .6);
      this.ik(hj, c, P.thigh, P.shin, pole, kn, an); this.seg(B['thigh' + sfx], hj, kn, hinge); this.seg(B['shin' + sfx], kn, an, hinge); fb.position.copy(an);
    }
    for (const k of this.list) k.updateMatrix();
  }
  world(out, bone, x, y, z) { const bo = this.bones[bone]; return out.set(x, y, z).applyQuaternion(bo.quaternion).add(bo.position).applyMatrix4(this.root.matrixWorld); }
}

// ---------------- constructor de mallas con pesos de hueso
export class Skin {
  constructor() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.ix = []; this.seam = []; this.last = null; }
  get n() { return this.p.length / 3; }
  vert(x, y, z, u, v, col, w) { this.p.push(x, y, z); this.uv.push(u, v); this.c.push(col[0], col[1], col[2]); let s = 0; for (const k of w) s += k[1]; for (let i = 0; i < 4; i++) { const k = w[i]; this.si.push(k ? BI[k[0]] : 0); this.sw.push(k ? k[1] / s : 0); } return this.n - 1; }
  // anillo: centro C, ejes ax/az, radio(θ)->[rx,rz,(dy)] o número
  ring(C, ax, az, rad, segs, v, col, w, us = 1, off = null) {
    const st = this.n; for (let i = 0; i <= segs; i++) {
      const th = i / segs * Math.PI * 2, s = Math.sin(th), co = Math.cos(th); let rx, rz, dx = 0, dy = 0; const r = typeof rad === 'function' ? rad(th, i) : rad;
      if (Array.isArray(r)) { rx = r[0]; rz = r[1]; dy = r[2] || 0; } else rx = rz = r; if (off) { dx = off[0]; dy += off[1]; }
      const ux = ax, uz = az, cc = typeof col === 'function' ? col(th, i) : col, ww = typeof w === 'function' ? w(th, i) : w;
      this.vert(C.x + ux.x * s * rx + uz.x * co * rz, C.y + ux.y * s * rx + uz.y * co * rz + dy, C.z + ux.z * s * rx + uz.z * co * rz, i / segs * us, v, cc, ww);
    }
    this.seam.push([st, st + segs]);
    if (this.last && this.last.segs === segs) { const A = this.last.st; for (let i = 0; i < segs; i++) { const a = A + i, b = A + i + 1, c_ = st + i, d = st + i + 1; if (this.flip) this.ix.push(a, b, c_, b, d, c_); else this.ix.push(a, c_, b, b, c_, d); } }
    this.last = { st, segs }; return st;
  }
  cap(C, v, col, w, inv = false) { const L = this.last, k = this.vert(C.x, C.y, C.z, .5, v, col, w); for (let i = 0; i < L.segs; i++) (inv !== !!this.flip) ? this.ix.push(L.st + i, L.st + i + 1, k) : this.ix.push(L.st + i, k, L.st + i + 1); this.last = null; }
  end() { this.last = null; }
  geo(g, M, bone, col = [1, 1, 1], us = 1, vs = 1) { // geometría rígida pegada a un hueso (o lista de pesos)
    const pa = g.attributes.position, u = g.attributes.uv, v = V(), st = this.n, w = typeof bone === 'string' ? [[bone, 1]] : bone;
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(M); const cc = typeof col === 'function' ? col(pa.getX(i), pa.getY(i), pa.getZ(i)) : col; this.vert(v.x, v.y, v.z, u ? u.getX(i) * us : 0, u ? u.getY(i) * vs : 0, cc, w); }
    const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.ix.push(st + ix.getX(i)); else for (let i = 0; i < pa.count; i++) this.ix.push(st + i);
  }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.ix); g.computeVertexNormals();
    const N = g.attributes.normal; for (const [i, j] of this.seam) { const x = N.getX(i) + N.getX(j), y = N.getY(i) + N.getY(j), z = N.getZ(i) + N.getZ(j), l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l, z / l); N.setXYZ(j, x / l, y / l, z / l); }
    return g;
  }
  mesh(mat, rig) { const s = new T.SkinnedMesh(this.build(), mat); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; rig.root.add(s); s.bind(rig.skeleton, new T.Matrix4()); return s; }
}
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
