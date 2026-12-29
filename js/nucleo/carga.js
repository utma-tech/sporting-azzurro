// Carga: esfuerzo × minutos (sRPE), volumen en kg y cumplimiento.
import { num, repsHechas, suma, lunes, masDias, diasEntre, media } from './util.js';
/** Carga interna en unidades arbitrarias @param {any} rpe @param {any} min */
export const srpe = (rpe, min) => rpe == null || min == null ? null : rpe * min;
/** parte sobre el total, en % sin decimales @param {number} n @param {number} de */
export const porciento = (n, de) => de ? Math.round(n / de * 100) : null;
/** peso escrito a mano: de 0,5 a 500 kg y dos decimales como mucho. «1.000» no se toma como 1 @param {string} t @returns {number|null} */
export const pesoEscrito = t => { const n = /^\d{1,3}([.,]\d{1,2})?$/.test(t.trim()) ? num(t) : null; return n !== null && n >= .5 ? pesoValido(n) : null };
export const PESO_MAL = 'Revisá el peso: va en kg, de 0,5 a 500, con dos decimales como mucho.';
export const pesoValido = (/** @type {any} */ v) => { const n = num(v); return n !== null && n > 0 && n <= 500 ? n : null; };
/** el peso más alto de unas series, o 0 @param {any[]} L */
export const masPesado = L => Math.max(0, ...L.map(l => pesoValido(l.kg) || 0));
const undec = (/** @type {number} */ n) => Math.round(n * 10) / 10;
/** diferencia con un decimal, o null si falta uno de los dos @param {number|null|undefined} a @param {number|null|undefined} b */
export const diferencia = (a, b) => a == null || b == null ? null : undec(a - b);
/** kilos que mueve una serie: peso × repeticiones. Un peso imposible no suma @param {any} l @param {string} r lo pedido, si no anotó las repeticiones */
export const volSerie = (l, r) => (pesoValido(l.kg) || 0) * repsHechas(l, r);
/** @param {any[]} L series hechas @param {string} r */
export const volumen = (L, r) => undec(suma(L, l => volSerie(l, r)));
/** Totales de una sesión. Las series de aproximación no cuentan. @param {import('./programa.js').Item[]} L @param {ReturnType<typeof import('./datos.js').seriesDe>} S */
export function totales(L, S) {
  let hechas = 0, tot = 0, vol = 0;
  for (const x of L) for (let i = 0; i < x.s; i++) { tot++; const l = S[x.id] && S[x.id].trabajo[i]; if (!l || !l.ok) continue; hechas++; if (x.u === 'kg') vol += volSerie(l, x.r) }
  return { hechas, tot, vol: undec(vol) };
}
/** @typedef {{tipo:string,fecha:string|null,rpe:number|null,min:number|null,fin:boolean,vol?:number|null,asig?:number|null,sem?:number|null,dia?:number|null}} Reg */
/** Carga separada por tipo. total es la suma de las tres partes @param {Reg[]} R */
export function cargaPorTipo(R) {
  const o = { gimnasio: 0, cancha: 0, partido: 0, total: 0, n: 0 };
  R.forEach(r => { const c = r.fin ? srpe(r.rpe, r.min) : null; if (c === null) return; const t = /** @type {'gimnasio'|'cancha'|'partido'} */ (r.tipo); o[t] += c; o.total += c; o.n++ }); return o;
}
export const enPeriodo = (/** @type {{fecha:string|null}} */ r, /** @type {string} */ a, /** @type {string} */ b) => !!r.fecha && r.fecha >= a && r.fecha <= b;
/** kilos movidos en las sesiones terminadas @param {Reg[]} R */
export const volumenDe = R => suma(R.filter(r => r.fin), r => r.vol);
/** Un valor por semana calendario, de la más vieja a la actual @param {Reg[]} R @param {string} hoy @param {number} n */
export function porSemana(R, hoy, n) {
  const l = lunes(hoy); return Array.from({ length: n }, (_, i) => { const a = masDias(l, (i - n + 1) * 7), b = masDias(a, 6), L = R.filter(r => enPeriodo(r, a, b)); return { desde: a, ...cargaPorTipo(L), vol: volumenDe(L) } });
}
/** Cumplimiento: sesiones de gimnasio finalizadas sobre las que ya tocaban. Las de hoy y las futuras no restan.
 * @param {{fecha:string|null,fin:boolean}[]} P sesiones previstas @param {string} hoy @param {string} [desde] @param {string} [hasta] */
export function cumplimiento(P, hoy, desde, hasta) {
  let n = 0, de = 0; P.forEach(p => { if ((desde || hasta) && !(p.fecha && p.fecha >= (desde || '') && p.fecha <= (hasta || '9999'))) return; if (p.fin) { n++; de++ } else if (p.fecha && p.fecha < hoy) de++ }); return { n, de, pct: porciento(n, de) };
}
/** el de varios jugadores juntos: todas sus sesiones hechas sobre todas las que tocaban @param {{n:number,de:number}[]} C */
export const cumplimientoJunto = C => { const n = suma(C, x => x.n), de = suma(C, x => x.de); return { n, de, pct: porciento(n, de) } };
/** promedio por jugador, sin decimales @param {any[]} L uno por jugador @param {(x:any)=>any} f */
export const mediaPorJugador = (L, f) => Math.round(suma(L, f) / Math.max(1, L.length));
/** carga por jugador, separada por tipo @param {ReturnType<typeof cargaPorTipo>[]} C uno por jugador */
export const cargaMedia = C => ({ gimnasio: mediaPorJugador(C, x => x.gimnasio), cancha: mediaPorJugador(C, x => x.cancha), partido: mediaPorJugador(C, x => x.partido), total: mediaPorJugador(C, x => x.total), n: suma(C, x => x.n) });
/** Resumen de un período de un jugador, para comparar @param {Reg[]} R @param {{fecha:string|null,fin:boolean}[]} P @param {string} a @param {string} b @param {string} hoy */
export function resumen(R, P, a, b, hoy) { const L = R.filter(r => enPeriodo(r, a, b)), c = cargaPorTipo(L), sem = Math.max(1, (diasEntre(a, b) + 1) / 7); return { sesiones: L.filter(r => r.fin && r.tipo === 'gimnasio').length, carga: c, cargaSemanal: Math.round(c.total / sem), vol: volumenDe(L), min: suma(L.filter(r => r.fin), r => r.min), cumpl: cumplimiento(P, hoy, a, b), rpe: media(L.filter(r => r.fin && r.rpe != null).map(r => /** @type {number} */ (r.rpe))) } }
/** hasta qué día contar el período anterior: si el actual (desde a) no terminó, los mismos días que ya pasaron del actual
 * @param {string} a @param {string} b @param {string} c @param {string} d @param {string} hoy */
export function mismaAltura(a, b, c, d, hoy) { if (b <= hoy || a > hoy) return d; const x = masDias(c, diasEntre(a, hoy)); return x < d ? x : d }
/** desde qué día hay registros, si el jugador empezó a cargar a mitad de ese período; null si el período está completo. Contra uno incompleto no se calcula el cambio.
 * @param {{fecha:string|null}[]} R @param {string} a @param {string} b */
export function empezoTarde(R, a, b) { const p = R.reduce((m, r) => r.fecha && r.fecha < m ? r.fecha : m, '9999'); return p > masDias(a, 6) && p <= b ? p : null }
/** variación en % o null si no hay con qué comparar @param {number|null|undefined} a @param {number|null|undefined} b */
export const cambio = (a, b) => a == null || !b ? null : Math.round((a - b) / b * 100);
