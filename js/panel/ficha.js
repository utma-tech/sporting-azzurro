// Ficha de un jugador. Al PF le muestra todo; al DT, disponibilidad, asistencia y observaciones; al administrador, los datos y el acceso.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { html, $, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja } from '../ui/hoja.js';
import { barra, campo, cargando, dato, falla, nota, tono, vacio, ICONO, TIPOS } from '../ui/piezas.js';
import { iniciales } from '../ui/tema.js';
import { lunes, masDias, nf, fechaCorta, fechaLarga, obj, plural } from '../nucleo/util.js';
import { BIENESTAR } from '../nucleo/alertas.js';
import { sano } from '../nucleo/sano.js';
import { ruta, usar, conLista } from './nav.js';
import { guardar, error, falta, valores } from './guardar.js';
import { activos, filtrar, estadoDe, avance, hace, eventosDe, asistencia, asistenciaDe } from './estado.js';
import { DISP, cara, etiquetaDisp, luz, nombre } from './inicio.js';
import { observaciones } from './observaciones.js';
import { bib } from './biblioteca.js';
import { vistaSesiones, vistaCargas, vistaBienestar } from './seguimiento.js';
import { vistaRutina } from './adaptar.js';
import { vistaDatos } from './datosjugador.js';
/** @typedef {{j:D.Jugador,e:import('./estado.js').Estado,m:ReturnType<typeof D.modelo>,x:any,rotos:number}} Ficha */
/** todo lo que el jugador cargó y lo que el PF le cargó a él @param {string} id */
export const traerFicha = id => usar('ficha/' + id, async () => {
  const q = { player_id: 'eq.' + id }, [datos, adaptaciones, ficha, objetivos, evaluaciones, motivo] = await Promise.all([C.leer('datos', { select: 'clave,v', ...q }), C.leer('adaptaciones', { select: 'id,asig_id,item,dia,sem,cambio,por', ...q, order: 'id' }), C.leer('jugador_ficha', { select: 'historial,limitaciones,nacimiento', ...q }), C.leer('objetivos', { select: 'id,texto,medida,desde,meta,actual,vence,cumplido,rev,por', ...q, order: 'cumplido,id' }), D.funcion('evaluaciones') ? C.leer('evaluaciones', { select: 'fecha,prueba,valor,nota,por', ...q, order: 'fecha.desc' }) : [], C.leer('disponibilidad_motivo', { select: 'motivo', ...q })]);
  /** @type {Object<string,any>} */ const Dd = {}; let rotos = 0; for (const d of datos) { const s = sano(d.clave, d.v); Dd[d.clave] = { v: s.v }; if (s.mal) rotos++ } // un dato dañado no frena la ficha
  return { D: Dd, rotos, adaptaciones, ficha: ficha[0] || {}, objetivos, evaluaciones, motivo: (motivo[0] || {}).motivo || '' };
});
export const motivosDT = () => usar('motivos', () => D.rol('dt') && D.funcion('motivo_dt') ? C.leer('disponibilidad_motivo', { select: 'player_id,motivo', club_id: 'eq.' + D.club.id }) : Promise.resolve([]));
const SUB = { '': 'Resumen', sesiones: 'Sesiones', cargas: 'Cargas', bienestar: 'Bienestar', rutina: 'Su rutina', datos: 'Datos y objetivos', observaciones: 'Observaciones' };
const foto = (/** @type {any} */ x, /** @type {string} */ n) => { const f = x && obj((x.D['p/foto'] || {}).v).d; return typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) ? html`<img src="${f}" alt="">` : iniciales(n) };
function cabecera(/** @type {D.Jugador} */ j, /** @type {any} */ x) {
  const e = estadoDe(j), pf = D.rol('pf'), m = pf ? x && x.motivo : D.rol('dt') ? ((motivosDT().v || []).find((/** @type {any} */ y) => y.player_id === j.id) || {}).motivo : ''; const g = D.gruposDe(j.id).map(i => (D.P.grupos.find(y => y.id === i) || {}).nombre).filter(Boolean);
  const hechos = [['Programa', avance(e)], pf ? ['Último registro', hace(e.ultimo)] : null, g.length ? [g.length > 1 ? 'Grupos' : 'Grupo', g.join(', ')] : null].filter(Boolean);
  return html`<section class="portada"><span class="av">${foto(x, j.name)}</span><div class="g"><h1 id="ttl" tabindex="-1">${nombre(j.name)}</h1><p class="pos">${[j.posicion, j.categoria].filter(Boolean).join(' · ') || 'Sin posición cargada'}</p><div class="hechos">${hechos.map(h => html`<div><small>${/** @type {string[]} */ (h)[0]}</small><b>${/** @type {string[]} */ (h)[1]}</b></div>`)}</div>${m && e.disp !== 'disponible' ? html`<p class="motivo">${m}</p>` : ''}</div><div class="estado">${j.active ? etiquetaDisp(e.disp, e.hasta) : html`<span class="tag r">Inactivo</span>`}${pf && j.active ? html`<button class="btn sm alt" data-a="disponibilidad" data-v="${j.id}">Cambiar disponibilidad</button>` : ''}</div></section>`;
}
/** el plantel al costado de la ficha: respeta los filtros de Jugadores @param {D.Jugador} j */
function alCostado(j) {
  const T = filtrar(activos()), L = T.some(x => x.id === j.id) ? T : [j, ...T], pf = D.rol('pf');
  return html`<nav class="card bk lado2" aria-label="Plantel"><h2>Plantel</h2><div>${L.map(x => html`<button data-k="pl${x.id}" data-a="ir" data-v="jugadores/${x.id}${ruta.sub ? '/' + ruta.sub : ''}" ${x.id === j.id ? html`aria-current="page"` : ''}>${cara(x.name, pf && x.active ? luz(estadoDe(x).sem) : '')}<span class="g"><b>${x.name}</b><small>${[x.posicion, x.categoria].filter(Boolean).join(' · ')}</small></span></button>`)}</div></nav>`;
}
/** asistencia de las últimas semanas, actividad por actividad @param {D.Jugador} j */
function tarjetaAsistencia(j) {
  const h = D.hoy(), a = masDias(lunes(h), -21), c = asistenciaDe([j], a, h), L = eventosDe(j).filter(e => e.fecha >= a && e.fecha <= h && e.tipo !== 'descanso').reverse();
  return html`<section class="card bk"><h2>Asistencia <span class="tag enc">${c.pct === null ? 'Sin marcar' : `${c.pct} % en 4 semanas`}</span></h2>${L.length ? L.slice(0, 12).map(e => { const x = asistencia(e, j.id); return html`<div class="row">${ic(ICONO[/** @type {'cancha'} */ (e.tipo)])}<span class="g"><b>${e.titulo || TIPOS[/** @type {'cancha'} */ (e.tipo)]}</b><small>${fechaLarga(e.fecha)}</small>${x && x.hizo && x.e !== 'presente' ? html`<small class="warn">Registró la sesión en la app</small>` : ''}</span>${x ? html`<span class="tag ${x.e === 'presente' ? 'ok' : x.e === 'ausente' ? 'r' : 'w'}">${x.e[0].toUpperCase() + x.e.slice(1)}</span>` : html`<span class="mut">Sin marcar</span>`}</div>` }) : html`<p class="pad mut">No hubo actividades en las últimas 4 semanas.</p>`}</section>`;
}
/** lo último que cargó de bienestar, con la escala de 1 a 5 de siempre @param {any} e */
function ultimoBienestar(e) {
  const b = e.bien[e.bien.length - 1]; if (!b) return html`<h3>Bienestar</h3><p class="mut">Todavía no cargó su bienestar.</p>`;
  return html`<h3>Bienestar del ${fechaCorta(b.fecha)}</h3>${BIENESTAR.filter(q => b[q.f] != null).map(q => html`<div class="medida ${tono(q, b[q.f])}"><span>${q.n}<small>${q.w[b[q.f] - 1]}</small></span><b>${b[q.f]} <small>de 5</small></b>${barra(b[q.f], 5)}</div>`)}`;
}
/** un porcentaje con su barra @param {string} t @param {number|null} v @param {string} sub @param {string} [c] */
const medida = (t, v, sub, c = '') => html`<div class="medida ${c}"><span>${t}<small>${sub}</small></span><b>${v === null ? '–' : v + ' %'}</b>${barra(v || 0, 100)}</div>`;
/** @param {Ficha} f */
function resumenPF({ j, e, m, x }) {
  const s = e.semana, L = e.al, c = m.cumplido(lunes(D.hoy()), masDias(lunes(D.hoy()), 6)), h = D.hoy(), as = asistenciaDe([j], masDias(lunes(h), -21), h), sig = eventosDe(j).filter(v => v.fecha >= h && v.tipo !== 'descanso').slice(0, 4), notas = m.registros().filter(r => r.fin).slice(-6).reverse().map(r => ({ r, t: obj((x.D[r.clave] || {}).v).nota })).filter(n => n.t);
  return html`${L.length ? html`<section class="card bk"><h2>Para mirar</h2>${L.map(a => html`<div class="row"><span class="dot ${a.nivel === 'n' ? '' : a.nivel}"></span><span class="g"><b>${a.titulo}</b><small>${a.regla}. ${a.datos}.</small></span></div>`)}</section>` : ''}
  <div class="cols res"><div class="stack"><section class="card rend">${medida('Cumplimiento', e.cumpl.pct, e.cumpl.de ? `${e.cumpl.n} de ${plural(e.cumpl.de, 'sesión', 'sesiones')}` : '')}${medida('Asistencia', as.pct, '4 semanas', 'tq')}${ultimoBienestar(e)}</section>${tarjetaAsistencia(j)}</div><div class="stack"><div class="stats">${dato('Esta semana', c.n, c.de ? `de ${plural(c.de, 'sesión', 'sesiones')}` : 'sesiones')}${dato('Carga de la semana', nf(s[1].total), 'UA')}${dato('Volumen de la semana', nf(s[1].vol), 'kg')}${dato('Carga de la semana pasada', s[0].total ? nf(s[0].total) : '–', s[0].total ? 'UA' : '')}</div><section class="card bk"><h2>Próximas actividades</h2>${sig.length ? sig.map(v => html`<button class="row" data-a="abrirEvento" data-v="${v.k}">${ic(ICONO[/** @type {'cancha'} */ (v.tipo)])}<span class="g"><b>${v.titulo || TIPOS[/** @type {'cancha'} */ (v.tipo)]}</b><small>${[fechaLarga(v.fecha), v.hora].filter(Boolean).join(' · ')}</small></span>${ic('right', 18)}</button>`) : html`<p class="pad mut">No tiene actividades previstas.</p>`}</section>
  <section class="card bk"><h2>Lo que escribió en sus sesiones</h2>${notas.length ? notas.map(n => html`<div class="obs"><p>«${n.t}»</p><div class="fila"><span>${n.r.fecha ? fechaLarga(n.r.fecha) : 'Sin fecha'} · RPE ${n.r.rpe ?? '–'}</span></div></div>`) : html`<p class="pad mut">No dejó observaciones en sus últimas sesiones.</p>`}</section></div></div>`;
}
export function vistaFicha() {
  const j = D.jugador(ruta.id), volver = html`<button class="lnk volver" data-a="ir" data-v="jugadores">${ic('left', 18)}Jugadores</button>`; if (!j) return { t: 'Jugadores', v: html`${volver}${vacio('user', 'Ese jugador no existe o no es de este club')}` };
  const pf = D.rol('pf'), dt = D.rol('dt'), claves = pf ? Object.keys(SUB) : dt ? ['', 'observaciones'] : ['', 'datos'], sub = claves.includes(ruta.sub) ? ruta.sub : '', p = pf ? traerFicha(j.id) : null, x = p && p.v, e = estadoDe(j);
  const cab = html`<div class="cab">${volver}</div>`, armar = (/** @type {any} */ v) => html`<div class="conlista">${conLista() ? alCostado(j) : ''}<div class="fic">${cabecera(j, x)}${v}</div></div>`, subt = html`<nav class="subt" aria-label="Secciones de la ficha">${claves.map(k => html`<button data-a="ir" data-v="jugadores/${j.id}${k ? '/' + k : ''}" ${k === sub ? html`aria-current="page"` : ''}>${SUB[/** @type {''} */ (k)]}</button>`)}</nav>`;
  if (p && p.est !== 'ok') return { t: j.name, cab, v: armar(html`${subt}${p.est === 'va' ? cargando(3) : falla('No se pudo traer la ficha', html`<span>${p.error}</span><button class="btn sm" data-a="reintentarPedido" data-v="ficha/">Reintentar</button>`)}`) };
  let v; try {
    if (!pf) v = sub === 'observaciones' ? observaciones(j.id) : sub === 'datos' ? vistaDatos({ j, e, m: e.m, x: null, rotos: 0 }) : html`<div class="cols">${tarjetaAsistencia(j)}${dt ? observaciones(j.id) : ''}</div>`;
    else {
      const m = D.modelo(j, x.D, { adaptaciones: x.adaptaciones.map((/** @type {any} */ a) => ({ asig: a.asig_id, dia: a.dia, item: a.item, sem: a.sem, cambio: a.cambio })), ejercicios: bib() }), F = { j, e, m, x, rotos: x.rotos };
      v = sub === 'sesiones' ? vistaSesiones(F) : sub === 'cargas' ? vistaCargas(F) : sub === 'bienestar' ? vistaBienestar(F) : sub === 'rutina' ? vistaRutina(F) : sub === 'datos' ? vistaDatos(F) : sub === 'observaciones' ? observaciones(j.id) : resumenPF(F);
      if (x.rotos) v = html`${nota('w', 'alert', `${plural(x.rotos, 'dato', 'datos')} de este jugador no se ${x.rotos === 1 ? 'pudo' : 'pudieron'} leer. El resto se muestra igual.`)}${v}`;
    }
  } catch (er) { console.warn(er); v = falla('Los datos de esta sección están dañados', html`<span>El resto de la ficha y del panel funciona. No se borró nada.</span>`) }
  return { t: j.name, cab, v: armar(html`${subt}${v}`) };
}
acciones({
  disponibilidad: id => { const j = D.jugador(id), d = D.P.disp[id] || {}, e = j && estadoDe(j), x = traerFicha(id).v; if (j && e) abrirHoja('Disponibilidad de ' + j.name, html`<form data-s="guardarDisp" data-v="${id}" novalidate>${campo('Estado', 'de', e.disp, { ops: Object.entries(DISP).map(([k, v]) => /** @type {[string,string]} */ ([k, v[0]])) })}${campo('Hasta (opcional)', 'dh', e.disp === 'disponible' ? '' : d.hasta, { tipo: 'date', min: D.hoy(), ayuda: 'Al pasar esa fecha vuelve solo a disponible.' })}${campo('Motivo (opcional)', 'dm', x ? x.motivo : '', { area: true, max: 300, ayuda: D.funcion('motivo_dt') ? 'Lo ven el jugador y el director técnico.' : 'Lo ve el jugador. El director técnico ve el estado y la fecha, no el motivo.' })}${d.por ? html`<p class="mut">Último cambio: ${d.por}.</p>` : ''}${error()}<button class="btn">Guardar</button></form>`) },
  guardarDisp: id => { const v = valores('de dh dm'); if (v.dh && v.dh < D.hoy()) return falta('dh', 'La fecha no puede ser anterior a hoy.'); const club_id = D.club.id; return guardar(async () => { await C.agregar('disponibilidad', { player_id: id, club_id, estado: v.de, hasta: v.de === 'disponible' ? null : v.dh || null }, 'player_id'); await C.agregar('disponibilidad_motivo', { player_id: id, club_id, motivo: v.de === 'disponible' ? '' : v.dm }, 'player_id') }, { ok: 'Disponibilidad guardada' }) }
});
export { luz, fechaCorta, $ };
