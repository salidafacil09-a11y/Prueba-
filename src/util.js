import * as T from '../lib/three.module.min.js';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, damp = (k, dt) => 1 - Math.exp(-k * dt), rnd = (a, b) => a + Math.random() * (b - a);
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const turnTo = (a, b, m) => { const d = wrap(b - a); return a + clamp(d, -m, m); };
export const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function track(K, t) { if (!K) return 0; if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const a = K[i], b = K[i + 1], s = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * ease(s); } return K[K.length - 1][1]; }
const d1 = new T.Vector3(), d2 = new T.Vector3(), r = new T.Vector3();
// distancia mínima entre dos segmentos; deja el punto medio en out
export function segDist(p1, q1, p2, q2, out) { d1.subVectors(q1, p1); d2.subVectors(q2, p2); r.subVectors(p1, p2); const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r); let s, t; if (a < 1e-8) { s = 0; t = clamp(f / (e || 1), 0, 1); } else { const c = d1.dot(r); if (e < 1e-8) { t = 0; s = clamp(-c / a, 0, 1); } else { const b = d1.dot(d2), n = a * e - b * b; s = n > 1e-8 ? clamp((b * f - c * e) / n, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } } } d1.multiplyScalar(s).add(p1); d2.multiplyScalar(t).add(p2); const D = d1.distanceTo(d2); if (out) out.lerpVectors(d1, d2, .6); return D; }
