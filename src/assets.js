import * as T from '../lib/three.module.min.js';
import { LANT_GLSL, patchLant } from './arena.js';
export const tex = {}; export const mats = {}; const base = new URL('../assets/tex/', import.meta.url).href;
export const uni = { rim: { value: new T.Color(.30, .52, .72) }, flick: { value: 1 }, time: { value: 0 }, wet: { value: 0 } };
const FILES = { piso_c: 1, piso_n: 0, muro_c: 1, muro_n: 0, bronce_c: 1, bronce_n: 0, bronce_o: 0, tela_c: 1, tela_n: 0, piel_c: 1, piel_n: 0, madera_c: 1, madera_n: 0, soga_c: 1, soga_n: 0, paja_c: 1, paja_n: 0, hierro_c: 1, hierro_n: 0, hierro_o: 0, agua_n: 0, nubes: 0, fx: 1, grieta: 1 };
export async function loadTextures(onp) {
  const L = new T.TextureLoader(), E = window.__EMB, ks = Object.keys(FILES); let d = 0;
  await Promise.all(ks.map(async k => { const t = await L.loadAsync(E ? E['tex/' + k + '.webp'] : base + k + '.webp'); t.colorSpace = FILES[k] ? T.SRGBColorSpace : T.NoColorSpace; if (k !== 'fx' && k !== 'grieta') t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = /piso|muro/.test(k) ? 4 : 1; tex[k] = t; onp && onp(++d / ks.length); }));
}
// Entorno para los reflejos de los metales: cielo frío arriba, faroles cálidos a los lados
export function makeEnv(r) {
  const s = new T.Scene(), add = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.015,.022,.03),vec3(.10,.17,.25),smoothstep(-.25,.9,p.y));c+=vec3(.05,.10,.13)*exp(-abs(p.y)*7.);gl_FragColor=vec4(c,1.);}' })));
  add([.75, .9, 1], 7, 0, 9, -9, 6, 6); add([.4, .6, .8], 2.2, 0, 12, 4, 10, 4); add([1, .55, .2], 5, 9, 2, 1, 1.3, 3); add([1, .55, .2], 5, -9, 2, -2, 1.3, 3); add([.3, .7, .75], .8, 0, 1, -10, 14, 1);
  const p = new T.PMREMGenerator(r), e = p.fromScene(s, .02).texture; p.dispose(); return e;
}
export function charMat(o, rim = 1) { // material de personaje con contraluz y destello de golpe
  const m = new T.MeshStandardMaterial(o); m.userData.flash = { value: 0 }; m.userData.fcol = { value: new T.Color(1, .9, .8) }; const rs = { value: rim };
  m.onBeforeCompile = s => { s.uniforms.uRim = uni.rim; s.uniforms.uRS = rs; s.uniforms.uFl = m.userData.flash; s.uniforms.uFc = m.userData.fcol; patchLant(s); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWP;' + LANT_GLSL + 'uniform vec3 uRim;uniform float uRS;uniform float uFl;uniform vec3 uFc;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);totalEmissiveRadiance+=uRim*uRS*pow(f,3.)*(.35+.65*clamp(wn.y*.6+.5,0.,1.))*(.35+diffuseColor.rgb);totalEmissiveRadiance+=diffuseColor.rgb*faroles(vWP,wn)*.8;totalEmissiveRadiance+=uFc*uFl*(.25+f);}'); };
  m.customProgramCacheKey = () => 'char'; return m;
}
export function buildMats(r) {
  const env = makeEnv(r); mats.env = env; const n2 = (x, y = x) => new T.Vector2(x, y), D = T.DoubleSide;
  const cm = (k, o, rim) => mats[k] = charMat({ envMap: env, vertexColors: true, ...o }, rim);
  cm('tela', { map: tex.tela_c, normalMap: tex.tela_n, normalScale: n2(.7), roughness: .88, metalness: 0, side: D, envMapIntensity: .5 });
  cm('telaB', { map: tex.tela_c, normalMap: tex.tela_n, normalScale: n2(1), roughness: .62, metalness: 0, side: D, envMapIntensity: .7 }, 1.1);
  cm('piel', { map: tex.piel_c, normalMap: tex.piel_n, normalScale: n2(.9), roughness: .48, metalness: 0, envMapIntensity: .8 }, 1.1);
  cm('carne', { roughness: .7, metalness: 0, envMapIntensity: .5 });
  cm('paja', { map: tex.paja_c, normalMap: tex.paja_n, normalScale: n2(.9), roughness: .85, side: D, envMapIntensity: .5 });
  cm('soga', { map: tex.soga_c, normalMap: tex.soga_n, normalScale: n2(.9), roughness: .9, side: D, envMapIntensity: .4 });
  cm('bronce', { map: tex.bronce_c, normalMap: tex.bronce_n, normalScale: n2(.55), roughnessMap: tex.bronce_o, metalnessMap: tex.bronce_o, roughness: 1, metalness: 1, side: D, envMapIntensity: 1.5 }, .8);
  cm('hierro', { map: tex.hierro_c, normalMap: tex.hierro_n, normalScale: n2(.8), roughnessMap: tex.hierro_o, metalnessMap: tex.hierro_o, roughness: 1, metalness: 1, envMapIntensity: 1.6 }, .9);
  cm('acero', { color: 0xffffff, roughness: .20, metalness: .95, envMapIntensity: 2.4 }, .9);
  mats.bronceE = new T.MeshStandardMaterial({ map: tex.bronce_c, normalMap: tex.bronce_n, normalScale: n2(.5), roughnessMap: tex.bronce_o, metalnessMap: tex.bronce_o, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 1.1, side: D });
  mats.hierroE = new T.MeshStandardMaterial({ map: tex.hierro_c, roughness: .55, metalness: .8, envMap: env, envMapIntensity: 1 });
  mats.brasa = new T.MeshBasicMaterial({ color: new T.Color(4.2, 1.9, .55) }); mats.ojo = new T.MeshBasicMaterial({ color: new T.Color(1.2, 4.2, 5.0), side: D });
  return mats;
}
export const flash = (ms, v, c) => ms.forEach(m => { m.userData.flash.value = v; if (c) m.userData.fcol.value.setRGB(...c); });
