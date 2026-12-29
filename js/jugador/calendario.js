// Calendario del jugador: gimnasio, cancha, partidos, evaluaciones y descansos, por mes.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { TIPOS, ICONO } from '../ui/piezas.js';
import { srpe } from '../nucleo/carga.js';
import { SEMANA, fechaLarga, nf, diasDelMes, otroMes, nombreMes } from '../nucleo/util.js';
import { deRef, ui, dibujar } from './nav.js';
import { NOMBRE_ESTADO } from './inicio.js';
const punto = (/** @type {any} */ v) => html`<i class="${v.t === 'gimnasio' ? v.e : v.t}"></i>`;
function fila(/** @type {any} */ v) {
  if (v.t === 'gimnasio') {
    const r = v.x, s = M.sesionDe(r), d = M.datoSes(r); return html`<button class="row" data-a="${v.e === 'ok' ? 'verSesion' : 'abrirSesion'}" data-v="${deRef(r)}">${ic('gym')}<span class="g"><b>${s.titulo}</b><small>Semana ${r.sem} · ${NOMBRE_ESTADO[/** @type {'ok'} */ (v.e)]}${d.fin && srpe(d.rpe, d.min) ? ` · ${nf(/** @type {number} */ (srpe(d.rpe, d.min)))} UA` : ''}</small></span>${ic('right', 18)}</button>`;
  }
  const a = v.x, su = a.suelto, k = su ? su : M.registroDe(a), pide = (v.t === 'cancha' || v.t === 'partido') && (su || a.fecha <= J.hoy()), hizo = k.rpe != null && k.min != null, cuerpo = html`${ic(ICONO[/** @type {'cancha'} */ (v.t)])}<span class="g"><b>${(!su && a.titulo) || TIPOS[/** @type {'cancha'} */ (v.t)]}</b><small>${[su ? 'Fuera del calendario del club' : [a.hora, a.lugar].filter(Boolean).join(' · '), a.citado ? 'Citado como ' + a.citado : '', a.asistencia && a.asistencia !== 'presente' ? a.asistencia[0].toUpperCase() + a.asistencia.slice(1) : '', hizo ? `RPE ${k.rpe} · ${k.min} min · ${nf(/** @type {number} */ (srpe(k.rpe, k.min)))} UA` : pide ? 'Sin registrar' : a.rpe && a.min ? `Previsto: RPE ${a.rpe} · ${a.min} min` : ''].filter(Boolean).join(' · ')}</small>${a.notas ? html`<small class="txt">${a.notas}</small>` : ''}</span>`;
  return pide ? html`<button class="row" data-a="${su ? 'cancha' : 'registrarCancha'}" data-v="${su ? su.clave : a.id}">${cuerpo}${ic('right', 18)}</button>` : html`<div class="row">${cuerpo}</div>`;
}
export function vistaCalendario() {
  const hoy = J.hoy(), mes = ui.mes || hoy.slice(0, 7), F = diasDelMes(mes), A = M.agenda(F[0], F[F.length - 1]), dia = ui.dia && F.includes(ui.dia) ? ui.dia : F.includes(hoy) ? hoy : mes + '-01', del = A[dia] || [], tipos = new Set(Object.values(A).flat().map(v => v.t)), est = new Set(Object.values(A).flat().filter(v => v.t === 'gimnasio').map(v => v.e));
  const leyenda = [['ok', 'Completada'], ['todo', 'Pendiente'], ['part', 'Sin finalizar'], ['miss', 'Sin hacer']].filter(x => est.has(x[0])).concat([['cancha', 'Cancha'], ['partido', 'Partido'], ['evaluacion', 'Evaluación'], ['descanso', 'Descanso']].filter(x => tipos.has(x[0])));
  return { t: 'Calendario', s: J.paquete.club ? J.paquete.club.nombre : '', v: html`<section class="card"><div class="hd"><button class="icb" data-a="mes" data-v="-1" aria-label="Mes anterior">${ic('left')}</button><h2 aria-live="polite">${nombreMes(mes)}</h2><button class="icb" data-a="mes" data-v="1" aria-label="Mes siguiente">${ic('right')}</button></div>
  <div class="mes">${SEMANA.map(d => html`<span aria-hidden="true">${d.slice(0, 2)}</span>`)}${F.map(f => { const L = A[f] || []; return html`<button class="${f.slice(0, 7) !== mes ? 'fuera' : ''} ${f === hoy ? 'hoy' : ''}" aria-pressed="${String(f === dia)}" data-a="diaMes" data-v="${f}" aria-label="${fechaLarga(f)}${f === hoy ? ', hoy' : ''}: ${L.length ? L.map(v => TIPOS[/** @type {'cancha'} */ (v.t)].toLowerCase() + (v.t === 'gimnasio' ? ' ' + NOMBRE_ESTADO[/** @type {'ok'} */ (v.e)] : '')).join(', ') : 'nada'}"><b>${+f.slice(8)}</b><span class="pt">${L.slice(0, 3).map(punto)}</span></button>` })}</div>
  ${leyenda.length ? html`<div class="ley pt">${leyenda.map(([k, t]) => html`<span><i class="${k}"></i>${t}</span>`)}</div>` : ''}</section>
  <section class="card bk"><h2>${fechaLarga(dia)}</h2>${del.length ? del.map(fila) : html`<p class="pad mut">No hay nada previsto para este día.</p>`}</section>
  ${M.funcion('cancha') ? html`<button class="btn alt" data-a="registrarCancha" data-v="">${ic('plus', 18)}Registrar cancha o partido</button>` : ''}` };
}
acciones({ mes: v => { ui.mes = otroMes(ui.mes || J.hoy().slice(0, 7), +v); ui.dia = ''; dibujar() }, diaMes: v => { ui.dia = v; ui.mes = v.slice(0, 7); dibujar() } });
