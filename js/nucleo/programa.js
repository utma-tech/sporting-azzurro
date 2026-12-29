// Programa: del contenido guardado en una versión a la sesión que ve cada jugador.
import { repsMedia, masDias, diasEntre, lunes, diaSemana, obj, leerReps, textoReps } from './util.js';
/** @typedef {{id:string,ref?:string,n:string,u:string,s:number,r:string,rest:number,w:number,d:string[],i:string[],per?:string,ss?:string,lift?:string,pct?:string,rir?:string,note?:string,p?:{c:number,k:string,i:string},kg?:number,pctObj?:number,cambio?:string,extra?:boolean,ahora?:string}} Item */
/** @typedef {{t:string,tag:string,items:Item[]}} Bloque */
/** @typedef {{sem:number,dia:number,bloques:Bloque[],calor:any[],cardio:any,titulo:string,dow:number}} Sesion */
/** @typedef {{semanas:any[],dias:any[],ej:Object<string,any>,ses:Object<string,any[]>,niveles?:Object<string,{texto:string,ej:Object<string,any>}>,doc?:any}} Contenido */
/** @typedef {{id:number,inicio:string|null,nivel:number,programa:string,etapa:string,version:number,contenido:Contenido}} Asignacion */

const BASE = { u: 'kg', rest: 90, w: 40, d: [], i: [] };
export const MUSCULOS = { quad: 'Cuádriceps', isq: 'Isquiotibiales', glu: 'Glúteos', add: 'Aductores', gem: 'Gemelos', sol: 'Sóleo', tib: 'Tibial', pec: 'Pecho', esp: 'Espalda', hom: 'Hombros', bic: 'Bíceps', tri: 'Tríceps', core: 'Core' };
export const BASICOS = { sq: 'Sentadilla', bp: 'Press de banca', hex: 'Peso muerto con barra', pm: 'Press militar' };
export const ETAPAS = { pretemporada: 'Pretemporada', temporada: 'Temporada', postemporada: 'Postemporada' };
export const clave = (/** @type {number} */ w, /** @type {number} */ d) => w + '-' + d;
export const refDe = (/** @type {any} */ x) => x.ref || x.id;
/** Días que el programa usa hoy, con su número. El que el preparador físico borra queda marcado y conserva su lugar: así no se corren los demás ni lo que ya se registró en ellos @param {Contenido} c @returns {any[]} */
export const diasDe = c => c.dias.flatMap((d, i) => d.quitado ? [] : [{ ...d, n: i + 1 }]);
/** Si una sesión de ese día cuenta en esa fecha: desde que se publicó el día hasta que se lo borró @param {any} d @param {string|null} f */
export const rige = (d, f) => !(d.quitado && (!d.hasta || !f || f >= d.hasta)) && !(d.desde && f && f < d.desde);
export const items = (/** @type {{bloques:Bloque[]}} */ s) => s.bloques.flatMap(b => b.items);
/** @param {Contenido} c @param {any} it @returns {Item} */
export const itemDe = (c, it) => { const x = { ...BASE, ...obj(c.ej && c.ej[it.id]), ...it }; if (!x.per) delete x.per; return x; };

/** @param {Contenido} c @param {number} w @param {number} d @returns {Sesion} */
export function sesion(c, w, d) {
  const dia = c.dias[d - 1] || {};
  return { sem: w, dia: d, titulo: dia.titulo || 'Día ' + d, dow: dia.dow || d, calor: dia.calor || [], cardio: dia.cardio || null,
    bloques: (c.ses[clave(w, d)] || []).map(b => ({ t: b.t, tag: b.tag || '', items: soltar((b.items || []).map((/** @type {any} */ x) => itemDe(c, x))) })) };
}
/** quien se quedó sin compañero al lado deja de ser superserie @param {Item[]} L */
export const soltar = L => L.map((x, i) => {
  if (!x.ss || [L[i - 1], L[i + 1]].some(y => y && y.ss === x.ss)) return x;
  const y = { ...x }; delete y.ss; if (y.note) { y.note = y.note.replace(/^Superserie con [^.]*\.\s*/, ''); if (!y.note) delete y.note } return y;
});

/** Cambia un ejercicio por otro de la biblioteca: conserva series y repeticiones, y toma nombre y unidad del nuevo. La carga pedida era para el anterior y no pasa: 100 kg de sentadilla con barra no son 100 kg con mancuerna @param {Item} x @param {string} alt @param {any} bib */
export function reemplazar(x, alt, bib) {
  const e = bib && bib[alt]; if (!e) return x;
  const y = { ...x, ref: alt, n: e.n, u: e.u || x.u, cambio: x.n }; delete y.note; if (!mismoBasico(refDe(x), alt)) { delete y.lift; delete y.pct; delete y.kg; delete y.pctObj }
  if (y.u === 's' && !/ s$/.test(y.r)) y.r = '20 s'; else if (y.u !== 's' && / s$/.test(y.r)) y.r = '10';
  return y;
}
const mismoBasico = (/** @type {string} */ a, /** @type {string} */ b) => a === b;

/** Aplica lo que el programa cambia según el nivel del jugador (inicial, intermedio o avanzado) @param {Sesion} s @param {Contenido} c @param {string} [nivel] @param {any} [bib] @returns {Sesion} */
export function porNivel(s, c, nivel, bib) {
  const E = nivel && c.niveles && c.niveles[nivel] && c.niveles[nivel].ej; if (!E || !Object.keys(E).length) return s;
  return { ...s, bloques: s.bloques.map(b => ({ ...b, items: b.items.map(x => {
    const k = E[x.id]; if (!k || (k.desde && s.sem < k.desde) || (k.hasta && s.sem > k.hasta)) return x;
    let y = k.alt ? reemplazar(x, k.alt, bib) : { ...x }; if (k.alt && y === x) return x; if (k.s) y.s = Math.min(y.s, k.s); if (k.r) y = conReps(y, k.r, k.per || (k.alt ? '' : y.per) || ''); if (k.nota) y.note = k.nota; delete y.cambio; return y;
  }) })) };
}
/** Lo que el PF pidió para un ejercicio de un jugador en una semana: lo de esa semana o, si no hay, lo de todas (sem 0). No se mezclan: la carga de uno no pasa al otro @param {any[]} L @param {string} item @param {number} dia @param {number} sem */
export function ajusteDe(L, item, dia, sem) { const de = L.filter(a => a.item === item && a.dia === dia), a = de.find(a => a.sem === sem) || de.find(a => !a.sem); return a ? a.cambio : null }
/** Aplica lo que el PF ajustó para ese jugador @param {Sesion} s @param {any[]} L @param {any} bib @returns {Sesion} */
export function adaptar(s, L, bib) {
  if (!L.some(a => a.dia === s.dia && (!a.sem || a.sem === s.sem))) return s;
  return { ...s, bloques: s.bloques.map(b => ({ ...b, items: soltar(b.items.map(x => {
    const c = ajusteDe(L, x.id, s.dia, s.sem); if (!c || !Object.keys(c).length) return x; if (c.quitar) return null;
    let y = c.alt ? reemplazar(x, c.alt, bib) : { ...x };
    if (c.s) y.s = c.s; if (c.rest != null) y.rest = c.rest; if (c.r) y = conReps(y, c.r, c.per || ''); if (c.kg) y.kg = c.kg; if (c.pct) y.pctObj = c.pct; if (c.nota) y.note = c.nota;
    return y;
  }).filter(x => !!x)) })).filter(b => b.items.length) };
}
/** cambia las repeticiones y ajusta el tiempo por serie y los contactos @param {any} x @param {string} r @param {string} per */
export function conReps(x, r, per) {
  const y = { ...x }, u = y.u === 's' && /\d$/.test(r) ? r + ' s' : r;
  y.w = Math.max(5, Math.min(300, Math.round(y.w * repsMedia(u) / repsMedia(y.r)))); y.r = u; if (per) y.per = per; else delete y.per;
  if (y.p) y.p = { ...y.p, c: parseInt(u) * (per ? 2 : 1) };
  return y;
}
/** tiempo por serie de un ejercicio nuevo, para estimar la duración @param {string} r */
export const segundosPorSerie = r => Math.max(10, Math.min(300, Math.round(repsMedia(r) * (/min$/.test(r) ? 60 : / s$/.test(r) ? 1 : 3.5))));

/** Un grupo es un ejercicio suelto o una superserie @param {Sesion} s */
export function grupos(s) {
  /** @type {{id:string,bi:number,n:number,xs:Item[]}[]} */ const o = []; let n = 0;
  s.bloques.forEach((b, bi) => b.items.forEach(x => { const l = o[o.length - 1]; if (x.ss && l && l.bi === bi && l.xs[0].ss === x.ss) l.xs.push(x); else o.push({ id: x.id, bi, n, xs: [x] }); n++ }));
  return o;
}
export const CALOR_MIN = 9; // minutos de entrada en calor
/** Duración estimada: entrada en calor, series con sus descansos, transiciones y aeróbico @param {Sesion} s */
export function minutos(s) {
  let seg = 0;
  for (const b of s.bloques) {
    const ya = new Set();
    for (const x of b.items) {
      if (ya.has(x)) continue; const g = x.ss ? b.items.filter(y => y.ss === x.ss) : [x]; g.forEach(y => ya.add(y));
      seg += Math.max(...g.map(y => y.s)) * (g.reduce((a, y) => a + y.w * (y.per ? 2 : 1), 0) + Math.max(...g.map(y => y.rest)));
    }
  }
  const calor = s.calor.length ? CALOR_MIN * 60 : 0, cardio = s.cardio && s.cardio.min ? (s.cardio.min + 1) * 60 : 0, trans = s.calor.length ? 8 * 60 : 3 * 60;
  return Math.round((seg + calor + cardio + trans) / 60);
}
/** Series por músculo en una semana: directas e indirectas @param {Contenido} c @param {number} w */
export function volumenSemanal(c, w) {
  /** @type {Object<string,{d:number,i:number}>} */ const o = {}; Object.keys(MUSCULOS).forEach(m => o[m] = { d: 0, i: 0 });
  diasDe(c).forEach(d => items(sesion(c, w, d.n)).forEach(x => { x.d.forEach(m => o[m] && (o[m].d += x.s)); x.i.forEach(m => o[m] && (o[m].i += x.s)) })); return o;
}
/** Contactos de saltos de un ejercicio @param {Item} x */
export const contactosDe = x => x.p ? x.p.c * x.s : 0;
/** Contactos de saltos por semana @param {Contenido} c @param {number} w */
export const contactos = (c, w) => diasDe(c).reduce((t, d) => t + items(sesion(c, w, d.n)).reduce((a, x) => a + contactosDe(x), 0), 0);

/* ---------- LO QUE QUEDA GUARDADO ---------- */
/** rutina con la que se hizo una sesión, para el historial @param {Sesion} s */
export const planHecho = s => items(s).map(comoEra);
const comoEra = (/** @type {Item} */ x) => ({ id: x.id, n: x.n, u: x.u, s: x.s, r: x.r, ...(x.per ? { per: x.per } : {}), ...(x.ref && x.ref !== x.id ? { ref: x.ref } : {}), ...(x.cambio ? { cambio: x.cambio } : {}) });
/** Un ejercicio tal como estaba al marcar su primera serie. Se guarda con ella: si después cambia la rutina, ese ejercicio se termina como se empezó @param {Item} x */
export const comoSeEmpezo = x => ({ ...comoEra(x), rest: x.rest, ...(x.lift ? { lift: x.lift } : {}), ...(x.pct ? { pct: x.pct } : {}), ...(x.rir ? { rir: x.rir } : {}) });
const sirve = (/** @type {any} */ e) => !!e && typeof e.n === 'string' && !!e.n && typeof e.u === 'string' && typeof e.r === 'string' && !!e.r && Number.isInteger(e.s) && e.s > 0 && e.s <= 20;
/** El ejercicio como se empezó, con lo que dice ahora la rutina en «ahora» si es distinto. La carga y la nota nuevas llegan solo si sigue siendo el mismo ejercicio @param {Item} x @param {any} e @returns {Item} */
function seguir(x, e) {
  const mismo = refDe(x) === refDe({ ...e, id: x.id }), /** @type {any} */ y = mismo ? { ...x } : { ...BASE, ...e, id: x.id }; if (!mismo && x.ss) y.ss = x.ss;
  Object.assign(y, { n: e.n, u: e.u, s: e.s, r: e.r }); if (e.per) y.per = e.per; else delete y.per;
  const ahora = !mismo ? x.n : x.s !== e.s || textoReps(x) !== textoReps(e) ? `${x.s} × ${textoReps(x)}` : ''; if (ahora) y.ahora = ahora; return y;
}
/** @param {any[]} plan @param {Sesion} s @returns {Sesion} */
export function desdePlan(plan, s) {
  const de = new Map(s.bloques.flatMap((b, i) => b.items.map(x => [x.id, { i, x }]))); let ult = 0;
  /** @type {Bloque[]} */ const bs = s.bloques.length ? s.bloques.map(b => ({ ...b, items: [] })) : [{ t: 'Sesión', tag: '', items: [] }];
  plan.forEach(p => { const q = de.get(p.id); if (q) ult = q.i; /** @type {any} */ const y = { ...BASE, ...(q ? q.x : {}), ...p }; if (q && refDe(p) !== refDe(q.x)) { delete y.lift; delete y.pct; delete y.note } bs[ult].items.push(y) }); // se hizo otro ejercicio: lo pedido para el original no vale
  return { ...s, bloques: bs.map(b => ({ ...b, items: soltar(b.items) })).filter(b => b.items.length) };
}
/** Lo que ya se marcó se ve siempre como se hizo, aunque el ejercicio ahora sea otro, tenga menos series o no esté más
 * @param {Sesion} s @param {Object<string,number>} hechas @param {(id:string)=>any} datosDe lo que se sabe de un ejercicio que no está en la rutina @param {(id:string)=>any} [empezado] cómo estaba al marcar la primera serie */
export function conHechas(s, hechas, datosDe, empezado = () => null) {
  const h = { ...hechas }, bs = s.bloques.map(b => ({ ...b, items: b.items.map(x => { const n = h[x.id] || 0; delete h[x.id]; if (!n) return x; const e = empezado(x.id), y = sirve(e) ? seguir(x, e) : x; return n > y.s ? { ...y, s: n } : y }) }));
  for (const id in h) { const g = empezado(id), e = sirve(g) ? g : datosDe(id); if (!bs.length) bs.push({ t: 'Registrado', tag: '', items: [] }); const x = { ...BASE, ...e, id, s: h[id], extra: true }; delete x.ss; bs[bs.length - 1].items.push(x) }
  return { ...s, bloques: bs };
}

/* ---------- ASIGNACIÓN Y FECHAS ---------- */
/** Qué tan específica es una asignación para un jugador: 3 propia, 2 de su grupo, 1 de su plantel, 0 de todo el club, -1 no le toca. Igual que _asignaciones_de en la base
 * @param {{player_id?:any,grupo_id?:any,plantel_id?:any}} a @param {{id:string,plantel_id?:any}} j @param {any[]} grupos */
export const nivelPara = (a, j, grupos) => a.player_id ? (a.player_id === j.id ? 3 : -1) : a.grupo_id ? (grupos.includes(a.grupo_id) ? 2 : -1) : a.plantel_id ? (a.plantel_id === j.plantel_id ? 1 : -1) : 0;
/** si una actividad del calendario es para ese jugador. Igual que jugador_traer en la base @param {any} a @param {{id:string,plantel_id?:any}} j @param {any[]} grupos */
export const leToca = (a, j, grupos) => a.player_id ? a.player_id === j.id : (!a.plantel_id || a.plantel_id === j.plantel_id) && (!a.grupo_id || grupos.includes(a.grupo_id));
export const largo = (/** @type {Asignacion} */ a) => a.contenido.semanas.length;
/** qué semana es ese día para un programa que empezó en esa fecha; 0 o menos: no empezó @param {string} inicio @param {string} dia */
export const semanaDel = (inicio, dia) => Math.floor(diasEntre(inicio, dia) / 7) + 1;
/** fecha de una sesión según el inicio del programa @param {string} inicio @param {number} sem @param {number} dow 1 es lunes */
export const fechaSesion = (inicio, sem, dow) => masDias(inicio, (sem - 1) * 7 + dow - 1);
/** Entre las asignaciones de un jugador, la que vale hoy: en curso antes que futura y futura antes que terminada; después la más específica y la más nueva
 * @param {Asignacion[]} L @param {string} hoy @returns {Asignacion|null} */
export function vigente(L, hoy) {
  const est = (/** @type {Asignacion} */ a) => { if (!a.inicio) return 1; const w = semanaDel(a.inicio, hoy); return w < 1 ? 2 : w > largo(a) ? 3 : 0 };
  const peso = (/** @type {Asignacion} */ a) => { const e = est(a); return e === 1 ? 0 : e }; // sin fecha: en curso
  return L.slice().sort((a, b) => peso(a) - peso(b) || (peso(a) === 2 ? diasEntre(b.inicio || hoy, a.inicio || hoy) : 0) || b.nivel - a.nivel || (b.inicio || '').localeCompare(a.inicio || '') || b.id - a.id)[0] || null;
}
/** Semana del programa: por fecha de inicio o, sin fecha, por el avance del jugador. 0: no empezó; más que el largo: terminó
 * @param {Asignacion} a @param {string} hoy @param {{sem?:number,wm?:string}} yo @param {(sem:number)=>boolean} entreno */
export function semanaActual(a, hoy, yo, entreno) {
  if (a.inicio) return Math.max(0, Math.min(largo(a) + 1, semanaDel(a.inicio, hoy)));
  let w = Math.min(largo(a), Math.max(1, yo.sem || 1)); const m = lunes(hoy);
  if (yo.wm && yo.wm < m && entreno(w)) w = Math.min(largo(a), w + 1);
  return w;
}
/** Fecha prevista de una sesión. La que el PF movió en el calendario manda. null: no hay referencia
 * @param {Asignacion} a @param {number} w @param {number} d @param {{hoy:string,sem:number,movidas?:any[]}} o */
export function fechaPrevista(a, w, d, o) {
  const m = (o.movidas || []).find(x => x.asig === a.id && x.sem === w && x.dia === d); if (m) return m.fecha;
  const dow = (a.contenido.dias[d - 1] || {}).dow || d;
  if (a.inicio) return fechaSesion(a.inicio, w, dow);
  return o.sem ? fechaSesion(lunes(o.hoy), w - o.sem + 1, dow) : null;
}
export { leerReps, textoReps, diaSemana };
