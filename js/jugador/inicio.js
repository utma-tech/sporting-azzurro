// Inicio: qué toca hoy, la semana, lo que falta cargar y la carga de las últimas semanas.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { nota, barra, TIPOS, ICONO } from '../ui/piezas.js';
import { anillo } from '../ui/graficos.js';
import { SEMANA, diaSemana, fechaLarga, fechaCorta, lunes, masDias, nombreDia, nf, plural, diasEntre } from '../nucleo/util.js';
import { minutos, largo } from '../nucleo/programa.js';
import { porciento, srpe } from '../nucleo/carga.js';
import { deRef, abrirSesion, ir, ui, dibujar } from './nav.js';
import { graficoCarga } from './progreso.js';
import { registrarCancha } from './cancha.js';
export const primerNombre = () => { const n = J.ses ? J.ses.nombre : '', s = (n.includes(' ') ? n : n.replace(/[._-]+/g, ' ')).split(/\s+/)[0]; return s === s.toLowerCase() ? s.replace(/^\S/, c => c.toUpperCase()) : s };
/** nombre de la semana, si dice algo más que su número @param {any} s */
const nombreSem = s => s && s.nombre && !/^semana \d+$/i.test(s.nombre.trim()) ? ' · ' + s.nombre : '';
export const lineaSesion = (/** @type {any} */ r) => { const a = M.asignacion(r.asig), s = a && a.contenido.semanas[r.sem - 1], f = a && M.fecha(a, r.sem, r.dia); return `${f ? nombreDia(f) + ' · ' : ''}Semana ${r.sem}${nombreSem(s)}` };
/** intensidad de la semana, si el programa la define @param {any} r */
export const guiaSemana = r => { const a = M.asignacion(r.asig), s = a && a.contenido.semanas[r.sem - 1]; return s ? [s.pct ? `Básicos ${s.pct} %` : '', s.rir ? `RIR ${s.rir}` : ''].filter(Boolean).join(' · ') : '' };
function hero() {
  const t = M.queToca(), a = M.actual(), r = t.r, hoy = J.hoy(), s = r ? M.sesionDe(r) : null, guia = r ? guiaSemana(r) : '', act = M.actividades().filter(x => x.fecha === hoy && x.tipo !== 'descanso');
  const caja = (/** @type {any} */ tt, /** @type {any} */ tag, /** @type {any[]} */ ls, /** @type {any} */ fin) => html`<section class="hero"><div class="hd"><h2>${tt}</h2>${tag}</div>${ls.filter(Boolean).map(l => html`<p>${l}</p>`)}${fin}</section>`;
  const ver = (/** @type {string} */ tx) => html`<button class="btn alt" data-a="abrirSesion" data-v="${r ? deRef(r) : ''}">${tx}</button>`;
  if (t.q === 'sin') return caja('Todavía no tenés un programa asignado', '', ['Tu preparador físico lo asigna desde el panel y aparece acá solo. Mientras tanto podés cargar tu bienestar.'], html`<button class="btn alt" data-a="ir" data-v="bienestar">Cargar bienestar</button>`);
  if (t.q === 'fin') return finPrograma(/** @type {any} */ (a), caja);
  if (!r || !s) return '';
  if (t.q === 'todo') return caja(s.titulo, html`<span class="tag">Hoy</span>`, [lineaSesion(r), [`≈ ${minutos(s)} min`, guia].filter(Boolean).join(' · ')], html`<button class="btn" data-a="empezarHoy" data-v="${deRef(r)}">Comenzar entrenamiento</button>`);
  if (t.q === 'act') { const c = M.cuenta(r); return caja(s.titulo, html`<span class="tag">${M.enPausa(r) ? 'En pausa' : 'En curso'}</span>`, [lineaSesion(r), `${c.hechas} de ${plural(c.tot, 'serie', 'series')}`], html`${barra(c.hechas, c.tot)}<button class="btn" data-a="abrirSesion" data-v="${deRef(r)}">Continuar entrenamiento</button>`) }
  if (t.q === 'ok') { const d = M.datoSes(r); return caja(s.titulo, html`<span class="tag ok">Completada</span>`, [lineaSesion(r), [d.rpe != null ? `RPE ${d.rpe}` : '', d.min ? `${d.min} min` : '', srpe(d.rpe, d.min) != null ? nf(/** @type {number} */ (srpe(d.rpe, d.min))) + ' UA' : ''].filter(Boolean).join(' · ')], html`<button class="btn alt" data-a="verSesion" data-v="${deRef(r)}">Ver sesión</button>`) }
  if (t.q === 'pre') return caja('El programa todavía no empezó', '', [`Primera sesión: ${fechaLarga(/** @type {string} */ (t.fecha)).toLowerCase()}`, s.titulo], ver('Ver sesión'));
  const f = /** @type {string} */ (t.fecha), falta = diasEntre(hoy, f), cuando = falta === 1 ? 'mañana' : falta < 7 ? 'el ' + nombreDia(f).toLowerCase() : 'el ' + fechaLarga(f).toLowerCase();
  return caja(act.length ? act.map(x => TIPOS[/** @type {'cancha'} */ (x.tipo)]).join(' y ') : `${nombreDia(hoy)} sin gimnasio`, html`<span class="tag">${act.length ? 'Hoy' : 'Descanso'}</span>`, [act.map(x => [x.hora, x.titulo, x.lugar].filter(Boolean).join(' · ')).filter(Boolean).join(' / '), `Próxima sesión: ${cuando}, ${s.titulo[0].toLowerCase() + s.titulo.slice(1)}`], ver('Ver la próxima sesión'));
}
function finPrograma(/** @type {any} */ a, /** @type {any} */ caja) {
  const P = M.previstas(a), n = P.filter(p => p.fin).length; return caja('Programa completado', html`<span class="tag ok">${plural(largo(a), 'semana', 'semanas')}</span>`, [a.programa, `${n} de ${P.length} sesiones terminadas`, 'Tu historial queda guardado aunque empieces otro programa.'], html`<button class="btn alt" data-a="ir" data-v="progreso/resumen">Ver mi progreso</button>`);
}
export const NOMBRE_ESTADO = { ok: 'completada', part: 'empezada, sin finalizar', miss: 'sin hacer', todo: 'pendiente' };
export const icEstado = (/** @type {string} */ e) => e === 'ok' ? ic('check', 16) : e === 'part' ? ic('timer', 15) : '';
function semana() {
  const a = M.actual(); if (!a) return ''; const hoy = J.hoy(), l = lunes(hoy), G = M.previstas(a).filter(p => p.fecha && p.fecha >= l && p.fecha <= masDias(l, 6)), n = G.filter(p => p.fin).length; if (!G.length) return '';
  const vis = new Set(), celda = Array.from({ length: 7 }, (_, i) => {
    const f = masDias(l, i), p = G.find(x => x.fecha === f), now = f === hoy ? 'now' : '', dd = html`<span>${SEMANA[i][0]}</span>`; if (!p) { vis.add('rest'); return html`<div class="dy rest ${now}" role="img" aria-label="${SEMANA[i]}: sin gimnasio">${dd}<i></i></div>` }
    const e = M.estado(p); vis.add(e); return html`<button class="dy ${e} ${now}" aria-label="${SEMANA[i]}: ${NOMBRE_ESTADO[e]}" data-a="${e === 'ok' ? 'verSesion' : 'abrirSesion'}" data-v="${deRef(p)}">${dd}<i>${icEstado(e)}</i></button>`;
  });
  return html`<section class="card"><div class="wk">${anillo(n, G.length)}<div><h2>Tu semana</h2><p class="mut">${n} de ${plural(G.length, 'sesión', 'sesiones')} · ${porciento(n, G.length)}\u00a0%</p></div><button class="lnk" data-a="ir" data-v="calendario">${ic('cal', 18)}Mes</button></div>
  <div class="days">${celda}</div><div class="lgd">${[['ok', 'Completada'], ['part', 'Sin finalizar'], ['todo', 'Pendiente'], ['miss', 'Sin hacer'], ['rest', 'Sin gimnasio']].filter(x => vis.has(x[0])).map(([k, t]) => html`<span><i class="${k}"></i>${t}</span>`)}</div></section>`;
}
function avisos() {
  const R = M.recordatorios(), v = ui.ocultos && ui.ocultos.f === J.hoy() ? ui.ocultos.q : [], L = R.filter(x => !v.includes(x.q + (x.x ? x.x.id : ''))); if (!L.length) return '';
  return html`<div class="recs">${L.map(x => html`<div class="rec">${ic(x.q === 'bien' ? 'heart' : x.q === 'ses' || x.q === 'hoy' ? 'gym' : ICONO[/** @type {'cancha'} */ (x.x.tipo)], 20)}<button data-a="recordar" data-v="${x.q}:${x.r ? deRef(x.r) : x.x ? x.x.id : ''}">${x.t}<small>${x.s}</small></button><button class="icb" data-a="ocultarRec" data-v="${x.q}${x.x ? x.x.id : ''}" aria-label="Ocultar por hoy: ${x.t}">${ic('x', 18)}</button></div>`)}</div>`;
}
/** disponibilidad, convocatorias y mensajes del cuerpo técnico */
function delClub() {
  const d = J.paquete.disponibilidad, hoy = J.hoy(), cit = J.paquete.actividades.filter(x => x.tipo === 'partido' && x.fecha >= hoy && x.citado).slice(0, 2), vig = d && d.estado !== 'disponible' && (!d.hasta || d.hasta >= hoy), sin = J.paquete.actividades.find(x => x.tipo === 'partido' && x.fecha >= hoy && !x.citado && diasEntre(hoy, x.fecha) <= 7);
  return html`${vig ? nota('w', 'alert', html`<b>${d.estado === 'no' ? 'No estás disponible para entrenar' : 'Entrenás con límites'}</b>${d.hasta ? ` hasta el ${fechaCorta(d.hasta)}` : ''}${d.motivo ? `. ${d.motivo}` : ''}`) : ''}${cit.map(x => nota('a', 'partido', html`<b>Estás citado como ${x.citado}</b> para ${x.titulo || 'el partido'} del ${fechaLarga(x.fecha).toLowerCase()}${x.hora ? `, ${x.hora}` : ''}${x.lugar ? `, en ${x.lugar}` : ''}.`))}${!cit.length && sin && M.funcion('convocatorias') ? html`<p class="mut foot">Partido el ${fechaLarga(sin.fecha).toLowerCase()}. Todavía no figurás en la convocatoria.</p>` : ''}`;
}
function rapidos() {
  const ok = M.completo(J.dato(M.kBien(J.hoy())));
  return html`<div class="quick"><button class="${ok ? 'done' : ''}" data-a="ir" data-v="bienestar">${ic(ok ? 'check' : 'heart', 24)}Bienestar</button><button data-a="ir" data-v="calendario">${ic('cal', 24)}Calendario</button><button data-a="ir" data-v="progreso/maximos">${ic('cup1', 24)}Máximos</button><button data-a="ir" data-v="progreso/historial">${ic('hist', 24)}Historial</button></div>`;
}
export function vistaInicio() {
  const a = M.actual(), w = a ? M.semana(a) : 0, s = a && a.contenido.semanas[w - 1];
  return { t: 'Hola, ' + primerNombre(), s: !a ? 'Sin programa asignado' : w < 1 ? a.programa : w > largo(a) ? a.programa : `Semana ${w} de ${largo(a)}${nombreSem(s)}`, v: html`${hero()}${delClub()}${avisos()}${semana()}${graficoCarga(false)}${rapidos()}` };
}
/** Empieza a contar el tiempo de una sesión, si no estaba en curso @param {any} r */
export function empezar(r) { const s = M.datoSes(r); if (s.fin) return; if (!s.ini) J.guardar(M.kSes(r), { ini: J.hora(), f: J.hoy() }); else { const act = M.activa(); if (!act || deRef(act) !== deRef(r)) J.guardar(M.kSes(r), { reto: J.hora() }) } const a = M.actual(); if (a && !a.inicio && r.asig === a.id && r.sem > M.semana(a)) M.ponerSemana(r.sem) }
acciones({
  empezarHoy: v => { const [asig, sem, dia] = v.split('/').map(Number), r = { asig, sem, dia }; empezar(r); abrirSesion(r) },
  recordar: v => { const [q, x] = v.split(':'); if (q === 'bien') ir('bienestar'); else if (q === 'ses' || q === 'hoy') { const [asig, sem, dia] = x.split('/').map(Number); abrirSesion({ asig, sem, dia }) } else registrarCancha(x) },
  ocultarRec: v => { const hoy = J.hoy(), o = ui.ocultos && ui.ocultos.f === hoy ? ui.ocultos : { f: hoy, q: [] }; ui.ocultos = { f: hoy, q: [...o.q, v] }; dibujar() }
});
export { diaSemana };
