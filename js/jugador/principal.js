// Arranque de la app del jugador: marco, pestañas, estado de la sincronización y versión nueva.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, pintar, acciones, siFalla } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { iniciarHoja, hojaAbierta, aviso } from '../ui/hoja.js';
import { siMarca } from '../ui/graficos.js';
import { aplicarTema, colorBarra } from '../ui/tema.js';
import { esperarPantalla } from '../ui/apertura.js';
import { marco } from '../ui/acceso.js';
import { nota, falla, cargando } from '../ui/piezas.js';
import { probar } from '../datos/guardado.js';
import { plural } from '../nucleo/util.js';
import { iniciarVersion } from '../ui/version.js';
import { ui, alDibujar, dibujar, guardarUi } from './nav.js';
import { pantallaIngreso, buscarClub, pedirIngreso } from './ingreso.js';
import { vistaInicio, primerNombre } from './inicio.js';
import { vistaCalendario } from './calendario.js';
import { vistaEntrenar } from './entrenar.js';
import './registrar.js';
import './finalizar.js';
import { vistaProgreso } from './progreso.js';
import { vistaBienestar } from './bienestar.js';
import { vistaPerfil, cara, rotulo, textoSync } from './perfil.js';
import { tic } from './cronometro.js';
const VISTAS = { inicio: vistaInicio, entrenar: vistaEntrenar, progreso: vistaProgreso, bienestar: vistaBienestar, perfil: vistaPerfil, calendario: vistaCalendario };
const PEST = [['inicio', 'Inicio', 'home'], ['entrenar', 'Entrenar', 'gym'], ['progreso', 'Progreso', 'chart'], ['bienestar', 'Bienestar', 'heart'], ['perfil', 'Perfil', 'user']];
const SYNC = { save: ['load', 'Guardando…'], ok: ['cok', 'Guardado'], off: ['coff', 'Sin conexión'], pend: ['cup', 'Pendiente'], err: ['alert', 'Error al subir'], auth: ['lock', 'Volvé a ingresar'], susp: ['lock', 'Suspendido'], lleno: ['alert', 'No se guarda'] };
let traspaso = '', quieto = 0, antes = '';
function marcoSync() {
  const el = $('#sync'); if (!J.ses) { el.replaceChildren(); el.className = ''; antes = ''; return } const e = J.estadoSync(), n = J.faltan(), t = (trayendo() ? 'Actualizando…' : SYNC[e][1]) + (n && e !== 'save' && e !== 'ok' ? ` (${n})` : '');
  if (e !== antes) { clearTimeout(quieto); el.className = e; if (e === 'ok') quieto = window.setTimeout(() => el.classList.add('quiet'), 2000); antes = e } pintar(el, html`${ic(SYNC[e][0], 18)}<span>${t}</span>`); el.setAttribute('aria-label', textoSync());
}
/** recién ingresó en este celular y la primera bajada está en camino */
const trayendo = () => J.sinBajar() && ['ok', 'save'].includes(J.estadoSync());
/** avisos que tienen que verse en cualquier pestaña */
function banda() {
  const e = J.estadoSync(); if (e === 'susp') return nota('r', 'lock', html`<b>El acceso de tu club está suspendido.</b> Podés seguir viendo y cargando en este celular: tus datos están guardados y se suben cuando el club lo reactive.`);
  if (e === 'auth') return nota('w', 'lock', html`<b>Tu sesión se cerró.</b> ${J.faltan() ? `Tenés ${plural(J.faltan(), 'cambio', 'cambios')} sin subir.` : 'Podés seguir viendo lo guardado.'} <button class="lnk" data-a="reingresar">Volver a ingresar</button>`);
  return J.sinBajar() && !trayendo() ? nota('w', 'coff', html`<b>Todavía no bajaron tus datos.</b> Lo que ves está incompleto. <button class="lnk" data-a="sincronizar">Reintentar</button>`) : '';
}
function pantalla() {
  const fuera = !J.ses; document.body.classList.toggle('auth', fuera); colorBarra(); if (!fuera && !VISTAS[/** @type {'inicio'} */ (ui.tab)]) ui.tab = 'inicio';
  document.body.classList.toggle('train', !fuera && ui.tab === 'entrenar'); document.body.classList.toggle('perfil', !fuera && ui.tab === 'perfil'); marcoSync();
  if (fuera) { pintar($('#vista'), traspaso ? marco('Acceso de jugadores', traspaso === 'corte' ? html`<div class="stack" role="alert">${nota('w', 'coff', html`<b>Hace falta conexión una vez para terminar de actualizar la app.</b> Lo que cargaste está guardado en este celular.`)}<button class="btn" data-a="traspasar">Reintentar</button></div>` : html`<p class="mut" role="status">Actualizando la app…</p>`) : pantallaIngreso()); return tic() }
  let v; try { v = trayendo() ? { t: 'Hola, ' + primerNombre(), s: 'Trayendo tus datos…', v: cargando(4) } : VISTAS[/** @type {'inicio'} */ (ui.tab)]() } catch (e) { console.error(e); v = { t: 'Algo salió mal', s: '', v: falla('No se pudo mostrar esta pantalla', html`<span>Tus datos están guardados.</span><button class="btn sm" data-a="recargar">Volver a cargar</button>`) } }
  $('#ttl').textContent = v.t; $('#subt').textContent = v.s; document.title = v.t + ' · Azzurro Performance'; pintar($('#ava'), cara()); $('#ava').setAttribute('aria-label', rotulo('ir a tu perfil')); $('#ava').hidden = ui.tab === 'perfil';
  pintar($('#vista'), html`${banda()}${v.v}`); const on = ui.tab === 'calendario' ? 'inicio' : ui.tab;
  pintar($('#nav div'), PEST.map(([k, t, i]) => html`<button data-a="ir" data-v="${k}" ${on === k ? html`aria-current="page"` : ''}>${ic(i, 23)}${t}${k === 'entrenar' ? html`<span class="bdg" id="nbdg" hidden></span>` : ''}</button>`)); tic();
}
alDibujar(pantalla); siMarca(dibujar); siFalla(e => { console.error(e); aviso('Algo no salió bien. Probá de nuevo.') });
J.escuchar(q => {
  if (q === 'sync') { marcoSync(); const p = ui.tab === 'perfil' && !hojaAbierta(); if (p || J.sinBajar() || ['auth', 'susp', 'lleno'].includes(J.estadoSync())) pantalla(); return }
  if (q === 'paquete') aplicarTema(J.paquete.club); avanzar(); pantalla();
});
acciones({ recargar: () => location.reload(), reingresar: pedirIngreso, sincronizar: async () => { await J.reintentar(); await J.traer(); dibujar(); if (J.estadoSync() === 'ok') aviso('Todo guardado en la nube') }, tocarSync: () => { if (J.estadoSync() === 'auth') pedirIngreso(); else if (J.faltan()) J.reintentar(); else $('#sync').classList.toggle('quiet') }, traspasar });
async function traspasar() { traspaso = 'va'; dibujar(); const r = await J.traspasar(); traspaso = r === 'corte' ? 'corte' : ''; if (r === 'listo') { entrar() } else if (r === 'no') { dibujar(); buscarClub() } else dibujar() }
/** la semana se guarda, así que solo se calcula con los datos ya bajados: si no, un celular nuevo pisaría la real con la 1 */
function avanzar() { if (!J.sinBajar()) M.avanzarSemana() }
function entrar() { aplicarTema(J.paquete.club); avanzar(); dibujar(); setTimeout(J.actualizar) } // primero se ve; después se busca lo nuevo
/* ---------- ARRANQUE ---------- */
if (window.top !== window.self) document.body.replaceChildren(); // no se muestra dentro de otra página
else {
  esperarPantalla(); iniciarHoja(); probar(); const v = localStorage.getItem.bind(localStorage); let dia = J.hoy();
  if (J.iniciar()) { const a = M.activa(); if (a && ui.tab === 'entrenar') ui.r = a; else { ui.tab = 'inicio'; ui.r = null; ui.mes = ui.dia = ui.bdia = '' } guardarUi(); entrar() } else if (v('azz_auth_v1') && !v('ap:traspaso')) traspasar(); else { dibujar(); buscarClub() }
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; tic(); if (!J.ses) return; if (J.hoy() !== dia) { dia = J.hoy(); avanzar(); dibujar() } J.actualizar() });
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; if (J.ses) dibujar() } }); setInterval(() => { if (J.ses && ui.tab === 'entrenar' && M.activa() && !document.hidden) dibujar() }, 30000);
  iniciarVersion(() => !!(J.ses && M.activa())); /** @type {any} */ (window).APP = 'lista';
}
