// Biblioteca de ejercicios: la compartida por la plataforma y los propios del club, con sus videos.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { html, $, acciones, pintar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja } from '../ui/hoja.js';
import { campo, cargando, falla, opciones, vacio } from '../ui/piezas.js';
import { EQUIPO, PATRON, OBJETIVO, equipo } from '../nucleo/nombres.js';
import { MUSCULOS } from '../nucleo/programa.js';
import { plural } from '../nucleo/util.js';
import { ui, dibujar, usar } from './nav.js';
import { guardar, error, falta, valores } from './guardar.js';
/** @typedef {{id:string,club_id:string|null,nombre:string,objetivo:string,patron:string,musculos:string[],secundarios:string[],equipo:string[],dificultad:number,unidad:string,preparacion:string,ejecucion:string,error:string,alternativas:string[],activo:boolean}} Ejercicio */
export const DIFICULTAD = { 1: 'Básica', 2: 'Intermedia', 3: 'Avanzada' };
const UNIDAD = { kg: 'Kilos', bw: 'Peso corporal (con lastre opcional)', rep: 'Solo repeticiones', s: 'Tiempo en segundos' };
export const traerBib = () => usar('bib', async () => {
  const [L, V] = await Promise.all([C.leer('ejercicios', { select: 'id,club_id,nombre,objetivo,patron,musculos,secundarios,equipo,dificultad,unidad,preparacion,ejecucion,error,alternativas,activo', order: 'nombre' }), C.leer('ejercicio_videos', { select: 'ejercicio_id,url', club_id: 'eq.' + D.club.id })]);
  setTimeout(refrescarHoja, 0); // si la lista ya estaba abierta esperando, se completa
  const mios = L.filter((/** @type {Ejercicio} */ e) => !e.club_id || e.club_id === D.club.id), video = Object.fromEntries(V.map((/** @type {any} */ v) => [v.ejercicio_id, v.url])); return { L: mios, video, de: Object.fromEntries(mios.map((/** @type {Ejercicio} */ e) => [e.id, e])), mapa: Object.fromEntries(mios.map((/** @type {Ejercicio} */ e) => [e.id, { n: e.nombre, u: e.unidad, alt: e.alternativas }])) };
});
/** como la recibe la app del jugador: {id: {n, u}} */
export const bib = () => (traerBib().v || {}).mapa || {};
/** @param {string} id @returns {Ejercicio|null} */
export const ejercicio = id => ((traerBib().v || {}).de || {})[id] || null;

/* ---------- BUSCAR Y FILTRAR ---------- */
const llano = (/** @type {string} */ t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** @param {any} f @returns {Ejercicio[]} */
function buscar(f) { const q = llano(f.q || '').trim().split(/\s+/).filter(Boolean); return ((traerBib().v || {}).L || []).filter((/** @type {Ejercicio} */ e) => e.activo && q.every(p => llano(`${e.nombre} ${PATRON[e.patron] || ''} ${e.musculos.map(m => MUSCULOS[/** @type {'quad'} */ (m)]).join(' ')}`).includes(p)) && (!f.obj || e.objetivo === f.obj) && (!f.pat || e.patron === f.pat) && (!f.mus || e.musculos.includes(f.mus) || e.secundarios.includes(f.mus)) && (!f.eq || e.equipo.includes(f.eq)) && (!f.dif || e.dificultad === +f.dif) && (!f.de || (f.de === 'club' ? !!e.club_id : !e.club_id))) }
/** barra de filtros. donde: 'b' en la pantalla, 'h' en la hoja para elegir @param {string} donde @param {any} f */
function filtrosBib(donde, f) {
  const L = /** @type {Ejercicio[]} */ ((traerBib().v || {}).L || []), usa = (/** @type {(e:Ejercicio)=>string[]} */ g, /** @type {Object<string,string>} */ N) => { const s = new Set(L.flatMap(g)); return Object.entries(N).filter(([k]) => s.has(k)) }, s = (/** @type {string} */ k, /** @type {string} */ t, /** @type {[string,string][]} */ ops) => html`<select class="sel" aria-label="${t}" data-c="filtroBib" data-v="${donde}:${k}">${opciones([['', t], ...ops], f[k])}</select>`;
  return html`<div class="filtros"><label class="busca">${ic('buscar', 18)}<span class="oculto">Buscar ejercicio</span><input class="in1 izq" id="bq${donde}" type="search" placeholder="Buscar ejercicio" value="${f.q || ''}" data-i="filtroBib" data-v="${donde}:q" autocomplete="off"></label>${s('obj', 'Objetivo', usa(e => [e.objetivo], OBJETIVO))}${s('pat', 'Movimiento', usa(e => [e.patron], PATRON))}${s('mus', 'Músculo', Object.entries(MUSCULOS))}${s('eq', 'Equipamiento', usa(e => e.equipo, EQUIPO))}${s('dif', 'Dificultad', Object.entries(DIFICULTAD))}${L.some(e => e.club_id) ? s('de', 'Origen', [['club', 'Del club'], ['plat', 'Compartidos']]) : ''}</div>`;
}
const linea = (/** @type {Ejercicio} */ e, /** @type {string} */ accion) => html`<button class="row" data-k="${e.id}" data-a="${accion}" data-v="${e.id}"><span class="g"><b>${e.nombre}</b><small>${[OBJETIVO[e.objetivo], PATRON[e.patron] === OBJETIVO[e.objetivo] ? '' : PATRON[e.patron], e.musculos.map(m => MUSCULOS[/** @type {'quad'} */ (m)]).join(', ')].filter(Boolean).join(' · ')}</small></span>${e.club_id ? html`<span class="tag">Del club</span>` : ''}${(traerBib().v || {}).video[e.id] ? ic('video', 18) : ''}${ic(accion === 'verEj' ? 'right' : 'plus', 18)}</button>`;
const lista = (/** @type {any} */ f, /** @type {string} */ accion) => { const L = buscar(f), n = f.mas ? L.length : 40; return L.length ? html`<section class="card rows">${L.slice(0, n).map(e => linea(e, accion))}</section>${L.length > n ? html`<button class="btn sm alt" data-a="masBib" data-v="${accion === 'verEj' ? 'b' : 'h'}">Ver los ${L.length}</button>` : ''}` : vacio('buscar', 'Ningún ejercicio coincide', 'Probá con otra palabra o quitá filtros.', D.rol('pf') ? html`<button class="btn sm" data-a="nuevoEj">${ic('plus', 18)}Crear un ejercicio del club</button>` : '') };
export function vistaBiblioteca() {
  const e = traerBib(), f = ui.fb ||= {}; if (e.est === 'va') return cargando(4); if (e.est === 'mal') return falla('No se pudo traer la biblioteca', html`<span>${e.error}</span><button class="btn sm" data-a="reintentarPedido" data-v="bib">Reintentar</button>`);
  return html`${filtrosBib('b', f)}<p class="mut">${plural(buscar(f).length, 'ejercicio', 'ejercicios')}</p>${lista(f, 'verEj')}`;
}
/* ---------- ELEGIR UNO PARA UN PROGRAMA ---------- */
/** @type {null|((e:Ejercicio)=>any)} */ let alElegir = null; let tituloElegir = '', arriba = /** @type {any} */ (''), eligiendo = false; const alSalir = { ancha: true, alCerrar: () => { eligiendo = false } };
const cuerpoElegir = () => { const e = traerBib(), f = ui.fh ||= {}; return html`<div class="stack">${arriba}${e.est === 'ok' ? html`${filtrosBib('h', f)}${lista(f, 'elegirEj')}<button class="btn alt" data-a="nuevoEj">${ic('plus', 18)}Crear un ejercicio del club</button>` : e.est === 'va' ? cargando(3) : falla('No se pudo traer la biblioteca')}</div>` };
/** @param {string} titulo @param {(e:Ejercicio)=>any} f @param {any} [antes] algo para mostrar arriba de la lista */
export function elegirEjercicio(titulo, f, antes = '') { alElegir = f; tituloElegir = titulo; arriba = antes; ui.fh = {}; eligiendo = true; abrirHoja(titulo, cuerpoElegir(), alSalir) }
function refrescarHoja() { if (eligiendo) redibujar('h') }
const redibujar = (/** @type {string} */ d) => { if (d === 'h') { const b = $('#hojab'); if (b && b.dataset.k === tituloElegir) pintar(b, cuerpoElegir()) } else dibujar() };
/* ---------- VER, CREAR Y EDITAR ---------- */
function verEj(/** @type {string} */ id) {
  const e = ejercicio(id), v = (traerBib().v || {}).video[id], pf = D.rol('pf'); if (!e) return; const p = (/** @type {string} */ t, /** @type {string} */ x) => x ? html`<div><h3>${t}</h3><p class="txt">${x}</p></div>` : '';
  abrirHoja(e.nombre, html`<div class="stack"><div class="det">${[['Objetivo', OBJETIVO[e.objetivo]], ['Movimiento', PATRON[e.patron]], ['Dificultad', DIFICULTAD[/** @type {1} */ (e.dificultad)]], ['Equipamiento', equipo(e.equipo) || 'Ninguno'], ['Músculos', e.musculos.map(m => MUSCULOS[/** @type {'quad'} */ (m)]).join(', ')], ['También trabaja', e.secundarios.map(m => MUSCULOS[/** @type {'quad'} */ (m)]).join(', ') || '–']].map(([a, b]) => html`<div><span>${a}</span><b>${b}</b></div>`)}</div>${p('Preparación', e.preparacion)}${p('Ejecución', e.ejecucion)}${p('Error frecuente', e.error)}
  ${e.alternativas.length ? html`<div><h3>Alternativas</h3><p>${e.alternativas.map(a => (ejercicio(a) || { nombre: a }).nombre).join(', ')}</p></div>` : ''}
  ${pf ? html`<form data-s="guardarVideo" data-v="${id}" novalidate><h3>Video propio</h3>${campo('Enlace al video', 'vu', v || '', { tipo: 'url', max: 500, ph: 'https://', ayuda: 'Un video grabado por el club o con permiso de uso. El jugador lo abre desde su rutina.' })}${error()}<div class="fila"><button class="btn sm">Guardar enlace</button>${v ? html`<button type="button" class="btn sm alt bad" data-a="quitarVideo" data-v="${id}">Quitar</button>` : ''}</div></form>` : v ? html`<a class="btn alt" href="${v}" target="_blank" rel="noopener noreferrer">${ic('video', 18)}Ver video</a>` : ''}
  ${pf && e.club_id ? html`<div class="fila"><button class="btn sm alt" data-a="nuevoEj" data-v="${id}">${ic('edit', 18)}Editar ejercicio</button><button class="btn sm alt bad" data-a="retirarEj" data-v="${id}">Quitar de la biblioteca</button></div>` : pf ? html`<button class="btn alt" data-a="nuevoEj" data-v="copia:${id}">${ic('copy', 18)}Hacer una versión del club</button>` : ''}</div>`);
}
function formulario(/** @type {string} */ v) {
  const cop = v.startsWith('copia:'), id = v.replace('copia:', ''), e = /** @type {any} */ (id && ejercicio(id)) || { musculos: [], secundarios: [], equipo: [], alternativas: [], dificultad: 1, unidad: 'kg' }, m = (/** @type {string} */ k, /** @type {string} */ t, /** @type {Object<string,string>} */ N, /** @type {string[]} */ on) => html`<fieldset class="caja"><legend class="mut">${t}</legend><div class="marcas">${Object.entries(N).map(([x, n]) => html`<label class="marca"><input type="checkbox" data-${k}="${x}" ${on.includes(x) ? html`checked` : ''}>${n}</label>`)}</div></fieldset>`;
  abrirHoja(id && !cop ? 'Editar ejercicio' : 'Ejercicio del club', html`<form data-s="guardarEj" data-v="${cop ? '' : id}" novalidate>${campo('Nombre', 'xn', cop ? e.nombre + ' (club)' : e.nombre, { max: 80 })}<div class="dos">${campo('Objetivo', 'xo', e.objetivo || 'fuerza', { ops: Object.entries(OBJETIVO) })}${campo('Movimiento', 'xp', e.patron || 'sentadilla', { ops: Object.entries(PATRON) })}</div><div class="dos">${campo('Se registra en', 'xu', e.unidad, { ops: Object.entries(UNIDAD) })}${campo('Dificultad', 'xd', e.dificultad, { ops: Object.entries(DIFICULTAD) })}</div>${m('m', 'Músculos principales', MUSCULOS, e.musculos)}${m('n', 'También trabaja', MUSCULOS, e.secundarios)}${m('q', 'Equipamiento', EQUIPO, e.equipo)}
  ${campo('Preparación', 'xa', e.preparacion, { area: true, max: 600, ph: 'Cómo ubicarse antes de empezar' })}${campo('Ejecución', 'xb', e.ejecucion, { area: true, max: 600, ph: 'Cómo se hace el movimiento' })}${campo('Error frecuente', 'xc', e.error, { area: true, max: 600, ph: 'Qué evitar' })}${error()}<button class="btn">Guardar</button></form>`, alSalir);
}
acciones({
  filtroBib: (v, el) => { const [d, k] = v.split(':'), f = d === 'h' ? ui.fh : ui.fb; f[k] = el.value; f.mas = false; redibujar(d) }, masBib: d => { (d === 'h' ? ui.fh : ui.fb).mas = true; redibujar(d) },
  verEj, elegirEj: id => { const e = ejercicio(id), f = alElegir; if (e && f) return f(e) }, nuevoEj: v => formulario(v || ''),
  guardarEj: async id => {
    const v = valores('xn xo xp xu xd xa xb xc'), on = (/** @type {string} */ k) => /** @type {any[]} */ ([...document.querySelectorAll(`#hoja input[data-${k}]`)]).filter(e => e.checked).map(e => e.dataset[k]), musculos = on('m'), secundarios = on('n').filter(m => !musculos.includes(m)); if (v.xn.length < 2) return falta('xn', 'Escribí el nombre.'); if (!musculos.length) return falta('xn', 'Elegí al menos un músculo principal.'); if (!v.xa || !v.xb || !v.xc) return falta(!v.xa ? 'xa' : !v.xb ? 'xb' : 'xc', 'Completá la preparación, la ejecución y el error frecuente: es lo que ve el jugador.');
    const c = { nombre: v.xn, objetivo: v.xo, patron: v.xp, unidad: v.xu, dificultad: +v.xd, musculos, secundarios, equipo: on('q'), preparacion: v.xa, ejecucion: v.xb, error: v.xc }, nuevo = 'c' + llano(v.xn).replace(/[^a-z0-9]+/g, '_').slice(0, 12) + '_' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(0, 7).padStart(7, '0');
    const seguir = eligiendo && alElegir; if (await guardar(() => id ? C.cambiar('ejercicios', { id: 'eq.' + id }, c) : C.agregar('ejercicios', { ...c, id: nuevo, club_id: D.club.id }), { ok: 'Ejercicio guardado', recargar: false, olvida: 'bib' }) && seguir) { traerBib(); setTimeout(() => { elegirEjercicio(tituloElegir, seguir, arriba); ui.fh.q = v.xn; redibujar('h') }, 200) }
  },
  retirarEj: id => guardar(() => C.cambiar('ejercicios', { id: 'eq.' + id }, { activo: false }), { ok: 'Quitado de la biblioteca. Los programas que ya lo usan no cambian', recargar: false, olvida: 'bib', deshacer: () => guardar(() => C.cambiar('ejercicios', { id: 'eq.' + id }, { activo: true }), { recargar: false, olvida: 'bib' }) }),
  guardarVideo: id => { const u = $('#vu').value.trim(); if (!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(u)) return falta('vu', 'Pegá un enlace completo que empiece con https://'); return guardar(() => C.agregar('ejercicio_videos', { club_id: D.club.id, ejercicio_id: id, url: u }, 'club_id,ejercicio_id'), { ok: 'Enlace guardado', recargar: false, olvida: 'bib' }) },
  quitarVideo: id => guardar(() => C.quitar('ejercicio_videos', { club_id: 'eq.' + D.club.id, ejercicio_id: 'eq.' + id }), { ok: 'Enlace quitado', recargar: false, olvida: 'bib' })
});
