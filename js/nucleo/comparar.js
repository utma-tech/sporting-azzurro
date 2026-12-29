// Comparación entre dos versiones de un programa, ejercicio por ejercicio. La usan el panel y el documento técnico.
import { diasDe, sesion, items, refDe } from './programa.js';
import { SEMANA, descanso } from './util.js';
/** @typedef {import('./programa.js').Contenido} Contenido */
/** @typedef {{ref:string,nombre:string,estado:'agregado'|'quitado'|'modificado'|'igual',cambios:{que:string,antes:string,ahora:string}[]}} Fila */
/** 1, 2, 3, 5 → «1 a 3 y 5» @param {number[]} L */
export function tramos(L) { /** @type {number[][]} */ const o = []; L.forEach(n => { const u = o[o.length - 1]; if (u && u[1] === n - 1) u[1] = n; else o.push([n, n]) }); const t = o.map(([a, b]) => a === b ? String(a) : b === a + 1 ? `${a} y ${b}` : `${a} a ${b}`); return t.join(', ') }
const unico = (/** @type {string[]} */ L) => { const s = [...new Set(L)]; return s.length === 1 ? s[0] : L.join(', ') };
/** lo que se pide de cada ejercicio en todo el programa @param {Contenido} c */
export function porEjercicio(c) {
  /** @type {Map<string,{nombre:string,dias:Set<number>,sem:Map<number,import('./programa.js').Item[]>}>} */ const o = new Map();
  c.semanas.forEach((_, w) => diasDe(c).forEach(d => items(sesion(c, w + 1, d.n)).forEach(x => { const r = refDe(x); let e = o.get(r); if (!e) o.set(r, e = { nombre: x.n, dias: new Set(), sem: new Map() }); e.dias.add(d.dow || d.n); e.sem.set(w + 1, [...(e.sem.get(w + 1) || []), x]) })));
  return o;
}
/** @param {ReturnType<typeof porEjercicio> extends Map<string, infer E> ? E : never} e */
function ficha(e) {
  const S = [...e.sem.keys()].sort((a, b) => a - b), de = (/** @type {(x:any)=>string} */ f) => unico(S.map(w => [...new Set(/** @type {any[]} */ (e.sem.get(w)).map(f))].filter(Boolean).join(' / ') || '–'));
  return { 'Días': [...e.dias].sort().map(d => SEMANA[d - 1]).join(' y '), 'Semanas': tramos(S), 'Series por semana': unico(S.map(w => String(/** @type {any[]} */ (e.sem.get(w)).reduce((t, x) => t + x.s, 0)))), 'Repeticiones': de(x => x.r + (x.per ? ' por ' + x.per : '')), 'RIR': de(x => x.rir || ''), 'Porcentaje': de(x => x.pct || ''), 'Descanso': de(x => descanso(x.rest)) };
}
/** @param {Contenido} a la de antes @param {Contenido} b la nueva @returns {Fila[]} */
export function comparar(a, b) {
  const A = porEjercicio(a), B = porEjercicio(b), ORD = { agregado: 0, quitado: 1, modificado: 2, igual: 3 };
  return [...new Set([...B.keys(), ...A.keys()])].map(ref => {
    const x = A.get(ref), y = B.get(ref), fx = x ? ficha(x) : null, fy = y ? ficha(y) : null, K = /** @type {(keyof ReturnType<typeof ficha>)[]} */ (Object.keys(/** @type {any} */ (fy || fx)));
    const cambios = K.map(que => ({ que, antes: fx ? fx[que] : '', ahora: fy ? fy[que] : '' })).filter(k => k.antes !== k.ahora && !(['', '–'].includes(k.antes) && ['', '–'].includes(k.ahora)));
    return /** @type {Fila} */ ({ ref, nombre: /** @type {any} */ (y || x).nombre, estado: !x ? 'agregado' : !y ? 'quitado' : cambios.length ? 'modificado' : 'igual', cambios });
  }).sort((p, q) => ORD[p.estado] - ORD[q.estado]);
}
/** «van Dyk 2019», y con letra si hay otra del mismo apellido y año @param {Object<string,any>} F @param {string} k */
export function citaCorta(F, k) {
  const de = (/** @type {any} */ f) => `${f.autores.split(',')[0].replace(/ y otros$/, '').replace(/ [A-Z]+$/, '')} ${f.anio}`, t = de(F[k]), L = Object.keys(F).filter(x => de(F[x]) === t);
  return t + (L.length > 1 ? 'abcdef'[L.indexOf(k)] : '');
}
