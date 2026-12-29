// Rutina de un jugador: lo que el PF ajusta solo para él, sin tocar el programa de los demás.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { html, $, acciones, pintar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja } from '../ui/hoja.js';
import { campo, seg, vacio } from '../ui/piezas.js';
import { ajusteDe, diasDe, porNivel, adaptar, items, minutos, sesion, refDe, BASICOS, vigente } from '../nucleo/programa.js';
import { SEMANA, descanso, kgf, num, plural } from '../nucleo/util.js';
import { PESO_MAL, pesoEscrito } from '../nucleo/carga.js';
import { ui, dibujar, olvidar } from './nav.js';
import { guardar, error, falta, valores } from './guardar.js';
import { bib, ejercicio, elegirEjercicio } from './biblioteca.js';
import { renglon } from './programas.js';
import { camposItem, leerItem } from './editor.js';
/** @typedef {import('./ficha.js').Ficha} Ficha */
/** lo que se está viendo @type {{j:D.Jugador,a:any,w:number,d:number,L:any[],base:any[],max:(l:any)=>number|null,serie:(l:any)=>string}|null} */ let V = null;
/** @param {Ficha} f */
export function vistaRutina(f) {
  const T = D.asignacionesDe(f.j), a = f.m.actual() || vigente(T, D.hoy()); if (!a) return vacio('list', 'No tiene un programa asignado', 'Asignale uno para poder adaptarlo.', html`<button class="btn sm" data-a="ir" data-v="programas">Ir a Programas</button>`);
  const c = a.contenido, n = c.semanas.length, w = Math.min(n, Math.max(1, ui.semR || f.m.semana(a) || 1)), Q = diasDe(c), d = (Q.find(x => x.n === ui.diaR) || Q[0]).n, L = f.x.adaptaciones.filter((/** @type {any} */ x) => x.asig_id === a.id), base = porNivel(sesion(c, w, d), c, f.j.nivel, bib()), con = adaptar(base, L.map((/** @type {any} */ x) => ({ asig: x.asig_id, dia: x.dia, item: x.item, sem: x.sem, cambio: x.cambio })), bib()), de = new Map(items(con).map(x => [x.id, x]));
  V = { j: f.j, a, w, d, L, base: items(base), max: f.m.maximo, serie: f.m.serieMax }; const tocados = new Set(L.map((/** @type {any} */ x) => x.dia + '/' + x.item)).size;
  return html`<p class="mut">${a.programa}, versión ${a.version}. Tocá un ejercicio para cambiarlo solo para ${f.j.name}. ${tocados ? `Tiene ${plural(tocados, 'ejercicio adaptado', 'ejercicios adaptados')}.` : 'Todavía no tiene cambios propios.'}</p>${semanas(c, w)}<div>${seg(Q.map(x => [x.n, SEMANA[(x.dow || 1) - 1]]), d, 'diaR', 'Día')}</div>
  <div class="hd"><h2>${base.titulo}</h2><span class="mut">unos ${minutos(con)} min</span></div>${base.bloques.map(b => html`<section class="card bk"><h2>${b.t}</h2>${b.items.map(x => { const y = de.get(x.id), prop = L.some((/** @type {any} */ z) => z.item === x.id && z.dia === d && (!z.sem || z.sem === w)); return y ? renglon({ ...y, kg: y.kg, pct: y.pctObj ? String(y.pctObj) : y.pct, lift: y.lift }, prop ? html`<span class="tag">Adaptado</span>` : '', 'adaptarItem') : html`<div class="it fuera" data-k="it-${x.id}"><button class="g" data-a="adaptarItem" data-v="${x.id}"><b>${x.n}</b><small>Quitado para ${f.j.name}</small></button><span class="tag w">Quitado</span></div>` })}</section>`)}`;
}
const semanas = (/** @type {any} */ c, /** @type {number} */ w) => html`<div class="sems" role="group" aria-label="Semana">${c.semanas.map((/** @type {any} */ s, /** @type {number} */ i) => html`<button aria-pressed="${String(i + 1 === w)}" data-a="semR" data-v="${i + 1}" title="${s.fase || ''}">S${i + 1}</button>`)}</div>`;
/** lo que se está editando y lo que había al abrirlo @type {{id:string,alt:string,visto:Object<string,any>}|null} */ let X = null;
const viendo = () => V;
const nombreAlt = () => X && X.alt ? (ejercicio(X.alt) || { nombre: X.alt }).nombre : '';
function hoja(/** @type {string} */ id, /** @type {any} */ alt) {
  const V = viendo(); if (!V) return; const x = V.base.find(y => y.id === id); if (!x) return; const mias = V.L.filter(z => z.item === id && z.dia === V.d), c = ajusteDe(V.L, id, V.d, V.w) || {}, solo = mias.some(z => z.sem === V.w); X = { id, alt: alt === undefined ? c.alt || '' : alt, visto: alt !== undefined && X && X.id === id ? X.visto : loMio(id) };
  const u = X.alt ? (bib()[X.alt] || {}).u || x.u : x.u, y = { ...x, u, s: c.s || x.s, r: c.r || (u === 's' && !/ s$/.test(x.r) ? '20 s' : u !== 's' && / s$/.test(x.r) ? '10' : x.r), per: c.r ? c.per || '' : x.per, rest: c.rest ?? x.rest }, max = V.max(X.alt && X.alt !== refDe(x) ? null : x.lift), otro = X.alt !== (c.alt || ''); // la carga guardada era para el otro ejercicio
  abrirHoja(x.n, html`<form data-s="guardarAdap" data-v="${id}" novalidate><p class="mut">Pedido en el programa: ${x.s} × ${x.r}${x.per ? ' por ' + x.per : ''}${x.pct ? `, ${x.pct}${/^\d/.test(x.pct) ? ' %' : ''}` : ''}.</p><div class="caja pad"><span class="mut">Ejercicio para ${V.j.name}</span><p><b>${nombreAlt() || x.n}</b></p><div class="fila"><button type="button" class="btn sm alt" data-a="cambiarAdap" data-v="${id}">${ic('swap', 18)}Cambiar por otro</button>${X.alt ? html`<button type="button" class="btn sm alt" data-a="volverAdap" data-v="${id}">Volver al original</button>` : ''}</div></div>${camposItem(y)}
  ${u === 'kg' || u === 'bw' ? html`<div class="dos">${campo('Carga objetivo (kg)', 'zk', c.kg && !otro ? kgf(c.kg) : '', { modo: 'decimal', max: 6 })}${x.lift && !X.alt ? campo('o % de su máximo', 'zt', !otro && c.pct || '', { modo: 'decimal', max: 5, ayuda: max ? `Su máximo estimado: ${kgf(max)} kg, ${V.serie(x.lift)}` : `Todavía no estimó su máximo de ${BASICOS[/** @type {'sq'} */ (x.lift)].toLowerCase()}` }) : ''}</div>` : ''}${campo('Indicación para el jugador', 'zn', c.nota || '', { area: true, max: 300 })}
  ${campo('Vale para', 'zw', solo ? V.w : 0, { ops: [[0, `Todas las semanas (${SEMANA[(V.a.contenido.dias[V.d - 1].dow || 1) - 1].toLowerCase()})`], [V.w, `Solo la semana ${V.w}`]] })}${error()}<button class="btn">Guardar</button><button type="button" class="btn alt bad" data-a="sacarAdap" data-v="${id}">Quitar este ejercicio de su rutina</button>${Object.keys(loMio(id)).length ? html`<button type="button" class="btn alt" data-a="borrarAdap" data-v="${id}">Volver a lo que pide el programa</button>` : ''}</form>`);
}
/** lo que hay ahora para un ejercicio, semana por semana (0: todas) @param {string} id @returns {Object<string,any>} */
const loMio = id => V ? Object.fromEntries(V.L.filter(z => z.item === id && z.dia === /** @type {any} */ (V).d && (!z.sem || z.sem === /** @type {any} */ (V).w)).map(z => [z.sem, z.cambio])) : {};
/** Guarda solo si nadie lo cambió desde que se abrió la ficha. cambio null: vuelve al programa
 * @param {string} id @param {number} sem @param {any} cambio @param {string} ok @param {any} [visto] */
const poner = (id, sem, cambio, ok, visto) => {
  const v = V; if (!v) return false; const de = { p_club: D.club.id, p_jugador: v.j.id, p_asig: v.a.id, p_dia: v.d, p_item: id, p_semana: v.w, p_sem: sem, p_cambio: cambio, p_visto: visto || (X && X.id === id ? X.visto : loMio(id)) };
  return guardar(() => C.llamar('adaptar', de), { ok, recargar: false, olvida: 'ficha/' + v.j.id, choque: x => { pend = { id, sem, cambio, ok, visto: x.datos.hay }; choque(v, id, x.datos) } });
};
/** @type {{id:string,sem:number,cambio:any,ok:string,visto:any}|null} */ let pend = null;
/** un cambio, en palabras @param {any} c @param {any} x el ejercicio del programa */
const enPalabras = (c, x) => c.quitar ? 'quitado de su rutina' : [c.alt ? (ejercicio(c.alt) || { nombre: c.alt }).nombre : '', c.s || c.r ? `${c.s || x.s} × ${c.r || x.r}` : '', c.rest !== undefined ? 'descanso ' + descanso(c.rest) : '', c.kg ? kgf(c.kg) + ' kg' : '', c.pct ? c.pct + ' %' : '', c.nota ? `«${c.nota}»` : ''].filter(Boolean).join(', ') || 'como pide el programa';
function choque(/** @type {any} */ v, /** @type {string} */ id, /** @type {{por:string|null,hay:Object<string,any>}} */ d) {
  olvidar('ficha/' + v.j.id); dibujar(); const x = v.base.find((/** @type {any} */ y) => y.id === id) || {}, K = Object.keys(d.hay), quien = d.por || 'Otra persona';
  abrirHoja('Otra persona cambió este ejercicio', html`<div class="stack"><p class="txt"><b>${quien}</b> ${K.length ? html`lo cambió mientras lo editabas. Ahora dice:` : 'lo volvió a lo que pide el programa mientras lo editabas.'}</p>${K.map(k => html`<p class="txt">${k === '0' ? 'Todas las semanas' : 'Semana ' + k}: ${enPalabras(d.hay[k], x)}.</p>`)}<button class="btn" data-a="dejarAdap">Dejarlo como está ahora</button><button class="btn alt" data-a="ponerAdap">Guardar mis cambios igual</button></div>`);
}
acciones({
  semR: v => { ui.semR = +v; dibujar() }, diaR: v => { ui.diaR = +v; dibujar() }, adaptarItem: id => hoja(id, undefined), volverAdap: id => hoja(id, ''),
  cambiarAdap: id => { if (!V) return; const x = V.base.find(y => y.id === id), A = ((ejercicio(refDe(x)) || { alternativas: [] }).alternativas).map(ejercicio).filter(e => e && e.activo); elegirEjercicio('Cambiar ' + x.n, e => hoja(id, e.id === refDe(x) ? '' : e.id), A.length ? html`<h3>Alternativas sugeridas</h3><section class="card rows caja">${A.map((/** @type {any} */ e) => html`<button class="row" data-a="elegirEj" data-v="${e.id}"><span class="g"><b>${e.nombre}</b></span>${ic('plus', 18)}</button>`)}</section>` : '') },
  guardarAdap: id => {
    if (!V || !X) return; const x = V.base.find(y => y.id === id), n = leerItem(); if (!n) return; const v = valores('zk zt zn zw'), kg = v.zk ? pesoEscrito(v.zk) : null, pct = v.zt ? num(v.zt) : null; if (v.zk && kg === null) return falta('zk', PESO_MAL); if (v.zt && (pct === null || pct < 20 || pct > 110)) return falta('zt', 'El porcentaje va de 20 a 110.'); if (kg && pct) return falta('zt', 'Elegí kilos o porcentaje, no los dos.');
    /** @type {any} */ const c = {}; if (X.alt) c.alt = X.alt; if (n.s !== x.s) c.s = n.s; if (n.r !== x.r || n.per !== (x.per || '')) { c.r = n.r; c.per = n.per } if (n.rest !== x.rest) c.rest = n.rest; if (kg) c.kg = kg; if (pct) c.pct = pct; if (v.zn) c.nota = v.zn;
    if (!Object.keys(c).length) { const hay = loMio(id); if (+v.zw && hay[0]) return poner(id, +v.zw, {}, 'Esa semana sigue el programa'); if (Object.keys(hay).length) return quitarla(id); const h = $('#herr'); if (h) pintar(h, 'No cambiaste nada respecto del programa.'); return } return poner(id, +v.zw, c, 'Rutina adaptada');
  },
  sacarAdap: id => poner(id, $('#zw') ? +$('#zw').value : 0, { quitar: true }, 'Ejercicio quitado de su rutina'), borrarAdap: id => quitarla(id),
  dejarAdap: () => { pend = null; cerrarHoja() }, ponerAdap: () => { const p = pend; if (p) return poner(p.id, p.sem, p.cambio, p.ok, p.visto) }
});
const quitarla = (/** @type {string} */ id) => poner(id, 0, null, 'Volvió a lo que pide el programa');
