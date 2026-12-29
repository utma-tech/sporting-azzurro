// Inicio: primero quién necesita atención; después cómo viene la semana comparada con la anterior.
import * as D from '../datos/panel.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { vacio, seg, ICONO, TIPOS } from '../ui/piezas.js';
import { barras, leyenda, tabla, ancho } from '../ui/graficos.js';
import { COLOR, enPalabras } from '../nucleo/alertas.js';
import { cargaMedia, cargaPorTipo, cumplimiento, cumplimientoJunto, enPeriodo } from '../nucleo/carga.js';
import { lunes, masDias, fechaCorta, fechaLarga, nf, plural, diasEntre } from '../nucleo/util.js';
import { ui, dibujar } from './nav.js';
import { activos, estadoDe, filtrar, filtrado, filtros, semanaDe, eventos, jugadoresDe, asistenciaDe, hace, avance } from './estado.js';
import { observacionesRecientes } from './observaciones.js';
export const DISP = { disponible: ['Disponible', 'ok'], limitado: ['Con límites', 'w'], no: ['No disponible', 'r'] };
export const etiquetaDisp = (/** @type {'disponible'|'limitado'|'no'} */ d, /** @type {string|null} */ hasta) => html`<span class="tag ${DISP[d][1]}">${DISP[d][0]}${hasta ? ` hasta el ${fechaCorta(hasta)}` : ''}</span>`;
export const luz = (/** @type {{nivel:'r'|'y'|'g'|'n',falta?:boolean}} */ s, texto = false) => html`<span class="dot ${s.nivel === 'n' ? '' : s.nivel}" ${texto ? '' : html`role="img" aria-label="${enPalabras(s)}"`}></span>${texto ? enPalabras(s) : ''}`;
/** @param {any[]} E estados con alertas */
function atencion(E) {
  const ORD = { r: 0, y: 1, n: 2 }, L = E.filter(e => e.al.length).sort((a, b) => ORD[/** @type {'r'} */ (a.al[0].nivel)] - ORD[/** @type {'r'} */ (b.al[0].nivel)] || b.al.length - a.al.length || a.j.name.localeCompare(b.j.name)), n = ui.todas ? L.length : 8;
  if (!L.length) return html`<section class="card bk"><h2>Necesitan atención</h2><p class="pad mut">Nadie pasa los límites de alerta en este momento. Quienes no cargaron datos figuran en gris en la lista de jugadores.</p></section>`;
  return html`<section class="card bk"><h2>Necesitan atención <span class="tag enc">${plural(L.length, 'jugador', 'jugadores')}</span></h2>${L.slice(0, n).map(e => html`<button class="ate" data-k="at-${e.j.id}" data-a="ir" data-v="jugadores/${e.j.id}"><span class="dot ${e.al[0].nivel === 'n' ? '' : e.al[0].nivel}" role="img" aria-label="${COLOR[/** @type {'r'} */ (e.al[0].nivel)]}"></span><b>${e.j.name}</b>${ic('right', 18)}<span class="mot">${e.al.map((/** @type {any} */ a) => html`<span>${a.titulo}<small>${a.regla}. ${a.datos}.</small></span>`)}</span></button>`)}
  ${L.length > n ? html`<div class="pie"><button class="lnk" data-a="verTodas">Ver los ${L.length}</button></div>` : ''}<p class="pie mut">Son avisos para conversar con el jugador. No son un diagnóstico. Los límites se cambian en <button class="lnk" data-a="limites">Límites de alertas</button></p></section>`;
}
/** diferencia con la semana pasada, en palabras. Sirve para lo que se mide sobre lo que ya tocaba @param {number|null} a @param {number|null} b @param {string} u */
export function dif(a, b, u) { if (b === null) return 'Sin datos de la semana pasada'; if (a === null) return `La semana pasada: ${b}${u ? ' %' : ''}`; const d = a - b; return d === 0 ? 'Igual que la semana pasada' : `${d > 0 ? '+' : '−'}${Math.abs(d)}${u && Math.abs(d) === 1 ? ' punto' : u} que la semana pasada` }
/** La carga se acumula día a día: un porcentaje contra una semana completa daría «−100 %» todos los lunes @param {number|null} b */
export const cargaAnterior = b => b ? `La semana pasada, completa: ${nf(b)} UA` : 'Sin carga la semana pasada';
const kpi = (/** @type {string} */ t, /** @type {any} */ v, /** @type {any} */ s, /** @type {any} */ d) => html`<div><span>${t}</span><b>${v}</b><p>${s}</p><p class="dif">${d}</p></div>`;
/** @param {number} lim @param {number} no */
const quienesNo = (lim, no) => [lim ? `${lim} con límites` : '', no ? plural(no, 'no disponible', 'no disponibles') : ''].filter(Boolean).join(', ') || 'Todos disponibles';
/** @param {D.Jugador[]} L */
function semana(L) {
  const l = lunes(D.hoy()), x = semanaDe(L, l, masDias(l, 6)), y = semanaDe(L, masDias(l, -7), masDias(l, -1), true), p = (/** @type {number|null} */ v) => v === null ? '–' : v + ' %';
  return html`<section class="kpis" aria-label="Esta semana">${kpi('Cumplimiento de gimnasio', p(x.cumpl), x.de ? `${x.n} de ${plural(x.de, 'sesión que ya tocaba', 'sesiones que ya tocaban')}` : 'Todavía no tocaba ninguna', dif(x.cumpl, y.cumpl, ' puntos'))}${kpi('Asistencia', p(x.asist.pct), x.asist.de ? `${x.asist.presente} de ${plural(x.asist.de, 'marcada', 'marcadas')}` : 'Sin asistencia marcada', dif(x.asist.pct, y.asist.pct, ' puntos'))}${kpi('Carga por jugador', x.carga === null ? '–' : html`${nf(x.carga)} <small>UA</small>`, 'Gimnasio, cancha y partidos', cargaAnterior(y.carga))}${kpi('Bienestar en verde', x.bien ? html`${x.verdes} <small>de ${x.bien}</small>` : '–', x.bien ? `${plural(x.bien, 'jugador cargó', 'jugadores cargaron')} datos` : 'Nadie cargó esta semana', y.bien ? `La semana pasada: ${y.verdes} de ${y.bien}` : 'Sin datos de la semana pasada')}${kpi('Disponibles', html`${x.disp} <small>de ${L.length}</small>`, quienesNo(x.limitados, x.no), dif(x.disp, y.disp, ''))}</section>`;
}
const NOMBRES = { gimnasio: 'Gimnasio', cancha: 'Cancha', partido: 'Partido' };
/** carga media por jugador, semana a semana @param {D.Jugador[]} L */
export function graficoPlantel(L, n = 8) {
  const l = lunes(D.hoy()), E = L.map(estadoDe), S = Array.from({ length: n }, (_, i) => { const a = masDias(l, (i - n + 1) * 7), b = masDias(a, 6), c = cargaMedia(E.map(e => cargaPorTipo(e.R.filter((/** @type {any} */ r) => enPeriodo(r, a, b))))); return { a, c: cumplimientoJunto(E.map(e => cumplimiento(e.P, D.hoy(), a, b))).pct, n: c.n, g: c.gimnasio, k: c.cancha, p: c.partido, t: c.total } });
  const pri = S.findIndex(s => s.t || s.c !== null), V = pri < 0 ? [] : S.slice(Math.min(pri, S.length - 4)); if (!V.length) return html`<section class="card"><h2>Carga semanal por jugador</h2><p class="mut">Todavía no hay sesiones registradas.</p></section>`;
  const hay = [['gimnasio', 'g'], ['cancha', 'k'], ['partido', 'p']].filter(([, k]) => V.some(s => s[/** @type {'g'} */ (k)]));
  return html`<section class="card"><h2>Carga semanal por jugador <small class="mut">(UA)</small></h2><p class="mut">Promedio del plantel. Abajo de cada semana, el cumplimiento de gimnasio.</p>${barras('plantel', V.map(s => ({ k: fechaCorta(s.a), full: 'Semana del ' + fechaCorta(s.a), v: s.n ? s.t : null, abajo: s.c === null ? '–' : s.c + ' %', fuerte: s.a === l, nota: s.a === l ? 'Semana en curso' : '', partes: [{ s: 'gimnasio', v: s.g }, { s: 'cancha', v: s.k }, { s: 'partido', v: s.p }] })), { W: ancho('#vista', 1.7 / 2.7), unidad: 'UA', lab: 'Carga semanal', nombres: NOMBRES, H: 210 })}${hay.length > 1 ? leyenda(hay.map(([s]) => [s, NOMBRES[/** @type {'cancha'} */ (s)]])) : ''}
  ${tabla(['Semana', 'Gimnasio', 'Cancha', 'Partido', 'Total', 'Cumplimiento'], V.map(s => [fechaCorta(s.a), nf(s.g), nf(s.k), nf(s.p), nf(s.t), s.c === null ? '–' : s.c + ' %']))}<p class="mut">Carga = esfuerzo (RPE) × minutos, en unidades arbitrarias (UA).</p></section>`;
}
/** lo que viene esta semana, para todos los roles */
export function agendaCorta(dias = 7) {
  const h = D.hoy(), L = eventos().filter(e => e.fecha >= h && e.fecha < masDias(h, dias) && e.tipo !== 'descanso').slice(0, 8);
  return html`<section class="card bk"><div class="bh"><h2>Próximos días</h2><button class="lnk" data-a="ir" data-v="calendario">Calendario</button></div>${L.length ? L.map(e => { const n = jugadoresDe(e).length; return html`<button class="row" data-a="abrirEvento" data-v="${e.k}">${ic(ICONO[/** @type {'cancha'} */ (e.tipo)])}<span class="g"><b>${e.titulo || TIPOS[/** @type {'cancha'} */ (e.tipo)]}</b><small>${e.fecha === h ? 'Hoy' : e.fecha === masDias(h, 1) ? 'Mañana' : fechaLarga(e.fecha)}${e.hora ? ` · ${e.hora}` : ''} · ${D.destino(e)} · ${plural(n, 'jugador', 'jugadores')}</small></span>${ic('right', 18)}</button>` }) : html`<p class="pad mut">No hay nada previsto.</p>`}</section>`;
}
let van = 1, turno = false;
/** La primera vez las secciones se dibujan de arriba hacia abajo, una por cuadro: todas juntas traban un celular lento. Después, siempre completas. Devuelve hasta cuál va @param {number} n */
function porPartes(n) {
  if (document.hidden) van = n; if (van < n && !turno) { turno = true; requestAnimationFrame(() => setTimeout(() => { turno = false; van++; dibujar() })) } return van;
}
function inicioPF() {
  const T = activos(), L = filtrar(T), E = L.map(estadoDe); if (!D.P.jugadores.length) return sinJugadores(); const va = porPartes(5);
  return html`${filtros()}${L.length ? html`${va > 1 ? atencion(E) : ''}${va > 2 ? semana(L) : ''}${va > 3 ? html`<div class="cols dost">${graficoPlantel(L)}${va > 4 ? agendaCorta() : html`<div></div>`}</div>` : ''}` : vacio('filtro', filtrado() ? 'Ningún jugador coincide con los filtros' : 'No hay jugadores activos', '', filtrado() ? html`<button class="btn sm" data-a="sinFiltros">Quitar filtros</button>` : '')}`;
}
export const sinJugadores = () => vacio('users', 'Todavía no hay jugadores', D.rol('pf', 'admin') ? 'Agregá al primero con su nombre y un PIN: con eso ya puede entrar a la app.' : 'El preparador físico o el administrador los agrega desde Jugadores.', D.rol('pf', 'admin') ? html`<button class="btn sm" data-a="altaJugador">${ic('plus', 18)}Agregar jugador</button>` : '');
/* ---------- DIRECTOR TÉCNICO Y ADMINISTRADOR ---------- */
function inicioDT() {
  const L = activos(); if (!L.length) return sinJugadores(); const h = D.hoy(), l = lunes(h), E = L.map(estadoDe), no = E.filter(e => e.disp !== 'disponible').sort((a, b) => (a.disp === 'no' ? 0 : 1) - (b.disp === 'no' ? 0 : 1)), par = D.funcion('cancha') ? eventos().find(e => e.tipo === 'partido' && e.fecha >= h) : null, K = par && D.funcion('convocatorias') ? D.P.convocados.filter(k => k.actividad_id === par.id) : [];
  const x = asistenciaDe(L, l, masDias(l, 6)), y = asistenciaDe(L, masDias(l, -7), masDias(l, -1)), t = K.filter(k => k.estado === 'titular').length, falta = par ? diasEntre(h, par.fecha) : 0;
  return html`${par ? html`<section class="card bk"><h2>Próximo partido <span class="tag enc">${falta === 0 ? 'Hoy' : falta === 1 ? 'Mañana' : `En ${falta} días`}</span></h2><button class="row" data-a="abrirEvento" data-v="${par.k}">${ic('partido')}<span class="g"><b>${par.titulo || 'Partido'}</b><small>${[fechaLarga(par.fecha), par.hora, par.lugar].filter(Boolean).join(' · ')}</small>${D.funcion('convocatorias') ? html`<small>${K.length ? `${plural(K.length, 'citado', 'citados')}: ${plural(t, 'titular', 'titulares')} y ${plural(K.length - t, 'suplente', 'suplentes')}` : 'Convocatoria sin armar'}</small>` : ''}</span>${ic('right', 18)}</button></section>` : ''}
  <section class="kpis" aria-label="Plantel">${kpi('Disponibles', html`${L.length - no.length} <small>de ${L.length}</small>`, quienesNo(no.filter(e => e.disp === 'limitado').length, no.filter(e => e.disp === 'no').length), '')}${kpi('Asistencia de la semana', x.pct === null ? '–' : x.pct + ' %', x.de ? `${x.presente} de ${plural(x.de, 'marcada', 'marcadas')}` : 'Sin asistencia marcada', dif(x.pct, y.pct, ' puntos'))}</section>
  <div class="cols"><section class="card bk"><h2>No disponibles o con límites</h2>${no.length ? no.map(e => html`<button class="row" data-a="ir" data-v="jugadores/${e.j.id}"><span class="g"><b>${e.j.name}</b><small>${[e.j.posicion, e.j.categoria].filter(Boolean).join(' · ')}</small></span>${etiquetaDisp(/** @type {'no'} */ (e.disp), e.hasta)}</button>`) : html`<p class="pad mut">Todos los jugadores están disponibles.</p>`}</section>${agendaCorta()}${D.rol('dt') ? observacionesRecientes() : ''}</div>`;
}
export function vistaInicio() { const pf = D.rol('pf'); return { t: 'Inicio', s: fechaLarga(D.hoy()), v: pf ? inicioPF() : inicioDT() } }
export { seg, hace, avance };
acciones({ verTodas: () => { ui.todas = true; dibujar() } });
