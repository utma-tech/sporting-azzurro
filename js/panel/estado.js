// Lo que el panel deduce de cada jugador: alertas, semáforo, cumplimiento, asistencia y carga. Se calcula una vez por carga de datos.
import * as D from '../datos/panel.js';
import { alertas, umbrales, semaforo, desdeFaltas } from '../nucleo/alertas.js';
import { cumplimiento, cumplimientoJunto, cargaMedia, porSemana, cargaPorTipo, enPeriodo } from '../nucleo/carga.js';
import { indice, contar } from '../nucleo/asistencia.js';
import { vigente, leToca, largo, fechaSesion, rige } from '../nucleo/programa.js';
import { lunes, media, diasEntre } from '../nucleo/util.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { opciones } from '../ui/piezas.js';
import { ui, dibujar } from './nav.js';
/** @typedef {ReturnType<typeof calcular>} Estado */
let de = /** @type {any} */ (null), dia = '', /** @type {Map<string,Estado>} */ memo = new Map(), ind = indice({ marcas: [], hechas: [] }), /** @type {Evento[]|null} */ evs = null;
function fresco() { const h = D.hoy(); if (de === D.P && dia === h) return; de = D.P; dia = h; memo = new Map(); ind = indice(D.P); evs = null }
export const limites = () => umbrales(D.club && D.club.umbrales);
export const activos = () => D.P.jugadores.filter(j => j.active);
function calcular(/** @type {D.Jugador} */ j) {
  const m = D.modelo(j), hoy = D.hoy(), R = m.registros(), P = m.todasPrevistas(), bien = m.bienestar(), d = D.P.disp[j.id] || null, vig = !!d && (!d.hasta || d.hasta >= hoy), u = limites(), ult = D.P.visto[j.id] || null;
  const faltas = eventosDe(j).filter(e => e.fecha >= desdeFaltas(hoy) && e.fecha <= hoy).filter(e => { const a = asistencia(e, j.id); return a && a.e === 'ausente' }).map(e => e.fecha);
  const al = D.rol('pf') ? alertas({ bien: /** @type {any[]} */ (bien), molestias: m.molestias(false), disp: d, faltas, previstas: P, semanas: porSemana(R, hoy, 5), ultimo: ult }, u, hoy) : [];
  return { j, m, R, P, bien, al, sem: semaforo(/** @type {any[]} */ (bien), u), disp: /** @type {'disponible'|'limitado'|'no'} */ (vig ? d.estado : 'disponible'), hasta: vig ? d.hasta : null, faltas, ultimo: ult, cumpl: cumplimiento(P, hoy), semana: porSemana(R, hoy, 2), actual: m.actual() };
}
/** se calcula una vez por jugador y se guarda hasta que cambien los datos @param {D.Jugador} j @returns {Estado} */
export function estadoDe(j) { fresco(); let e = memo.get(j.id); if (!e) { e = calcular(j); memo.set(j.id, e) } return e }

/** hace las cuentas de todos de a ratos, para que la pantalla no se trabe con un plantel grande */
export async function adelantar() { let t = performance.now(); for (const j of activos()) { estadoDe(j); if (performance.now() - t > 8) { await new Promise(f => setTimeout(f)); t = performance.now() } } }

/* ---------- LO QUE HAY EN EL CALENDARIO ---------- */
/** @typedef {{k:string,id:number|null,tipo:string,fecha:string,hora:string,titulo:string,lugar:string,notas:string,rpe:number|null,min:number|null,asig:number|null,sem:number|null,dia:number|null,plantel_id:any,grupo_id:any,player_id:any,rev:number,por:string,actualizado:string}} Evento */
/** Actividades guardadas y sesiones de gimnasio que salen de los programas con fecha @returns {Evento[]} */
export function eventos() {
  fresco(); if (evs) return evs; const o = D.P.act.map(a => /** @type {Evento} */ ({ k: 'a' + a.id, id: a.id, tipo: a.tipo, fecha: a.fecha, hora: a.hora, titulo: a.titulo, lugar: a.lugar, notas: a.notas, rpe: a.rpe_plan, min: a.min_plan, asig: a.asig_id, sem: a.sem, dia: a.dia, plantel_id: a.plantel_id, grupo_id: a.grupo_id, player_id: a.player_id, rev: a.rev, por: a.por, actualizado: a.actualizado }));
  const ya = new Set(o.filter(a => a.asig).map(a => `${a.asig}/${a.sem}-${a.dia}`));
  for (const a of D.P.asig) {
    const v = a.activa && a.inicio && D.publicada(a.programa_id), c = v && D.P.contenido[v.id]; if (!c) continue;
    c.semanas.forEach((/** @type {any} */ _, /** @type {number} */ i) => c.dias.forEach((/** @type {any} */ d, /** @type {number} */ n) => { if (ya.has(`${a.id}/${i + 1}-${n + 1}`)) return; o.push({ k: `g${a.id}-${i + 1}-${n + 1}`, id: null, tipo: 'gimnasio', fecha: fechaSesion(a.inicio, i + 1, d.dow || n + 1), hora: '', titulo: '', lugar: '', notas: '', rpe: null, min: null, asig: a.id, sem: i + 1, dia: n + 1, plantel_id: a.plantel_id, grupo_id: a.grupo_id, player_id: a.player_id, rev: 0, por: '', actualizado: '' }) }));
  }
  o.forEach(e => { if (e.asig && !e.titulo) { const a = D.P.asig.find(x => x.id === e.asig), v = a && D.publicada(a.programa_id), c = v && D.P.contenido[v.id], d = c && c.dias[(e.dia || 1) - 1]; e.titulo = d ? d.titulo : 'Gimnasio' } });
  // un día que se borró o se agregó no cambia lo que ya pasó: la sesión está si el día regía en esa fecha, si alguien la hizo o si se tomó asistencia
  const hechas = new Set(D.P.hechas.map(h => `${h[3]}/${h[4]}-${h[5]}`)), marcadas = new Set(D.P.marcas.map(m => m[0])), va = (/** @type {Evento} */ e) => { const a = e.asig && D.P.asig.find(x => x.id === e.asig), v = a && D.publicada(a.programa_id), c = v && D.P.contenido[v.id], d = c && c.dias[(e.dia || 1) - 1]; return !d || rige(d, e.fecha) || hechas.has(`${e.asig}/${e.sem}-${e.dia}`) || (e.id !== null && marcadas.has(e.id)) };
  return evs = o.filter(va).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora) || a.k.localeCompare(b.k));
}
export const evento = (/** @type {string} */ k) => eventos().find(e => e.k === k) || null;
/** gimnasio: solo si ese día vale para el jugador el programa de esa sesión @param {Evento} e @param {D.Jugador} j */
export const esPara = (e, j) => { if (!leToca(e, j, D.gruposDe(j.id))) return false; if (!e.asig) return true; const v = vigente(D.asignacionesDe(j), e.fecha); return !!v && v.id === e.asig };
export const eventosDe = (/** @type {D.Jugador} */ j) => eventos().filter(e => esPara(e, j));
export const jugadoresDe = (/** @type {Evento} */ e) => activos().filter(j => esPara(e, j));
export const asistencia = (/** @type {Evento} */ e, /** @type {string} */ j) => { fresco(); return ind(e, j) };
/** asistencia de un grupo en un período; solo lo que ya pasó @param {D.Jugador[]} L @param {string} a @param {string} b */
export function asistenciaDe(L, a, b) { const h = D.hoy(), E = eventos().filter(e => e.fecha >= a && e.fecha <= b && e.fecha <= h && e.tipo !== 'descanso'); return contar(L.flatMap(j => E.filter(e => esPara(e, j)).map(e => asistencia(e, j.id)))) }

/* ---------- RESUMEN DE UNA SEMANA ---------- */
/** @param {D.Jugador[]} L @param {string} a @param {string} b @param {boolean} [antes] la semana pasada usa la disponibilidad de hace 7 días */
export function semanaDe(L, a, b, antes = false) {
  const h = D.hoy(), E = L.map(estadoDe), { n, de, pct } = cumplimientoJunto(E.map(e => cumplimiento(e.P, h, a, b))), u = limites(), cargas = E.map(e => cargaPorTipo(e.R.filter(r => enPeriodo(r, a, b))));
  const bien = E.map(e => { const B = e.bien.filter(x => x.fecha >= a && x.fecha <= b); return B.length ? semaforo(/** @type {any[]} */ (e.bien.filter(x => x.fecha <= b)), u).nivel : null }).filter(Boolean), disp = L.map(j => antes ? D.P.disp7[j.id] || 'disponible' : estadoDe(j).disp);
  return { n, de, cumpl: pct, asist: asistenciaDe(L, a, b), carga: L.length ? cargaMedia(cargas).total : null, cargas, verdes: bien.filter(x => x === 'g').length, bien: bien.length, rojos: bien.filter(x => x === 'r').length, disp: disp.filter(x => x === 'disponible').length, limitados: disp.filter(x => x === 'limitado').length, no: disp.filter(x => x === 'no').length };
}
/** Avance en el programa: semana actual de cada uno @param {Estado} e */
export const avance = e => { const a = e.actual; if (!a) return 'Sin programa'; const w = e.m.semana(a); return w < 1 ? 'Empieza pronto' : w > largo(a) ? 'Terminado' : `Semana ${w} de ${largo(a)}` };
export const hace = (/** @type {string|null} */ f) => { if (!f) return 'Nunca'; const n = diasEntre(f, D.hoy()); return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : `Hace ${n} días` };
export { media, lunes };

/* ---------- FILTROS ---------- */
const F = () => ui.f ||= { q: '', cat: '', gr: '', pos: '', pl: '' };
export const filtrado = () => Object.values(F()).some(Boolean);
/** @param {D.Jugador[]} L */
export function filtrar(L) { const f = F(), q = f.q.trim().toLowerCase(); return L.filter(j => (!q || j.name.toLowerCase().includes(q)) && (!f.cat || j.categoria === f.cat) && (!f.pos || j.posicion === f.pos) && (!f.pl || String(j.plantel_id) === f.pl) && (!f.gr || D.gruposDe(j.id).includes(+f.gr))) }
export const unicos = (/** @type {'categoria'|'posicion'} */ k) => [...new Set(D.P.jugadores.map(j => j[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
/** barra de filtros; los que no tienen nada para elegir no aparecen. puesto: la posición se elige acá o, si no, con puestos() */
export function filtros(puesto = true) {
  const f = F(), s = (/** @type {string} */ k, /** @type {string} */ t, /** @type {[string|number,string][]} */ ops) => ops.length ? html`<select class="sel" aria-label="${t}" data-c="filtro" data-v="${k}">${opciones([['', t], ...ops], f[k])}</select>` : '';
  return html`<div class="filtros"><label class="busca">${ic('buscar', 18)}<span class="oculto">Buscar jugador</span><input class="in1 izq" id="fq" type="search" placeholder="Buscar jugador" value="${f.q}" data-i="filtro" data-v="q" autocomplete="off"></label>${s('cat', 'Categoría', unicos('categoria').map(x => [x, x]))}${s('gr', 'Grupo', D.P.grupos.map(g => [g.id, g.nombre]))}${puesto ? s('pos', 'Posición', unicos('posicion').map(x => [x, x])) : ''}${D.P.planteles.length > 1 ? s('pl', 'Plantel', D.P.planteles.map(g => [g.id, g.nombre])) : ''}${filtrado() ? html`<button class="lnk" data-a="sinFiltros">Quitar filtros</button>` : ''}</div>`;
}
/** la posición a la vista, si son pocas */
export const pocosPuestos = () => { const n = unicos('posicion').length; return n > 1 && n < 8 };
export const puestos = () => html`<div class="pils" role="group" aria-label="Posición">${['', ...unicos('posicion')].map(x => html`<button aria-pressed="${String(F().pos === x)}" data-a="puesto" data-v="${x}">${x || 'Todos'}</button>`)}</div>`;
acciones({ puesto: v => { F().pos = v; dibujar() }, filtro: (k, el) => { F()[k] = el.value; dibujar() }, sinFiltros: () => { ui.f = null; const q = document.getElementById('fq'); if (q) /** @type {any} */ (q).value = ''; dibujar() } });
