// Esfuerzo y minutos de cancha y partidos, estén o no en el calendario del club.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones } from '../ui/base.js';
import { abrirHoja, pintarHoja, cerrarHoja, aviso } from '../ui/hoja.js';
import { campo, escalaRpe, seg, TIPOS } from '../ui/piezas.js';
import { srpe } from '../nucleo/carga.js';
import { fechaLarga, nf, esFecha } from '../nucleo/util.js';
import { dibujar } from './nav.js';
/** @type {{k:string,act:any,tipo:string,rpe:number|null,min:any,nota:string,fecha:string,nuevo:boolean}|null} */ let F = null; let error = '';
const cuerpo = () => { if (!F) return ''; const c = +F.min > 0 ? srpe(F.rpe, +F.min) : null; return html`<form data-s="guardarCancha" novalidate class="stack">
  <p class="mut">${F.act ? [fechaLarga(F.fecha), F.act.titulo, F.act.lugar].filter(Boolean).join(' · ') : 'Para lo que hiciste fuera del calendario del club.'}</p>
  ${F.act ? '' : html`${seg([['cancha', 'Cancha'], ['partido', 'Partido']], F.tipo, 'tipoCancha', 'Tipo')}${campo('Fecha', 'cf', F.fecha, { tipo: 'date' })}`}
  ${escalaRpe(F.tipo === 'partido' ? '¿Qué tan exigente fue el partido?' : '¿Qué tan exigente fue el entrenamiento?', F.rpe, 'rpeCancha')}
  <label class="hd" for="cm"><b>${F.tipo === 'partido' ? 'Minutos jugados' : 'Duración (min)'}</b><span class="dur"><button type="button" data-a="minCancha" data-v="-5" aria-label="5 minutos menos">−5</button><input id="cm" class="in1" inputmode="numeric" data-sel value="${F.min}" data-i="escribeMin"><button type="button" data-a="minCancha" data-v="5" aria-label="5 minutos más">+5</button></span></label>
  ${c !== null ? html`<p class="mut">Carga: ${F.rpe} × ${F.min} min = <b>${nf(c)} UA</b></p>` : ''}
  <p class="err" role="alert">${error}</p><button class="btn">Guardar</button>${F.nuevo ? '' : html`<button type="button" class="btn alt bad" data-a="quitarCancha">Borrar este registro</button>`}</form>` };
/** @param {string} id actividad del calendario; vacío: registro suelto @param {string} [clave] registro suelto ya guardado */
export function registrarCancha(id, clave) {
  const a = id ? J.paquete.actividades.find(x => String(x.id) === String(id)) : null, k = clave || (a ? M.kCancha(a) : ''), v = k ? J.dato(k) : {}; error = '';
  F = { k, act: a, tipo: (a && a.tipo) || v.tipo || 'cancha', rpe: v.rpe ?? null, min: v.min ?? (a && a.min) ?? '', nota: '', fecha: a ? a.fecha : k ? k.split('/')[1] : J.hoy(), nuevo: v.rpe == null };
  abrirHoja(TIPOS[/** @type {'cancha'} */ (F.tipo)] + (F.act || !F.nuevo ? '' : ' fuera del calendario'), cuerpo());
}
const leerMin = () => { const e = $('#cm'); if (F && e) F.min = e.value.trim(); const f = $('#cf'); if (F && f) F.fecha = f.value };
acciones({
  registrarCancha: v => registrarCancha(v), cancha: v => registrarCancha('', v),
  rpeCancha: v => { leerMin(); if (F) F.rpe = +v; error = ''; pintarHoja(cuerpo()) }, tipoCancha: v => { leerMin(); if (F) F.tipo = v; pintarHoja(cuerpo()) }, escribeMin: () => { leerMin(); pintarHoja(cuerpo()) },
  minCancha: v => { leerMin(); if (F) F.min = Math.min(300, Math.max(5, (parseInt(F.min) || 0) + +v)); pintarHoja(cuerpo()) },
  guardarCancha: () => {
    if (!F) return; leerMin(); const m = String(F.min); error = F.rpe === null ? 'Elegí el esfuerzo, de 0 a 10.' : !/^\d{1,3}$/.test(m) || +m < 1 || +m > 300 ? 'Revisá los minutos: de 1 a 300.' : !esFecha(F.fecha) || F.fecha > J.hoy() ? 'Revisá la fecha: no puede ser futura.' : ''; if (error) return pintarHoja(cuerpo());
    const k = F.act ? F.k : `k/${F.fecha}/${F.k && F.k.split('/')[1] === F.fecha ? F.k.split('/')[2] : 'p' + J.hora().toString(36)}`; if (F.k && k !== F.k) J.guardar(F.k, { quitado: true });
    J.guardar(k, { tipo: F.tipo, rpe: F.rpe, min: +m, act: F.act ? F.act.id : null, quitado: null }); cerrarHoja(); dibujar(); aviso(`Registrado: ${nf(/** @type {number} */ (srpe(F.rpe, +m)))} UA`);
  },
  quitarCancha: () => { if (!F) return; const k = F.k, act = F.act, v = { ...J.dato(k) }; J.guardar(k, act ? { rpe: null, min: null } : { quitado: true }); cerrarHoja(); dibujar(); aviso('Registro borrado', { deshacer: () => { J.guardar(k, act ? { rpe: v.rpe, min: v.min } : { quitado: null }); dibujar() } }) }
});
