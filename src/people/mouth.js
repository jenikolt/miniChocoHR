// Живой рот: небольшая сетка перестраивается на CPU по нескольким числам и ложится на поверхность лица.
import * as THREE from 'three';
import { WHITE, clamp, col, gauss, lerp, mixCol, sstep } from './mesher.js';

const NU = 26, GX = 15, GY = 15;
/** Формы для речи: [раскрытие, ширина, округлость, зубы] */
export const VISEMES = { rest: [0, 1, 0], A: [0.8, 0.98, 0.15], O: [0.62, 0.66, 0.9], E: [0.36, 1.12, 0], I: [0.22, 1.16, 0], U: [0.3, 0.52, 1], M: [0.0, 0.94, 0], F: [0.12, 1, 0] };
// Полосы снизу вверх: губа, язык, темнота, зубы, губа. Границы цвета совпадают с рёбрами сетки.
const ROWS = ['lo', 'l1', 'l2', 'l3', 'li', 'ti', 'tm', 'tt', 'di', 'dt', 'zb', 'zt', 'ui', 'u3', 'u2', 'u1', 'uo'];

export function makeMouth(F, look, mat) {
  const f = look.face, skin = col(look.skin), lip = look.archetype === 'mascot' && !look.face.lipstick ? mixCol(look.skin, '#a5413a', 0.42) : col(f.lipstick ?? mixCol(look.skin, look.dark ? '#7a2f35' : '#b34a42', look.sex === 'f' ? 0.55 : 0.36)), W = F.mouth.w * (look.sex === 'f' ? 0.96 : 1.08), my = F.mouth.y;
  const zs = new Float32Array((GX + 1) * (GY + 1)); for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) zs[j * (GX + 1) + i] = F.frontZ(lerp(0, 0.05, i / GX), my + lerp(-0.045, 0.03, j / GY));
  const zAt = (x, y) => { const u = clamp(Math.abs(x) / 0.05) * GX, v = clamp((y - my + 0.045) / 0.075) * GY, i = Math.min(GX - 1, u | 0), j = Math.min(GY - 1, v | 0), a = u - i, b = v - j, k = j * (GX + 1) + i; return lerp(lerp(zs[k], zs[k + 1], a), lerp(zs[k + GX + 1], zs[k + GX + 2], a), b); };
  const nr = ROWS.length, n = (NU + 1) * nr, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3), aux = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  const C = { lip, edge: mixCol(lip, look.skin, 0.65), in: col('#6d2a2a'), dark: col('#2b0d0d'), tongue: col('#d06a66'), teeth: col('#fbf4e4') };
  const rc = r => (r === 'lo' || r === 'uo' ? C.edge : /^[lu][123]$/.test(r) ? C.lip : r === 'li' || r === 'ui' ? C.in : r[0] === 't' ? C.tongue : r[0] === 'd' ? C.dark : C.teeth);
  for (let j = 0, k = 0; j < nr; j++) for (let i = 0; i <= NU; i++, k++) { rc(ROWS[j]).toArray(cl, k * 3); if (ROWS[j] === 'zb') for (let q = 0; q < 3; q++) cl[k * 3 + q] *= 0.93; const L = /^[lu]/.test(ROWS[j]); aux[k * 3] = L ? (f.lipstick ? 0.3 : 0.48) : ROWS[j][0] === 'z' ? 0.25 : 0.5; aux[k * 3 + 2] = L ? 1 : 0; uv[k * 2] = WHITE[0]; uv[k * 2 + 1] = WHITE[1]; if (j < nr - 1 && i < NU && !(['li', 'tt', 'dt', 'zt'].includes(ROWS[j]))) { const a = k, b = k + NU + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', cl, 3], ['aux', aux, 3], ['uv', uv, 2]]) geo.setAttribute(name, new THREE.BufferAttribute(a, s)); geo.setIndex(idx); geo.attributes.position.usage = THREE.DynamicDrawUsage;
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'mouth'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  const last = [9, 9, 9, 9, 9, 9], thL = 0.0062 * f.lip + 0.0026, thU = 0.0048 * f.lip + 0.002; const Y = {};
  /** open 0..1, wide ~1, round 0..1, smile −1..1, skew −1..1 (ухмылка), up — подъём верхней губы 0..1 */
  function set(open, wide, round, smile, skew, up) {
    const now = [open, wide, round, smile, skew, up]; let d = 0; for (let i = 0; i < 6; i++) d = Math.max(d, Math.abs(now[i] - last[i])); if (d < 0.004) return; for (let i = 0; i < 6; i++) last[i] = now[i];
    const w = W * wide * (1 + 0.16 * Math.max(0, smile)), pw = lerp(0.62, 0.5, round), jaw = open * F.JAW * 0.92;
    for (let i = 0; i <= NU; i++) {
      const t = -Math.cos((i / NU) * Math.PI), x = t * w, e = Math.pow(Math.max(0, 1 - t * t), pw), cs = smile + skew * t, bend = 0.017 * cs * (t * t - 0.3) + 0.0022 * (1 - Math.abs(t)) * (1 - round) * (smile < 0.2 ? 0.5 : 0);
      const yU = my + bend + e * (0.0007 + up * 0.004 + open * 0.0055 * (1 + round * 0.5)), yL = my + bend - e * (0.0007 + jaw * (0.86 + round * 0.1)), gap = yU - yL, eL = Math.pow(Math.max(0, 1 - t * t), 0.42);
      const tU = thU * eL * (1 - 0.25 * gauss(t, 0.12)) * (1 - 0.25 * Math.max(0, smile)), tL = thL * eL * (1 - 0.25 * Math.max(0, smile)), zt = Math.min(Math.max(0, gap - 0.0022) * 0.72, 0.0072 * sstep(0, 0.35, 1 - Math.abs(t))), tg = Math.min(Math.max(0, gap - 0.0022) * 0.5, 0.012) * sstep(0.95, 0.35, Math.abs(t));
      Y.lo = yL - tL; Y.l1 = yL - tL * 0.75; Y.l2 = yL - tL * 0.42; Y.l3 = yL - tL * 0.12; Y.li = yL + 0.0001; Y.ti = yL; Y.tm = yL + tg * 0.6; Y.tt = yL + tg; Y.di = yL + tg; Y.dt = yU - zt; Y.zb = yU - zt; Y.zt = yU; Y.ui = yU - 0.0001; Y.u3 = yU + tU * 0.12; Y.u2 = yU + tU * 0.42; Y.u1 = yU + tU * 0.75; Y.uo = yU + tU;
      for (let j = 0; j < nr; j++) {
        const r = ROWS[j], y = Y[r], k = (j * (NU + 1) + i) * 3, low = y < my + bend ? Math.min(jaw, (my + bend - y)) : 0, z = zAt(x, y + low) - low * 0.22;
        const lipB = Math.max(0, smile) * 0.0016 * Math.abs(t) + (r === 'lo' || r === 'uo' ? -0.0006 : r[1] === '1' ? 0.0026 : r[1] === '2' ? 0.0046 : r[1] === '3' ? 0.0038 : r === 'li' || r === 'ui' ? 0.0011 : r === 'tm' ? 0.0013 : r[0] === 'z' ? 0.0011 : 0.0008), isL = r[0] === 'l' || r[0] === 'u';
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z + (isL ? lipB * (0.35 + 0.65 * eL) + round * 0.004 * open * e : lipB);
        const ny = isL ? (r[0] === 'u' ? 1 : -1) * (r[1] === 'o' || r[1] === '1' ? 0.55 : r[1] === '2' ? 0.1 : -0.5) : r[0] === 't' ? 0.4 : -0.1, nx = x * 9, l = Math.hypot(nx, ny, 1); nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = 1 / l;
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  }
  set(0, 1, 0, 0, 0, 0); return { mesh, set };
}
