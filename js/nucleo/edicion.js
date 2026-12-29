// Cambios sobre el contenido de un programa. Cada función devuelve un contenido nuevo y no toca el que recibe.
import { copia, leerReps, rango } from './util.js';
import { clave, diasDe, conReps, itemDe, segundosPorSerie, refDe, BASICOS } from './programa.js';
/** @typedef {import('./programa.js').Contenido} Contenido */
/** @typedef {{sem:number,dia:number}} Lugar */
/** una: solo esa semana · sig: esa y las siguientes · todas · normales: todas menos las de descarga @typedef {'una'|'sig'|'todas'|'normales'} Alcance */
export const esDescarga = (/** @type {any} */ s) => /descarga/i.test(`${s.nombre || ''} ${s.fase || ''}`);
/** @param {Contenido} c @param {number} w @param {Alcance} al */
export const semanasDe = (c, w, al) => c.semanas.map((_, i) => i + 1).filter(n => n === w || al === 'todas' || (al === 'sig' && n > w) || (al === 'normales' && !esDescarga(c.semanas[n - 1])));
export const ALCANCES = /** @type {[Alcance,string][]} */ ([['una', 'Solo esta semana'], ['sig', 'Esta y las siguientes'], ['todas', 'Todas las semanas'], ['normales', 'Todas menos la descarga']]);

/** @param {number} semanas @param {number[]} dow días de la semana, 1 lunes @returns {Contenido} */
export function vacioDe(semanas, dow) {
  /** @type {Contenido} */ const c = { semanas: Array.from({ length: semanas }, (_, i) => ({ nombre: 'Semana ' + (i + 1), fase: '', pct: '', rir: '' })), dias: dow.map((d, i) => ({ dow: d, titulo: 'Día ' + (i + 1), calor: [], cardio: null, nuevo: true })), ej: {}, ses: {} };
  c.semanas.forEach((_, w) => dow.forEach((_d, i) => { c.ses[clave(w + 1, i + 1)] = [{ t: 'Principal', tag: '', items: [] }] })); return c;
}
/** recorre las mismas sesiones de las semanas elegidas @param {Contenido} c @param {Lugar} r @param {Alcance} al @param {(bs:any[],w:number)=>void} f */
function enSemanas(c, r, al, f) { const n = copia(c); semanasDe(n, r.sem, al).forEach(w => { const k = clave(w, r.dia); f(n.ses[k] ||= [], w) }); return limpiar(n) }
const lugarDe = (/** @type {any[]} */ bs, /** @type {string} */ id) => { for (let b = 0; b < bs.length; b++) { const i = bs[b].items.findIndex((/** @type {any} */ x) => x.id === id); if (i >= 0) return { b, i } } return null };
/** ejercicios que ya no usa ninguna sesión @param {Contenido} c */
function limpiar(c) { const usa = new Set(Object.values(c.ses).flatMap(bs => bs.flatMap(b => b.items.map((/** @type {any} */ x) => x.id)))); for (const id in c.ej) if (!usa.has(id)) delete c.ej[id]; return c }

/** Cambia lo pedido en un ejercicio. Solo llegan los campos que cambiaron @param {Contenido} c @param {Lugar} r @param {string} id @param {any} campos @param {Alcance} al */
export const cambiarItem = (c, r, id, campos, al) => enSemanas(c, r, al, bs => {
  const p = lugarDe(bs, id); if (!p) return; const it = bs[p.b].items[p.i], { r: reps, per, ...o } = campos;
  if (reps !== undefined || per !== undefined) { const a = itemDe(c, it), y = conReps(a, reps ?? a.r, per ?? a.per ?? ''); it.r = y.r; it.per = y.per || ''; it.w = y.w; if (y.p) it.p = y.p }
  for (const k in o) if (o[k] === null || o[k] === '') { if (c.ej[id] && c.ej[id][k]) it[k] = ''; else delete it[k] } else it[k] = o[k];
});
/** id libre para ese ejercicio en las semanas que toca @param {Contenido} c @param {Lugar} r @param {string} ref @param {Alcance} al */
function idLibre(c, r, ref, al) { const usados = new Set(semanasDe(c, r.sem, al).flatMap(w => (c.ses[clave(w, r.dia)] || []).flatMap(b => b.items.map((/** @type {any} */ x) => x.id)))); const sirve = (/** @type {string} */ id) => !usados.has(id) && (!c.ej[id] || (c.ej[id].ref || id) === ref); if (sirve(ref)) return ref; for (let n = 2; ; n++) { const id = ref.slice(0, 21) + '_' + n; if (sirve(id)) return id } }
/** lo que el programa guarda de un ejercicio de la biblioteca @param {any} e */
const datosDe = e => ({ ref: e.id, n: e.nombre, u: e.unidad, d: e.musculos, i: e.secundarios, ...(e.id in BASICOS ? { lift: e.id } : {}) });
/** Lo que ese ejercicio trae de otro día (nota, lado, superserie, porcentaje) no vale para este lugar: queda lo que se pide acá @param {any} e lo guardado del ejercicio @param {any} pide */
function enBlanco(e, pide) { const o = { ...pide }; for (const k of ['per', 'ss', 'rir', 'pct', 'note']) if (!o[k]) { if (e[k]) o[k] = ''; else delete o[k] } if (e.p) o.p = { ...e.p, c: parseInt(o.r) * (o.per ? 2 : 1) }; return o }
/** Agrega un ejercicio de la biblioteca al final de un bloque @param {Contenido} c @param {Lugar} r @param {number} bloque @param {{id:string,nombre:string,unidad:string,musculos:string[],secundarios:string[]}} e @param {{s:number,r:string,per?:string,rest?:number}} pide @param {Alcance} al */
export function agregarItem(c, r, bloque, e, pide, al) {
  const id = idLibre(c, r, e.id, al), n = copia(c); n.ej[id] ||= { ...datosDe(e), rest: 90, w: segundosPorSerie(pide.r) };
  return enSemanas(n, r, al, bs => { if (!bs.length) bs.push({ t: 'Principal', tag: '', items: [] }); bs[Math.min(bloque, bs.length - 1)].items.push(enBlanco(n.ej[id], { id, s: pide.s, r: pide.r, w: segundosPorSerie(pide.r), per: pide.per, ...(pide.rest != null ? { rest: pide.rest } : {}) })) });
}
/** Pone otro ejercicio en el mismo lugar, con las mismas series, repeticiones, descanso, superserie y RIR. El porcentaje y la nota eran del anterior @param {Contenido} c @param {Lugar} r @param {string} id @param {any} e @param {Alcance} al */
export function cambiarEjercicio(c, r, id, e, al) {
  const nuevo = idLibre(c, r, e.id, al), n = copia(c), a = c.ej[id] || {}; n.ej[nuevo] ||= { ...datosDe(e), rest: a.rest ?? 90, w: a.w ?? 40 };
  return enSemanas(n, r, al, bs => { const p = lugarDe(bs, id); if (!p) return; const a = itemDe(c, bs[p.b].items[p.i]), seg = / s$/.test(a.r), otra = (e.unidad === 's') !== seg, r2 = otra ? (e.unidad === 's' ? '20 s' : '10') : a.r; bs[p.b].items[p.i] = enBlanco(n.ej[nuevo], { id: nuevo, s: a.s, r: r2, w: otra ? segundosPorSerie(r2) : a.w, rest: a.rest, per: a.per, ss: a.ss, rir: a.rir }) });
}
/** @param {Contenido} c @param {Lugar} r @param {string} id @param {Alcance} al */
export const quitarItem = (c, r, id, al) => enSemanas(c, r, al, bs => { const p = lugarDe(bs, id); if (p) bs[p.b].items.splice(p.i, 1) });
/** sube o baja un lugar; en el borde pasa al bloque vecino @param {Contenido} c @param {Lugar} r @param {string} id @param {1|-1} d @param {Alcance} al */
export const moverItem = (c, r, id, d, al) => enSemanas(c, r, al, bs => { const p = lugarDe(bs, id); if (!p) return; const L = bs[p.b].items, j = p.i + d; if (j >= 0 && j < L.length) { [L[p.i], L[j]] = [L[j], L[p.i]]; return } const v = bs[p.b + d]; if (!v) return; const [x] = L.splice(p.i, 1); delete x.ss; if (d > 0) v.items.unshift(x); else v.items.push(x) });
/** une un ejercicio con el de arriba como superserie, o lo separa @param {Contenido} c @param {Lugar} r @param {string} id @param {boolean} si @param {Alcance} al */
export const superserie = (c, r, id, si, al) => enSemanas(c, r, al, bs => { const p = lugarDe(bs, id); if (!p || !p.i) return; const L = bs[p.b].items, a = L[p.i - 1], x = L[p.i], de = (/** @type {any} */ y) => y.ss ?? (c.ej[y.id] || {}).ss; if (si) { const g = de(a) || 'g' + a.id.slice(0, 20); a.ss = g; x.ss = g } else x.ss = '' });

/* ---------- BLOQUES ---------- */
/** @param {Contenido} c @param {Lugar} r @param {string} t @param {string} tag @param {Alcance} al */
export const agregarBloque = (c, r, t, tag, al) => enSemanas(c, r, al, bs => { bs.push({ t, tag, items: [] }) });
/** @param {Contenido} c @param {Lugar} r @param {number} b @param {{t:string,tag:string}} v @param {Alcance} al */
export const cambiarBloque = (c, r, b, v, al) => enSemanas(c, r, al, bs => { if (bs[b]) Object.assign(bs[b], v) });
/** @param {Contenido} c @param {Lugar} r @param {number} b @param {Alcance} al */
export const quitarBloque = (c, r, b, al) => enSemanas(c, r, al, bs => { bs.splice(b, 1) });
/** @param {Contenido} c @param {Lugar} r @param {number} b @param {1|-1} d @param {Alcance} al */
export const moverBloque = (c, r, b, d, al) => enSemanas(c, r, al, bs => { if (bs[b] && bs[b + d]) [bs[b], bs[b + d]] = [bs[b + d], bs[b]] });

/* ---------- SEMANAS Y DÍAS ---------- */
/** vuelve a numerar las sesiones, y los nombres «Semana N», según un orden de semanas @param {Contenido} c @param {number[]} de qué semana vieja va en cada lugar */
function reordenar(c, de) { const n = copia(c); n.semanas = de.map((w, i) => { const s = copia(c.semanas[w - 1]); if (de.indexOf(w) !== i) delete s.o; if (/^Semana \d+$/.test(s.nombre || '')) s.nombre = 'Semana ' + (i + 1); return s }); n.ses = {}; de.forEach((w, i) => c.dias.forEach((_, d) => { n.ses[clave(i + 1, d + 1)] = copia(c.ses[clave(w, d + 1)] || []) })); return limpiar(n) }
const todas = (/** @type {Contenido} */ c) => c.semanas.map((_, i) => i + 1);
/** copia una semana justo después @param {Contenido} c @param {number} w */
export const duplicarSemana = (c, w) => reordenar(c, todas(c).flatMap(x => x === w ? [x, x] : [x]));
/** @param {Contenido} c @param {number} w */
export const quitarSemana = (c, w) => c.semanas.length < 2 ? c : reordenar(c, todas(c).filter(x => x !== w));
/** @param {Contenido} c @param {number} w @param {any} v */
export const cambiarSemana = (c, w, v) => { const n = copia(c); Object.assign(n.semanas[w - 1], v); return n };
/** @param {Contenido} c @param {any} v */
export function agregarDia(c, v) { const n = copia(c); n.dias.push({ calor: [], cardio: null, ...v, nuevo: true }); n.semanas.forEach((_, i) => { n.ses[clave(i + 1, n.dias.length)] = [{ t: 'Principal', tag: '', items: [] }] }); return n }
/** @param {Contenido} c @param {number} d @param {any} v */
export const cambiarDia = (c, d, v) => { const n = copia(c); Object.assign(n.dias[d - 1], v); return n };
/** Un día publicado se marca como quitado y conserva número y contenido: puede haber sesiones hechas o empezadas. El que nunca se publicó se borra del todo @param {Contenido} c @param {number} d */
export function quitarDia(c, d) { if (diasDe(c).length < 2) return c; const n = copia(c); if (!n.dias[d - 1].nuevo) { n.dias[d - 1].quitado = true; return n } return sacarDia(n, d) }
/** @param {Contenido} c @param {number} d */
function sacarDia(c, d) { const n = copia(c); n.dias.splice(d - 1, 1); n.ses = {}; c.semanas.forEach((_, i) => { let k = 0; c.dias.forEach((_x, j) => { if (j + 1 !== d) n.ses[clave(i + 1, ++k)] = copia(c.ses[clave(i + 1, j + 1)] || []) }) }); return limpiar(n) }

/* ---------- DE UNA VERSIÓN A LA SIGUIENTE ---------- */
/** Borrador que sigue a una versión publicada. o: qué semana era, para saber después si se corrió @param {Contenido} c */
export function paraEditar(c) { const n = copia(c); n.dias.forEach(d => { delete d.nuevo }); n.semanas.forEach((s, i) => { s.o = i + 1 }); return n }
/** Pone la fecha desde la que vale un día agregado y hasta la que valió uno borrado: las semanas que ya pasaron no cambian @param {Contenido} c @param {string} hoy @param {boolean} habia si ya tenía una versión publicada */
export function alPublicar(c, hoy, habia) { const n = copia(c); n.semanas.forEach(s => { delete s.o }); n.dias.forEach(d => { if (d.nuevo) { delete d.nuevo; if (habia) d.desde = hoy } if (d.quitado && !d.hasta) d.hasta = hoy }); return n }
/** Copia para empezar otro programa: sin los días borrados ni las fechas del original @param {Contenido} c */
export function comoNuevo(c) { let n = copia(c); for (let d = n.dias.length; d; d--) if (n.dias[d - 1].quitado) n = sacarDia(n, d); n.dias.forEach(d => { delete d.desde; delete d.hasta; d.nuevo = true }); n.semanas.forEach(s => { delete s.o }); return n }
/** Primera semana que cambió de lugar contra la versión publicada; 0 si ninguna @param {Contenido} c @param {number} n semanas que tenía */
export function corridas(c, n) { if (!c.semanas.some(s => s.o)) return 0; const i = c.semanas.findIndex((s, i) => s.o !== i + 1), w = i < 0 ? c.semanas.length + 1 : i + 1; return w <= n ? w : 0 }

/* ---------- REVISIÓN ANTES DE PUBLICAR ---------- */
/** Problemas que impiden publicar, en palabras @param {Contenido} c */
export function problemas(c) {
  /** @type {string[]} */ const o = [], D = diasDe(c), d = D.map(x => x.dow); if (new Set(d).size < d.length) o.push('Hay dos días del programa en el mismo día de la semana.');
  c.semanas.forEach((_, i) => D.forEach(x => { const L = (c.ses[clave(i + 1, x.n)] || []).flatMap(b => b.items), q = `Semana ${i + 1}, ${x.titulo || 'día ' + x.n}`; if (!L.length) o.push(`${q}: no tiene ejercicios.`); if (new Set(L.map(y => y.id)).size < L.length) o.push(`${q}: hay un ejercicio repetido con la misma clave.`);
    L.forEach(y => { const z = itemDe(c, y); if (!leerReps(z.r)) o.push(`${q}: revisá las repeticiones de ${z.n}.`); if (!(z.s >= 1 && z.s <= 12)) o.push(`${q}: revisá las series de ${z.n}.`); if (/^\d/.test(z.pct || '') && !rango(z.pct)) o.push(`${q}: revisá el porcentaje de ${z.n}.`) }) })); return o;
}
export { refDe };
