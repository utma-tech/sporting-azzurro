// Acciones de la sesión: marcar y corregir series, calor, pausas, alternativas, notas e instrucciones.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones, vibrar, calmo, sinSaltar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, aviso } from '../ui/hoja.js';
import { campo } from '../ui/piezas.js';
import { ajusteDe, comoSeEmpezo, grupos, items, porNivel, sesion } from '../nucleo/programa.js';
import { kSerie } from '../nucleo/datos.js';
import { equipo } from '../nucleo/nombres.js';
import { repsMin } from '../nucleo/util.js';
import { PESO_MAL, pesoEscrito } from '../nucleo/carga.js';
import { ui, abierto, olvidarAbierto, guardarUi, dibujar, deRef } from './nav.js';
import { vista, serie, foco, lleno, estaAbierto, ayuda, hechas, pesoPrevisto, coma, corto, malos, trabajo } from './entrenar.js';
import { empezar } from './inicio.js';
import { descansar, hayDescanso } from './cronometro.js';
import { APROX, kilosAprox } from '../nucleo/progresion.js';
/** @typedef {import('./modelo.js').Ref} Ref */
const LIM = /** @type {Object<string,[number,number]>} */ ({ rep: [1, 100], rir: [0, 10] });
const buscar = (/** @type {Ref} */ r, /** @type {string} */ id) => /** @type {any} */ (M.itemsDe(r).find(x => x.id === id));
/** si la sesión ya estaba terminada, sus totales se vuelven a calcular */
export function recalcular(/** @type {Ref} */ r) { if (!M.terminada(r)) return; const c = M.cuenta(r); J.guardar(M.kSes(r), { done: c.hechas, tot: c.tot, vol: c.vol }) }
const cambiar = (/** @type {number} */ sem, /** @type {number} */ dia) => { const r = vista(); if (!r) return; olvidarAbierto(); ui.r = { ...r, sem, dia }; guardarUi(); dibujar() };
const MAL = /** @type {Object<string,string>} */ ({ kg: PESO_MAL, rep: 'Revisá las repeticiones: un número entero, de 1 a 100. Si no la hiciste, dejala sin marcar.', rir: 'Revisá el RIR: de 0 a 10.' });
function marcar(/** @type {string} */ v, /** @type {any} */ el) {
  const r = vista(); if (!r) return; const [id, i] = v.split(':'), x = buscar(r, id), ap = i[0] === 'a', l = serie(r, id, i), on = !l.ok, k = kSerie(r.asig, r.sem + '-' + r.dia, id, i); if (!x) return;
  const mal = on && Object.keys(MAL).find(f => malos.has(`${id}:${i}:${f}`)); if (mal) { aviso(MAL[mal]); const e = $(`#i-${id}-${i}-${mal}`); if (e) e.focus(); return } // lo escrito no se cambia por el peso previsto: primero se corrige
  if (on) {
    empezar(r); /** @type {any} */ const c = { ok: true }; if (x.u === 'kg' && !l.kg) { const A = ayuda(x, r, M.historias()), t = ap ? trabajo(x, r, A) : null, p = ap ? kilosAprox(t, +i.slice(1)) : pesoPrevisto(x, r, +i, A); if (p) c.kg = coma(p) }
    if (l.rep == null) c.rep = String(ap ? APROX[+i.slice(1)][1] : repsMin(x.r)); if (!ap && !hechas(x, r)) J.guardar(`e/${r.asig}/${r.sem}-${r.dia}/${id}`, { hizo: comoSeEmpezo(x) }); J.guardar(k, c); if (M.enPausa(r)) reanudar(r);
  } else J.guardar(k, { ok: null });
  recalcular(r); vibrar(12); if (el) { el.classList.toggle('pop', on) }
  if (on && !ap && x.rest && !M.terminada(r)) descansar(x.rest, x.ss ? 'Superserie ' + x.ss : corto(x.n)); sinSaltar(el, dibujar); if (el && on) el.classList.add('pop'); if (!on || ap) return;
  const g = grupos(M.sesionDe(r)).find(g => g.xs.some(y => y.id === id)); if (g && lleno(g, r)) setTimeout(() => avanzar(r, g.id), 420); else subirPantalla(el.closest('.set')?.nextElementSibling);
}
/** grupo completo: se pliega y se abre el que sigue */
function avanzar(/** @type {Ref} */ r, /** @type {string} */ de) {
  const v = vista(); if (ui.tab !== 'entrenar' || !v || deRef(v) !== deRef(r) || M.terminada(r)) return; const G = grupos(M.sesionDe(r)), i = G.findIndex(g => g.id === de); if (i < 0 || !lleno(G[i], r)) return;
  const n = [...G.slice(i + 1), ...G.slice(0, i)].find(g => !lleno(g, r)); G[i].xs.forEach(x => delete abierto[x.id]); foco.g = n ? n.id : null; if (n) n.xs.forEach(x => delete abierto[x.id]); dibujar(); if (!n) return;
  let e = $('#g-' + n.id); if (e && n.bi !== G[i].bi) e = e.closest('.bk'); if (e) { const t = e.getBoundingClientRect().top; if (t < 110 || t > innerHeight * .45) e.scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' }) }
}
/** si el temporizador tapa la próxima serie, corre la pantalla */
const subirPantalla = (/** @type {any} */ e) => { if (!e) return; const t = $('#timer').getBoundingClientRect(), o = e.getBoundingClientRect().bottom - (t.top - 8); if (hayDescanso() && o > 0) scrollBy({ top: o, behavior: calmo() ? 'auto' : 'smooth' }) };
const pausas = (/** @type {Ref} */ r) => { const p = M.datoSes(r).pausas; return Array.isArray(p) ? p.map((/** @type {any[]} */ x) => [...x]) : [] };
export function reanudar(/** @type {Ref} */ r) { const P = pausas(r), u = P[P.length - 1]; if (u && !u[1]) { u[1] = J.hora(); J.guardar(M.kSes(r), { pausas: P }) } }
/** ejercicio original de la rutina, antes de que el jugador lo cambie @param {Ref} r @param {string} id */
function original(r, id) { const a = M.asignacion(r.asig), x = a && items(porNivel(sesion(a.contenido, r.sem, r.dia), a.contenido, (J.paquete.jugador || {}).nivel, J.paquete.ejercicios)).find(y => y.id === id), alt = (ajusteDe(J.paquete.adaptaciones.filter(y => y.asig === r.asig), id, r.dia, r.sem) || {}).alt, ref = alt || (x ? M.refDe(x) : id); return { ref, f: M.biblioteca()[ref], n: alt ? (M.biblioteca()[ref] || {}).n : x ? x.n : '' } }
/** Al cambiar de ejercicio, lo escrito y las aproximaciones eran del otro: se borran. Con una serie ya marcada no se puede cambiar @param {Ref} r @param {string} id */
function vaciar(r, id) {
  const S = M.series(r)[id], ses = r.sem + '-' + r.dia; for (const k of [...malos.keys()]) if (k.startsWith(id + ':')) malos.delete(k); if (!S) return;
  const L = /** @type {[string|number,any][]} */ ([]); S.trabajo.forEach((l, i) => { if (l && !l.ok) L.push([i, l]) }); S.aprox.forEach((l, i) => { if (l) L.push(['a' + i, l]) });
  for (const [i, l] of L) if (['ok', 'kg', 'rep', 'rir'].some(f => l[f] != null)) J.guardar(kSerie(r.asig, ses, id, i), { ok: null, kg: null, rep: null, rir: null });
}
acciones({
  verSemana: (_, el) => { const r = vista(); if (r) cambiar(+el.value, r.dia) }, verDia: v => { const r = vista(); if (r) cambiar(r.sem, +v) },
  abrirEj: v => { const r = vista(); if (!r) return; const g = grupos(M.sesionDe(r)).find(g => g.xs.some(x => x.id === v)); if (g) { abierto[v] = !estaAbierto(/** @type {any} */ (g.xs.find(x => x.id === v)), g); dibujar() } },
  abrirCalor: (_, el) => { abierto.calor = el.getAttribute('aria-expanded') !== 'true'; dibujar() },
  calor: v => { const r = vista(); if (!r) return; const k = `c/${r.asig}/${r.sem}-${r.dia}`, on = !J.dato(k)[v]; if (on) empezar(r); J.guardar(k, { [v]: on || null }); const L = M.sesionDe(r).calor; abierto.calor = !L.every((_, i) => J.dato(k)[i]); vibrar(10); dibujar() },
  marcar: (v, el) => { const a = /** @type {any} */ (document.activeElement); if (a && a.matches('input')) a.blur(); marcar(v, el) },
  serie: (v, el) => {
    const r = vista(); if (!r) return; const [id, i, f] = v.split(':'), t = el.value.trim(), bien = t === '' || (f === 'kg' ? pesoEscrito(t) !== null : /^\d+$/.test(t) && +t >= LIM[f][0] && +t <= LIM[f][1]);
    if (!bien) { malos.set(v, t); dibujar(); aviso(MAL[f]); return } malos.delete(v);
    const x = buscar(r, id), ses = r.sem + '-' + r.dia; J.guardar(kSerie(r.asig, ses, id, i), { [f]: t === '' ? null : t });
    if (f === 'kg' && t && x && i[0] !== 'a') for (let j = +i + 1; j < x.s; j++) { const l = serie(r, id, j); if (!l.kg && !l.ok) J.guardar(kSerie(r.asig, ses, id, j), { kg: t }) } // el peso se copia a las series que siguen vacías
    recalcular(r); dibujar();
  },
  descansar: v => { const [s, ...n] = v.split(':'); descansar(+s, n.join(':')) },
  pausar: () => { const r = vista(); if (!r) return; if (M.enPausa(r)) reanudar(r); else J.guardar(M.kSes(r), { pausas: [...pausas(r), [J.hora(), 0]] }); dibujar() },
  porQue: v => { const r = vista(), x = r && buscar(r, v); if (!r || !x) return; const A = ayuda(x, r, M.historias()); if (A.sug) abrirHoja('Por qué ese peso', html`<div class="stack"><p>${A.sug.por}</p><p class="mut">Es una orientación a partir de tus registros. Si la técnica no sale bien o algo molesta, usá menos peso.</p><button class="btn" data-a="cerrarHoja">Entendido</button></div>`) },
  comoSeHace: v => {
    const r = vista(), x = r && buscar(r, v), f = x && M.ficha(x); if (!f) return; const p = (/** @type {string} */ t, /** @type {any} */ c) => c ? html`<h3>${t}</h3><p>${c}</p>` : '';
    abrirHoja(f.n, html`${f.video ? html`<a class="btn alt" href="${f.video}" target="_blank" rel="noopener noreferrer">${ic('video', 19)}Ver video del club</a>` : ''}${x.note ? html`<p class="mut">${x.note}</p>` : ''}${p('Preparación', f.pr)}${p('Ejecución', f.ej)}${p('Error frecuente', f.er)}`);
  },
  cambiarEj: v => {
    const r = vista(); if (!r) return; const o = original(r, v), e = M.nota(r, v), L = ((o.f && o.f.alt) || []).filter((/** @type {string} */ a) => M.biblioteca()[a]);
    abrirHoja('Cambiar ejercicio', html`<div class="stack"><p class="mut">${L.length ? 'Estas alternativas trabajan lo mismo. Tu preparador físico va a ver cuál hiciste.' : 'Este ejercicio no tiene alternativas cargadas. Consultá a tu preparador físico.'}</p>${L.length ? campo('Motivo', 'motivo', e.motivo || 'Equipamiento ocupado', { ops: ['Equipamiento ocupado', 'No hay equipamiento', 'Molestia', 'Otro'].map(t => [t, t]) }) : ''}
    <section class="rows">${L.map((/** @type {string} */ a) => html`<button class="row" data-a="usarAlt" data-v="${v}:${a}"><span class="g"><b>${M.biblioteca()[a].n}</b><small>${equipo(M.biblioteca()[a].eq) || 'Sin equipamiento'}</small></span>${ic(e.alt === a ? 'check' : 'right', 18)}</button>`)}</section>${e.alt ? html`<button class="btn alt" data-a="usarAlt" data-v="${v}:">Volver a ${corto(o.n || 'original')}</button>` : ''}</div>`);
  },
  usarAlt: v => { const r = vista(); if (!r) return; const [id, alt] = v.split(':'), m = $('#motivo'), era = buscar(r, id); J.guardar(`e/${r.asig}/${r.sem}-${r.dia}/${id}`, { alt: alt || null, motivo: alt && m ? m.value : null }); const es = buscar(r, id); if (era && es && M.refDe(era) !== M.refDe(es)) vaciar(r, id); abierto[id] = true; cerrarHoja(); dibujar(); aviso(alt ? 'Ejercicio cambiado para esta sesión' : 'Volviste al ejercicio de la rutina') },
  notaEj: v => { const r = vista(), x = r && buscar(r, v); if (!r || !x) return; abrirHoja('Nota', html`<form class="stack" data-s="guardarNota" data-v="${v}"><p class="mut">${x.n}. La ve tu preparador físico.</p>${campo('Observación', 'tnota', M.nota(r, v).nota || '', { area: true, max: 500, ph: 'Por ejemplo: me molestó la rodilla en la última serie' })}<button class="btn">Guardar nota</button></form>`) },
  guardarNota: v => { const r = vista(); if (!r) return; J.guardar(`e/${r.asig}/${r.sem}-${r.dia}/${v}`, { nota: $('#tnota').value.trim() || null }); cerrarHoja(); dibujar() }
});
