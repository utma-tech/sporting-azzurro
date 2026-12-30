// Inicio: primero quién necesita atención; después cómo viene la semana comparada con la anterior.
import * as D from '../datos/panel.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { vacio, seg, barra, ICONO, TIPOS } from '../ui/piezas.js';
import { iniciales } from '../ui/tema.js';
import { barras, leyenda, tabla, ancho } from '../ui/graficos.js';
import { COLOR, enPalabras } from '../nucleo/alertas.js';
import { cargaMedia, cargaPorTipo, cumplimiento, cumplimientoJunto, enPeriodo } from '../nucleo/carga.js';
import { SEMANA, lunes, masDias, fechaCorta, fechaLarga, nf, plural, diasEntre } from '../nucleo/util.js';
import { ui, dibujar } from './nav.js';
import { activos, estadoDe, esPara, filtrar, filtrado, filtros, semanaDe, eventos, jugadoresDe, asistenciaDe, hace, avance } from './estado.js';
import { largo } from '../nucleo/programa.js';
import { observacionesRecientes } from './observaciones.js';
export const DISP = { disponible: ['Disponible', 'ok'], limitado: ['Con límites', 'w'], no: ['No disponible', 'r'] };
export const etiquetaDisp = (/** @type {'disponible'|'limitado'|'no'} */ d, /** @type {string|null} */ hasta) => html`<span class="tag ${DISP[d][1]}">${DISP[d][0]}${hasta ? ` hasta el ${fechaCorta(hasta)}` : ''}</span>`;
export const luz = (/** @type {{nivel:'r'|'y'|'g'|'n',falta?:boolean}} */ s, texto = false) => html`<span class="dot ${s.nivel === 'n' ? '' : s.nivel}" ${texto ? '' : html`role="img" aria-label="${enPalabras(s)}"`}></span>${texto ? enPalabras(s) : ''}`;
/** iniciales del jugador, con el punto del bienestar si se pasa @param {string} n @param {any} [punto] */
export const cara = (n, punto) => html`<span class="avt"><span aria-hidden="true">${iniciales(n)}</span>${punto || ''}</span>`;
/** el nombre de pila y el apellido se distinguen por el peso; el texto queda igual @param {string} n */
export const nombre = n => { const [a, ...r] = n.trim().split(/\s+/); return r.length ? html`<span class="nm">${a}</span> ${r.join(' ')}` : a };
/** de qué se trata cada alerta, para verlas por tema */
const TEMA = { bienestar: 'Bienestar', molestia: 'Bienestar', sin_registro: 'Sin registros', disponibilidad: 'Disponibilidad', ausencias: 'Ausencias', carga: 'Carga' };
const TONO = { r: 'r', y: 'w', n: 'g' };
/** @param {any[]} E estados con alertas */
function atencion(E) {
  const ORD = { r: 0, y: 1, n: 2 }, T = E.filter(e => e.al.length).sort((a, b) => ORD[/** @type {'r'} */ (a.al[0].nivel)] - ORD[/** @type {'r'} */ (b.al[0].nivel)] || b.al.length - a.al.length || a.j.name.localeCompare(b.j.name)), de = (/** @type {any} */ e) => new Set(e.al.map((/** @type {any} */ a) => TEMA[/** @type {'carga'} */ (a.tipo)])), temas = [...new Set(Object.values(TEMA))].map(t => ({ t, n: T.filter(e => de(e).has(t)).length })).filter(x => x.n), tema = temas.some(x => x.t === ui.tema) ? ui.tema : '', L = tema ? T.filter(e => de(e).has(tema)) : T, n = ui.todas ? L.length : 8;
  const nv = (/** @type {any} */ e) => /** @type {'r'|'y'|'n'} */ (e.al[0].nivel), hay = /** @type {('r'|'y'|'n')[]} */ (Object.keys(ORD)).map(k => ({ k, n: L.filter(e => nv(e) === k).length })).filter(x => x.n);
  if (!T.length) return html`<section class="card bk ate-c ancho"><h2>Necesitan atención</h2><p class="pad mut">Nadie pasa los límites de alerta en este momento. Quienes no cargaron datos figuran en gris en la lista de jugadores.</p></section>`;
  return html`<section class="card bk ate-c ancho"><h2>Necesitan atención <span class="cuenta">${hay.map(x => html`<span class="tag ${TONO[x.k]}">${x.n} ${x.k === 'n' ? 'sin datos' : `en ${COLOR[x.k].toLowerCase()}`}</span>`)}</span></h2>${temas.length > 1 ? html`<div class="pils" role="group" aria-label="Tema de la alerta">${[{ t: '', n: T.length }, ...temas].map(x => html`<button aria-pressed="${String(x.t === tema)}" data-a="temaAlerta" data-v="${x.t}">${x.t || 'Todas'}<small>${x.n}</small></button>`)}</div>` : ''}${L.slice(0, n).map(e => html`<button class="ate ${nv(e)}" data-k="at-${e.j.id}" data-a="ir" data-v="jugadores/${e.j.id}">${cara(e.j.name, html`<span class="dot ${nv(e) === 'n' ? '' : nv(e)}" role="img" aria-label="${COLOR[nv(e)]}"></span>`)}<b>${e.j.name}</b><span class="fin">${ic('right', 18)}</span><span class="mot">${e.al.map((/** @type {any} */ a) => html`<span>${a.titulo}<small>${a.regla}. ${a.datos}.</small></span>`)}</span></button>`)}
  ${L.length > n ? html`<div class="pie"><button class="lnk" data-a="verTodas">Ver los ${L.length}</button></div>` : ''}<p class="pie mut">Son avisos para conversar con el jugador. No son un diagnóstico. Los límites se cambian en <button class="lnk" data-a="limites">Límites de alertas</button></p></section>`;
}
/** diferencia con la semana pasada, en palabras. Sirve para lo que se mide sobre lo que ya tocaba @param {number|null} a @param {number|null} b @param {string} u */
export function dif(a, b, u) { if (b === null) return 'Sin datos de la semana pasada'; if (a === null) return `La semana pasada: ${b}${u ? ' %' : ''}`; const d = a - b; return d === 0 ? 'Igual que la semana pasada' : `${d > 0 ? '+' : '−'}${Math.abs(d)}${u && Math.abs(d) === 1 ? ' punto' : u} que la semana pasada` }
/** La carga se acumula día a día: un porcentaje contra una semana completa daría «−100 %» todos los lunes @param {number|null} b */
export const cargaAnterior = b => b ? `La semana pasada, completa: ${nf(b)} UA` : 'Sin carga la semana pasada';
/** @param {string} icono @param {string} t @param {any} v @param {any} s @param {any} d @param {{a?:number|null,b?:number|null,barra?:[number,number],c?:string}} [o] a y b: hoy y la semana pasada, para medidas donde más es mejor */
const kpi = (icono, t, v, s, d, o = {}) => { const x = o.a == null || o.b == null || o.a === o.b ? '' : o.a > o.b ? 'sube' : 'baja'; return html`<div class="${o.c || ''}"><div class="kt">${ic(icono, 19)}<span>${t}</span></div><b>${v}</b>${o.barra ? barra(...o.barra) : ''}<p>${s}</p><p class="dif ${x}">${d}</p></div>` };
/** @param {number} lim @param {number} no */
const quienesNo = (lim, no) => [lim ? `${lim} con límites` : '', no ? plural(no, 'no disponible', 'no disponibles') : ''].filter(Boolean).join(', ') || 'Todos disponibles';
/** lo que hay en el calendario para estos jugadores entre dos fechas @param {D.Jugador[]} L @param {string} a @param {string} b */
const previstas = (L, a, b) => eventos().filter(e => e.fecha >= a && e.fecha <= b && e.tipo !== 'descanso' && (D.funcion('cancha') || (e.tipo !== 'cancha' && e.tipo !== 'partido')) && L.some(j => esPara(e, j)));
/** @param {D.Jugador[]} L */
function semana(L) {
  const l = lunes(D.hoy()), x = semanaDe(L, l, masDias(l, 6)), y = semanaDe(L, masDias(l, -7), masDias(l, -1), true), p = (/** @type {number|null} */ v) => v === null ? '–' : v + ' %', S = previstas(L, l, masDias(l, 6)), T = /** @type {'cancha'[]} */ (['gimnasio', 'cancha', 'partido', 'evaluacion']).map(t => ({ t, n: S.filter(e => e.tipo === t).length })).filter(z => z.n);
  return html`<section class="kpis seis" aria-label="Esta semana">${kpi('users', 'Disponibles', html`${x.disp} <small>de ${L.length}</small>`, quienesNo(x.limitados, x.no), dif(x.disp, y.disp, ''), { a: x.disp, b: y.disp })}${kpi('cal', 'Sesiones de la semana', S.length, T.map(z => `${z.n} de ${TIPOS[z.t].toLowerCase()}`).join(', ') || 'Nada previsto', `La semana pasada: ${previstas(L, masDias(l, -7), masDias(l, -1)).length}`)}${kpi('test', 'Asistencia', p(x.asist.pct), x.asist.de ? `${x.asist.presente} de ${plural(x.asist.de, 'marcada', 'marcadas')}` : 'Sin asistencia marcada', dif(x.asist.pct, y.asist.pct, ' puntos'), { a: x.asist.pct, b: y.asist.pct, barra: [x.asist.presente, x.asist.de], c: 'tq' })}${kpi('gym', 'Cumplimiento de gimnasio', p(x.cumpl), x.de ? `${x.n} de ${plural(x.de, 'sesión que ya tocaba', 'sesiones que ya tocaban')}` : 'Todavía no tocaba ninguna', dif(x.cumpl, y.cumpl, ' puntos'), { a: x.cumpl, b: y.cumpl, barra: [x.n, x.de] })}${kpi('heart', 'Bienestar en verde', x.bien ? html`${x.verdes} <small>de ${x.bien}</small>` : '–', x.bien ? `${plural(x.bien, 'jugador cargó', 'jugadores cargaron')} datos` : 'Nadie cargó esta semana', y.bien ? `La semana pasada: ${y.verdes} de ${y.bien}` : 'Sin datos de la semana pasada')}${kpi('chart', 'Carga por jugador', x.carga === null ? '–' : html`${nf(x.carga)} <small>UA</small>`, 'Gimnasio, cancha y partidos', cargaAnterior(y.carga))}</section>`;
}
const NOMBRES = { gimnasio: 'Gimnasio', cancha: 'Cancha', partido: 'Partido' };
/** carga media por jugador, semana a semana @param {D.Jugador[]} L */
export function graficoPlantel(L, n = 8) {
  const l = lunes(D.hoy()), E = L.map(estadoDe), S = Array.from({ length: n }, (_, i) => { const a = masDias(l, (i - n + 1) * 7), b = masDias(a, 6), c = cargaMedia(E.map(e => cargaPorTipo(e.R.filter((/** @type {any} */ r) => enPeriodo(r, a, b))))); return { a, c: cumplimientoJunto(E.map(e => cumplimiento(e.P, D.hoy(), a, b))).pct, n: c.n, g: c.gimnasio, k: c.cancha, p: c.partido, t: c.total } });
  const pri = S.findIndex(s => s.t || s.c !== null), V = pri < 0 ? [] : S.slice(Math.min(pri, S.length - 4)); if (!V.length) return html`<section class="card ancho"><h2>Carga semanal por jugador</h2><p class="mut">Todavía no hay sesiones registradas.</p></section>`;
  const hay = [['gimnasio', 'g'], ['cancha', 'k'], ['partido', 'p']].filter(([, k]) => V.some(s => s[/** @type {'g'} */ (k)]));
  return html`<section class="card ancho"><h2>Carga semanal por jugador <small class="mut">(UA)</small></h2><p class="mut">Promedio del plantel. Abajo de cada semana, el cumplimiento de gimnasio.</p>${barras('plantel', V.map(s => ({ k: fechaCorta(s.a), full: 'Semana del ' + fechaCorta(s.a), v: s.n ? s.t : null, abajo: s.c === null ? '–' : s.c + ' %', fuerte: s.a === l, nota: s.a === l ? 'Semana en curso' : '', partes: [{ s: 'gimnasio', v: s.g }, { s: 'cancha', v: s.k }, { s: 'partido', v: s.p }] })), { W: ancho('#vista', innerWidth < 1240 ? 1 : 1.7 / 2.7), unidad: 'UA', lab: 'Carga semanal', nombres: NOMBRES, H: 210 })}${hay.length > 1 ? leyenda(hay.map(([s]) => [s, NOMBRES[/** @type {'cancha'} */ (s)]])) : ''}
  ${tabla(['Semana', 'Gimnasio', 'Cancha', 'Partido', 'Total', 'Cumplimiento'], V.map(s => [fechaCorta(s.a), nf(s.g), nf(s.k), nf(s.p), nf(s.t), s.c === null ? '–' : s.c + ' %']))}<p class="mut">Carga = esfuerzo (RPE) × minutos, en unidades arbitrarias (UA).</p></section>`;
}
/** lo que viene esta semana, para todos los roles */
export function agendaCorta(dias = 7) {
  const h = D.hoy(), L = eventos().filter(e => e.fecha >= h && e.fecha < masDias(h, dias) && e.tipo !== 'descanso').slice(0, 8);
  return html`<section class="card bk"><div class="bh"><h2>Próximos días</h2><button class="lnk" data-a="ir" data-v="calendario">Calendario</button></div>${L.length ? L.map(e => { const n = jugadoresDe(e).length; return html`<button class="row" data-a="abrirEvento" data-v="${e.k}"><span class="oculto">${fechaLarga(e.fecha)}</span><span class="fch ${e.fecha === h ? 'hoy' : ''}" aria-hidden="true"><small>${SEMANA[diasEntre(lunes(e.fecha), e.fecha)].slice(0, 3)}</small><b>${+e.fecha.slice(8)}</b></span><span class="g"><b>${e.titulo || TIPOS[/** @type {'cancha'} */ (e.tipo)]}</b><small class="tp"><i class="s-${e.tipo}"></i>${[e.fecha === h ? 'Hoy' : e.fecha === masDias(h, 1) ? 'Mañana' : '', TIPOS[/** @type {'cancha'} */ (e.tipo)], e.hora].filter(Boolean).join(' · ')}</small><small>${D.destino(e)} · ${plural(n, 'jugador', 'jugadores')}</small></span>${ic('right', 18)}</button>` }) : html`<p class="pad mut">No hay nada previsto.</p>`}</section>`;
}
/** los programas que el plantel está siguiendo hoy y cuánto se viene cumpliendo cada uno @param {any[]} E */
function enCurso(E) {
  /** @type {Map<number,{sem:number[],de:number,C:any[]}>} */ const G = new Map();
  for (const e of E) { const a = e.actual, w = a ? e.m.semana(a) : 0, de = a ? largo(a) : 0; if (!a || w < 1 || w > de) continue; const x = D.P.asig.find(y => y.id === a.id); if (!x) continue; const g = G.get(x.programa_id) || { sem: [], de, C: [] }; g.sem.push(w); g.C.push(cumplimiento(e.m.previstas(a), D.hoy())); G.set(x.programa_id, g) }
  const L = [...G].sort((a, b) => b[1].sem.length - a[1].sem.length);
  return html`<section class="card bk"><div class="bh"><h2>Programas en curso</h2><button class="lnk" data-a="ir" data-v="programas">Programas</button></div>${L.length ? L.map(([id, g]) => { const c = cumplimientoJunto(g.C), a = Math.min(...g.sem), b = Math.max(...g.sem); return html`<button class="row prog" data-k="pr${id}" data-a="ir" data-v="programas/${id}">${ic('list')}<span class="g"><b>${D.nombrePrograma(id)}</b><span>${c.pct === null ? '–' : c.pct + ' %'}</span><small>${plural(g.sem.length, 'jugador', 'jugadores')} · ${a === b ? `semana ${a}` : `semanas ${a} a ${b}`} de ${g.de}</small>${barra(c.pct || 0, 100)}</span></button>` }) : html`<p class="pad mut">Nadie está siguiendo un programa en este momento.</p>`}</section>`;
}
/** las últimas sesiones que registraron los jugadores @param {any[]} E */
function actividad(E) {
  const L = E.flatMap(e => e.R.filter((/** @type {any} */ r) => r.fin && r.fecha).map((/** @type {any} */ r) => ({ j: e.j, r }))).sort((a, b) => b.r.fecha.localeCompare(a.r.fecha) || a.j.name.localeCompare(b.j.name)).slice(0, 6), T = eventos();
  const que = (/** @type {any} */ r) => { const v = T.find(e => r.asig ? e.asig === r.asig && e.sem === r.sem && e.dia === r.dia : r.act && String(e.id) === String(r.act)); return (v && v.titulo) || TIPOS[/** @type {'cancha'} */ (r.tipo)] };
  return html`<section class="card bk"><h2>Actividad reciente</h2>${L.length ? L.map(({ j, r }) => html`<button class="row" data-k="ar-${j.id}-${r.clave}" data-a="ir" data-v="jugadores/${j.id}/sesiones">${cara(j.name)}<span class="g"><b>${j.name}</b><small>${[que(r), r.rpe !== null ? `esfuerzo ${r.rpe}` : '', r.min !== null ? `${r.min}\u00a0min` : ''].filter(Boolean).join(' · ')}</small></span><span class="cuando">${hace(r.fecha)}</span></button>`) : html`<p class="pad mut">Todavía no hay sesiones registradas.</p>`}</section>`;
}
let van = 1, turno = false;
/** La primera vez las secciones se dibujan de arriba hacia abajo, una por cuadro: todas juntas traban un celular lento. Después, siempre completas. Devuelve hasta cuál va @param {number} n */
function porPartes(n) {
  if (document.hidden) van = n; if (van < n && !turno) { turno = true; requestAnimationFrame(() => setTimeout(() => { turno = false; van++; dibujar() })) } return van;
}
function inicioPF() {
  const T = activos(), L = filtrar(T), E = L.map(estadoDe); if (!D.P.jugadores.length) return sinJugadores(); const va = porPartes(5);
  const cel = matchMedia('(max-width:759px)').matches; // en el celular las alertas van arriba de los indicadores: se dibuja primero lo de arriba, así nada cambia de lugar
  return html`${filtros()}${L.length ? html`<div class="tablero">${va > (cel ? 2 : 1) ? semana(L) : ''}<div class="tcol">${va > (cel ? 1 : 2) ? atencion(E) : ''}${va > 3 ? graficoPlantel(L) : ''}</div><div class="tcol">${va > 4 ? html`${agendaCorta()}<div class="stack">${enCurso(E)}${actividad(E)}</div>` : ''}</div></div>` : vacio('filtro', filtrado() ? 'Ningún jugador coincide con los filtros' : 'No hay jugadores activos', '', filtrado() ? html`<button class="btn sm" data-a="sinFiltros">Quitar filtros</button>` : '')}`;
}
export const sinJugadores = () => vacio('users', 'Todavía no hay jugadores', D.rol('pf', 'admin') ? 'Agregá al primero con su nombre y un PIN: con eso ya puede entrar a la app.' : 'El preparador físico o el administrador los agrega desde Jugadores.', D.rol('pf', 'admin') ? html`<button class="btn sm" data-a="altaJugador">${ic('plus', 18)}Agregar jugador</button>` : '');
/* ---------- DIRECTOR TÉCNICO Y ADMINISTRADOR ---------- */
function inicioDT() {
  const L = activos(); if (!L.length) return sinJugadores(); const h = D.hoy(), l = lunes(h), E = L.map(estadoDe), no = E.filter(e => e.disp !== 'disponible').sort((a, b) => (a.disp === 'no' ? 0 : 1) - (b.disp === 'no' ? 0 : 1)), par = D.funcion('cancha') ? eventos().find(e => e.tipo === 'partido' && e.fecha >= h) : null, K = par && D.funcion('convocatorias') ? D.P.convocados.filter(k => k.actividad_id === par.id) : [];
  const x = asistenciaDe(L, l, masDias(l, 6)), y = asistenciaDe(L, masDias(l, -7), masDias(l, -1)), t = K.filter(k => k.estado === 'titular').length, falta = par ? diasEntre(h, par.fecha) : 0;
  return html`${par ? html`<section class="card bk"><h2>Próximo partido <span class="tag enc">${falta === 0 ? 'Hoy' : falta === 1 ? 'Mañana' : `En ${falta} días`}</span></h2><button class="row" data-a="abrirEvento" data-v="${par.k}"><span class="fch ${falta ? '' : 'hoy'}" aria-hidden="true"><small>${SEMANA[diasEntre(lunes(par.fecha), par.fecha)].slice(0, 3)}</small><b>${+par.fecha.slice(8)}</b></span><span class="g"><b>${par.titulo || 'Partido'}</b><small>${[fechaLarga(par.fecha), par.hora, par.lugar].filter(Boolean).join(' · ')}</small>${D.funcion('convocatorias') ? html`<small>${K.length ? `${plural(K.length, 'citado', 'citados')}: ${plural(t, 'titular', 'titulares')} y ${plural(K.length - t, 'suplente', 'suplentes')}` : 'Convocatoria sin armar'}</small>` : ''}</span>${ic('right', 18)}</button></section>` : ''}
  <section class="kpis" aria-label="Plantel">${kpi('users', 'Disponibles', html`${L.length - no.length} <small>de ${L.length}</small>`, quienesNo(no.filter(e => e.disp === 'limitado').length, no.filter(e => e.disp === 'no').length), '')}${kpi('test', 'Asistencia de la semana', x.pct === null ? '–' : x.pct + ' %', x.de ? `${x.presente} de ${plural(x.de, 'marcada', 'marcadas')}` : 'Sin asistencia marcada', dif(x.pct, y.pct, ' puntos'), { a: x.pct, b: y.pct, barra: [x.presente, x.de], c: 'tq' })}</section>
  <div class="cols"><div class="stack"><section class="card bk"><h2>No disponibles o con límites</h2>${no.length ? no.map(e => html`<button class="row" data-a="ir" data-v="jugadores/${e.j.id}">${cara(e.j.name)}<span class="g"><b>${e.j.name}</b><small>${[e.j.posicion, e.j.categoria].filter(Boolean).join(' · ')}</small></span>${etiquetaDisp(/** @type {'no'} */ (e.disp), e.hasta)}</button>`) : html`<p class="pad mut">Todos los jugadores están disponibles.</p>`}</section>${D.rol('dt') ? observacionesRecientes() : ''}</div>${agendaCorta()}</div>`;
}
export function vistaInicio() {
  const pf = D.rol('pf'), n = activos().length, crea = n && (pf || (D.rol('dt') && D.funcion('cancha')));
  return { t: 'Inicio', s: `${fechaLarga(D.hoy())}${n ? ` · ${plural(n, 'jugador activo', 'jugadores activos')}` : ''}`, acc: html`${n && D.rol('pf', 'admin') ? html`<button class="btn sm alt" data-a="altaJugador">${ic('plus', 18)}Agregar jugador</button>` : ''}${crea ? html`<button class="btn sm" data-a="nuevoEvento" data-v="${D.hoy()}">${ic('plus', 18)}Agregar actividad</button>` : ''}`, v: pf ? inicioPF() : inicioDT() };
}
export { seg, hace, avance };
acciones({ verTodas: () => { ui.todas = true; dibujar() }, temaAlerta: v => { ui.tema = v; dibujar() } });
