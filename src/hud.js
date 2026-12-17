import { S, svg } from './input.js'; import { SKILLS, ITEMS } from './player.js'; import { clamp, damp } from './util.js';
const $ = q => document.querySelector(q);
export class Hud {
  constructor(g) { this.g = g; this.r = $('#hud'); this.b = { hp: $('.hp i'), hpL: $('.hp s'), fp: $('.fp i'), st: $('.st i'), bh: $('.bhp i'), bL: $('.bhp s'), bp: $('.bpo i'), bb: $('.bbl i') }; this.c = {}; this.bL = 1; this.h = 0; this.dm = $('#dmg'); }
  set(e, v) { v = Math.round(clamp(v, 0, 1) * 1000) / 1000; if (this.c[e] !== v) { this.c[e] = v; this.b[e].style.transform = `scaleX(${v})`; } }
  txt(q, k, v) { if (this.c[k] !== v) { this.c[k] = v; $(q).innerHTML = v; } }
  show(v) { this.r.classList.toggle('off', !v); } boss(v) { $('#boss').classList.toggle('on', v); if (v) this.bL = this.g.boss.hp / this.g.boss.max; }
  prompt(t) { if (this.c.pr === t) return; this.c.pr = t; const e = $('#prompt'); if (t) e.innerHTML = t; e.classList.toggle('on', !!t); }
  sub(t, s = 3.6) { if (!S.gen.subs && t) return; const e = $('#sub'); clearTimeout(this.sT); if (!t) return e.classList.remove('on'); e.textContent = t; e.classList.add('on'); this.sT = setTimeout(() => e.classList.remove('on'), s * 1000); }
  deny(id) { const e = document.getElementById(id); e.animate([{ transform: 'none' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 180); }
  hurt(k) { this.h = Math.min(1, this.h + .35 + k * 1.6); }
  big(t, s, cls) { const e = $('#big'); e.className = cls || ''; e.querySelector('h1').textContent = t || ''; e.querySelector('p').innerHTML = s || ''; void e.offsetWidth; e.classList.toggle('on', !!t); }
  title(a, b) { const e = $('#title3d'); if (a) { e.querySelector('h2').textContent = a; e.querySelector('p').textContent = b; } e.classList.toggle('on', !!a); }
  update(dt) {
    const P = this.g.player, B = this.g.boss; this.lag = this.lag == null ? 1 : this.lag; const h = P.hp / P.max.hp; this.lag = h > this.lag ? h : this.lag + (h - this.lag) * damp(P.hurtLag > 0 ? 0 : 2.2, dt); this.set('hp', h); this.set('hpL', this.lag); this.set('fp', P.fp / P.max.fp); this.set('st', P.st / P.max.st); const no = P.st <= 0 || P.exh; if (this.c.no !== no) { this.c.no = no; $('.st').classList.toggle('no', !!no); }
    const bh = B.hp / B.max; this.bL += (bh - this.bL) * damp(1.8, dt); this.set('bh', bh); this.set('bL', Math.max(bh, this.bL)); this.set('bp', B.post / 100); this.set('bb', B.bleed / 100); B.dmgT = (B.dmgT || 0) - dt; if (B.dmgT < 0) B.dmgShow = 0; this.txt('.bn b', 'bd', B.dmgShow > 0 ? String(Math.round(B.dmgShow)) : ''); const [n, ic] = ITEMS[P.item], c = P.item ? P.bo : P.fl; this.txt('#sItem .ic', 'i1', svg(ic)); this.txt('#sItem b', 'i2', String(c)); this.txt('#sItem em', 'i3', n); if (this.c.i4 !== !c) { this.c.i4 = !c; $('#sItem').classList.toggle('no', !c); } this.txt('#sSkill .ic', 's1', svg(SKILLS[P.skill][2])); this.txt('#sSkill em', 's2', SKILLS[P.skill][1] + (P.two ? '' : ' · una mano'));
    this.h = Math.max(0, this.h - dt * 1.5); const o = Math.max(this.h, h < .28 && !P.dead ? .30 + .12 * Math.sin(this.g.time * 4) : 0).toFixed(2); if (this.c.d !== o) { this.c.d = o; this.dm.style.opacity = o; }
  }
}
