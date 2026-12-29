// Final de la sesión: esfuerzo, duración, observación y confirmación de que se guardó.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones, vibrar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, pintarHoja, cerrarHoja, hojaAbierta } from '../ui/hoja.js';
import { nota, escalaRpe, campo } from '../ui/piezas.js';
import { minutos, planHecho, items } from '../nucleo/programa.js';
import { srpe } from '../nucleo/carga.js';
import { fechaDe, nf, plural } from '../nucleo/util.js';
import { vista } from './entrenar.js';
import { reanudar } from './registrar.js';
import { cortarDescanso } from './cronometro.js';
import { dibujar, ir } from './nav.js';
/** @type {{r:import('./modelo.js').Ref,rpe:number|null,min:any,nota:string,de:string}|null} */ let F = null; let error = '';
const cuerpo = () => { if (!F) return ''; const c = M.cuenta(F.r), falta = !M.completo(J.dato(M.kBien(M.fechaDeSes(F.r) || J.hoy()))) && !M.terminada(F.r); return html`<form class="stack" data-s="terminar" novalidate><p class="mut">Semana ${F.r.sem} · ${c.hechas} de ${plural(c.tot, 'serie', 'series')}</p>
  ${falta && M.acepto() ? nota('w', 'heart', html`Falta tu bienestar de hoy. <button type="button" class="lnk" data-a="irBienestar">Completarlo</button>`) : ''}
  ${escalaRpe('¿Qué tan exigente fue el entrenamiento?', F.rpe, 'rpeSesion')}
  <label class="hd" for="fmin"><span><b>Duración (min)</b><br><small class="mut">${F.de}</small></span><span class="dur"><button type="button" data-a="minSesion" data-v="-5" aria-label="5 minutos menos">−5</button><input id="fmin" class="in1" inputmode="numeric" data-sel value="${F.min}"><button type="button" data-a="minSesion" data-v="5" aria-label="5 minutos más">+5</button></span></label>
  ${campo('Observación de la sesión (opcional)', 'fnota', F.nota, { area: true, max: 500, ph: 'Lo ve tu preparador físico' })}<p class="err" role="alert">${error}</p><button class="btn">Terminar y guardar</button></form>` };
const leer = () => { if (F && $('#fmin')) { F.min = $('#fmin').value.trim(); F.nota = $('#fnota').value.trim() } };
function abrir() {
  const r = vista(); if (!r) return; const s = M.datoSes(r), t = M.minutosReales(r), real = t >= 10 && t <= 240; error = '';
  F = { r, rpe: s.rpe ?? null, min: s.min || (real ? t : minutos(M.sesionDe(r))), nota: s.nota || '', de: s.min ? 'La que guardaste' : real ? 'Desde que empezaste, sin las pausas' : 'Estimada por el programa' }; abrirHoja(M.terminada(r) ? 'Actualizar sesión' : 'Finalizar entrenamiento', cuerpo());
}
async function enviar() {
  if (!F) return; const r = F.r, caja = (/** @type {string} */ o, /** @type {string} */ i, /** @type {string} */ t, /** @type {any} */ p, /** @type {any} */ b) => pintarHoja(html`<div class="res" role="status"><div class="o ${o}">${ic(i, 30, i === 'load' ? 'gira' : '')}</div><b>${t}</b><p class="mut">${p}</p>${b}</div>`, 'Entrenamiento');
  caja('s', 'load', 'Guardando la sesión…', 'Ya está guardada en este celular.', ''); const e = await J.reintentar(); dibujar(); if (!hojaAbierta()) return; const s = M.datoSes(r);
  const fin = html`<button class="btn" data-a="cerrarEIr" data-v="progreso/resumen">Ver mi progreso</button><button class="btn alt" data-a="cerrarEIr" data-v="inicio">Volver al inicio</button>`;
  if (e === 'ok') caja('', 'check', 'Sesión guardada', `${s.done} de ${plural(s.tot, 'serie', 'series')} · ${s.min} min · ${nf(srpe(s.rpe, s.min) || 0)} UA`, fin);
  else caja('w', e === 'off' ? 'coff' : 'alert', e === 'off' ? 'Sin conexión' : e === 'auth' ? 'Tenés que volver a ingresar' : 'Todavía no se pudo subir', J.estadoSync() === 'lleno' ? 'Este celular no está guardando los datos: no cierres la app hasta tener señal.' : 'La sesión quedó guardada en este celular y se sube sola cuando se pueda.', html`<button class="btn" data-a="reenviar">Reintentar ahora</button><button class="btn alt" data-a="cerrarEIr" data-v="inicio">Volver al inicio</button>`);
}
acciones({
  finalizar: abrir, reenviar: enviar, cerrarEIr: v => { const [t, s] = v.split('/'); cerrarHoja(); ir(t, s) }, irBienestar: () => { cerrarHoja(); const e = $('#bien'); if (e) e.scrollIntoView({ block: 'center' }); else ir('bienestar') },
  rpeSesion: v => { leer(); if (F) F.rpe = +v; error = ''; vibrar(8); pintarHoja(cuerpo()) }, minSesion: v => { leer(); if (F) F.min = Math.min(300, Math.max(5, (parseInt(F.min) || 0) + +v)); pintarHoja(cuerpo()) },
  terminar: () => {
    if (!F) return; leer(); const m = String(F.min); error = F.rpe === null ? 'Elegí el esfuerzo de la sesión, de 0 a 10.' : !/^\d{1,3}$/.test(m) || +m < 1 || +m > 300 ? 'Revisá la duración: de 1 a 300 minutos.' : ''; if (error) return pintarHoja(cuerpo());
    const r = F.r, s = M.datoSes(r), ses = M.sesionDe(r), a = M.asignacion(r.asig), c = M.cuenta(r); reanudar(r); // una sola sesión por semana y día: volver a guardar actualiza, no duplica
    J.guardar(M.kSes(r), { fin: s.fin || J.hora(), f: s.f || (s.ini ? fechaDe(s.ini) : J.hoy()), rpe: F.rpe, min: +m, done: c.hechas, tot: c.tot, vol: c.vol, nota: F.nota || null, ...(s.fin && s.plan ? {} : { plan: planHecho(ses), tit: ses.titulo, ver: a ? a.version : null }) }); cortarDescanso(); return enviar();
  }
});
export { items };
