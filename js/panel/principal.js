// Arranque del panel: cuenta, club abierto, pestañas según el rol y estado de la conexión.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { Corte } from '../datos/red.js';
import { html, $, alTitulo, pintar, acciones, siFalla } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { iniciarHoja, abrirHoja, cerrarHoja, hojaAbierta, aviso } from '../ui/hoja.js';
import { siMarca } from '../ui/graficos.js';
import { aplicarTema, escudo, iniciales } from '../ui/tema.js';
import { nota, falla, cargando } from '../ui/piezas.js';
import { iniciarVersion } from '../ui/version.js';
import { diaMes, fechaCorta, fechaDe, horaDe } from '../nucleo/util.js';
import { ui, ruta, ir, cambiarRuta, alDibujar, dibujar, iniciarNav, olvidar, vaciar } from './nav.js';
import { pantallaIngreso, pantallaClubes, alEntrar, pedirClave, enClave, conError, ROL } from './ingreso.js';
import { vistaInicio } from './inicio.js';
import { adelantar } from './estado.js';
import { vistaJugadores } from './jugadores.js';
import { vistaProgramas, editando } from './programas.js';
import { vistaCalendario } from './calendario.js';
import { vistaReportes } from './reportes.js';
import { vistaClub } from './club.js';
import { vistaPlataforma } from './plataforma.js';
/** pestaña: [nombre, ícono, roles, pantalla] @type {Object<string,[string,string,string[],()=>{t:string,s?:any,v:any,acc?:any,cab?:any}]>} */
const TABS = {
  inicio: ['Inicio', 'home', ['pf', 'dt', 'admin'], vistaInicio], jugadores: ['Jugadores', 'users', ['pf', 'dt', 'admin'], vistaJugadores], programas: ['Programas', 'list', ['pf', 'dt', 'admin'], vistaProgramas], calendario: ['Calendario', 'cal', ['pf', 'dt', 'admin'], vistaCalendario],
  reportes: ['Reportes', 'chart', ['pf'], vistaReportes], club: ['Club', 'gear', ['admin'], vistaClub], plataforma: ['Plataforma', 'edificio', [], vistaPlataforma]
};
/** '' listo · va cargando · corte sin conexión y sin copia · mal */
/** no es lo mismo quedarse sin señal que un servidor que no contesta */
let caido = false; const corte = () => caido ? 'El servidor no responde' : navigator.onLine ? 'No se pudo conectar' : 'Sin conexión';
const fallo = (/** @type {any} */ e) => { est = e instanceof Corte ? 'corte' : 'mal'; caido = e instanceof Corte && e.caido; error = C.motivo(e) };
const suspendido = () => !!D.club && D.club.estado === 'suspendido';
let est = '', error = '', trayendo = /** @type {Promise<void>|null} */ (null);
const pestanas = () => Object.keys(TABS).filter(k => k === 'plataforma' ? D.cuenta && D.cuenta.plataforma : D.rol(...TABS[k][2]));
const vistoEl = (/** @type {number} */ t) => (Date.now() - t > 72e6 ? fechaCorta(fechaDe(t)) + ', ' : '') + horaDe(t);
/** en el celular la barra lateral es un menú que se abre y se cierra; lo de atrás queda fuera de alcance mientras tanto @param {boolean} abre */
function menu(abre) {
  if (document.body.classList.contains('menu') === abre) return; document.body.classList.toggle('menu', abre); $('#menu').setAttribute('aria-expanded', String(abre));
  for (const q of ['#top', '#banda', '#vista']) $(q).inert = abre; const f = abre ? $('#nav [aria-current]') : $('#menu'); if (f) f.focus({ preventScroll: true });
}
function marco() {
  const c = D.club, y = C.yo, n = (c && c.yo) || (y && y.correo) || ''; $('#club').textContent = c ? c.nombre : 'Azzurro Performance'; pintar($('#menu'), ic('menu', 22));
  const quien = c ? c.yo : 'Administración', rol = c ? c.roles.map((/** @type {'pf'} */ r) => ROL[r]).join(', ') : 'Plataforma'; pintar($('#cuenta'), html`<span class="av" aria-hidden="true">${iniciales(n || '?')}</span><span class="g"><b>${quien}</b><small>${rol}</small></span><span class="oculto">Cuenta y clubes</span>`);
  const e = $('#estado'), va = !!trayendo || est === 'va', off = D.deCopia && !suspendido(); e.className = va ? 'gira' : off ? 'off' : ''; e.hidden = !c; pintar(e, html`${ic(off && !va ? 'coff' : 'giro', 18)}<span>${va ? 'Actualizando…' : off ? (caido ? 'Sin actualizar' : 'Sin conexión') : D.bajada && !suspendido() ? vistoEl(D.bajada) : ''}</span>`); e.setAttribute('aria-label', va ? 'Actualizando' : D.bajada ? `Datos de las ${vistoEl(D.bajada)}. Actualizar` : 'Actualizar');
}
let enLista = ''; // de quién es la ficha a la que ya se llevó la lista del costado
function pantalla() {
  const dentro = C.yo && D.cuenta && !enClave() && ruta.tab !== 'invitacion', plat = dentro && D.cuenta && D.cuenta.plataforma, abierto = dentro && (D.club || (plat && ruta.tab === 'plataforma')); const abre = C.yo && !D.cuenta && !enClave() && ruta.tab !== 'invitacion' && est === 'va'; document.body.classList.toggle('auth', !abierto && !abre);
  if (abre) { document.title = 'Panel · Azzurro Performance'; marco(); pintar($('#nav div'), ''); pintar($('#banda'), ''); return pintar($('#vista'), cargando(4)) }
  if (C.yo && !D.cuenta && !enClave() && ruta.tab !== 'invitacion') { document.title = 'Panel · Azzurro Performance'; return pintar($('#vista'), html`<div class="login"><div class="stack">${falla(est === 'corte' ? corte() : 'No se pudieron traer tus datos', html`<span>${est === 'corte' ? 'Todavía no hay una copia guardada en este equipo.' : error}</span><button class="btn sm" data-a="abrirDeNuevo">Reintentar</button>`)}<button class="btn alt" data-a="salirPanel">Cerrar sesión</button></div></div>`) }
  if (!abierto) { document.title = 'Panel · Azzurro Performance'; return pintar($('#vista'), dentro ? pantallaClubes() : pantallaIngreso()) }
  const T = pestanas(), k = T.includes(ruta.tab) ? ruta.tab : T[0]; if (k !== ruta.tab) return cambiarRuta(k); marco();
  pintar($('#nav div'), T.map(t => html`<button data-a="ir" data-v="${t}" ${t === k ? html`aria-current="page"` : ''}>${ic(TABS[t][1], 20)}<span>${TABS[t][0]}</span></button>`));
  const susp = suspendido() && k !== 'plataforma'; pintar($('#banda'), susp ? '' : D.deCopia && est !== 'va' ? nota('w', 'coff', html`<b>${corte()}.</b> Son los datos bajados el ${diaMes(fechaDe(D.bajada))} a las ${horaDe(D.bajada)}. Podés mirar, pero no guardar cambios. <button class="lnk" data-a="actualizar">Reintentar</button>`) : D.club && D.bajada && !trayendo && (est === 'corte' || est === 'mal') ? nota('w', 'coff', html`<b>${est === 'corte' ? corte() : 'No se pudo actualizar'}.</b> Son los datos de las ${vistoEl(D.bajada)}. <button class="lnk" data-a="actualizar">Reintentar</button>`) : '');
  let v; try { v = susp ? { t: 'Acceso suspendido', v: nota('r', 'lock', html`<b>El acceso de ${D.club.nombre} está suspendido.</b> No se borró ningún dato. Consultá con quien administra la plataforma.`) } : k !== 'plataforma' && !D.bajada ? { t: TABS[k][0], v: est === 'va' ? cargando(4) : falla(est === 'corte' ? corte() : 'No se pudieron traer los datos', html`<span>${est === 'corte' ? 'Todavía no hay una copia de este club en este equipo.' : error}</span><button class="btn sm" data-a="actualizar">Reintentar</button>`) } : TABS[k][3]() }
  catch (e) { console.error(e); v = { t: 'Algo salió mal', v: falla('No se pudo mostrar esta pantalla', html`<span>Los datos están guardados.</span><button class="btn sm" data-a="recargarPanel">Volver a cargar</button>`) } }
  document.title = `${v.t} · ${D.club ? D.club.nombre : 'Plataforma'}`; pintar($('#vista'), html`${v.cab || html`<div class="cab"><div><h1 id="ttl" tabindex="-1">${v.t}</h1>${v.s ? html`<p class="mut">${v.s}</p>` : ''}</div>${v.acc ? html`<div class="acc">${v.acc}</div>` : ''}</div>`}${v.v}`);
  const pl = $('.lado2 [aria-current]'); if (pl && ruta.id !== enLista) { const n = pl.parentElement; n.scrollTop = pl.offsetTop - n.offsetTop - 60 } enLista = pl ? ruta.id : '';
  const act = $('.subt [aria-current]'); if (act) { const n = act.parentElement; n.scrollLeft = act.offsetLeft - n.offsetLeft - (n.clientWidth - act.clientWidth) / 2 }
}
/** vuelve a leer roles, identidad y estado del club: pudieron cambiar con el panel abierto. Devuelve si hay datos para bajar */
async function refrescar() {
  const c = D.club; if (Date.now() - D.cuentaEn > 2e4) { await D.traerCuenta(); if (D.club !== c) return false; const x = D.cuenta ? D.cuenta.clubes.find(z => z.id === c.id) : null; if (!x) { D.elegirClub(null); D.borrarCopia(); aplicarTema(null); aviso(`Ya no tenés acceso a ${c.nombre}.`); return false } D.cambiarClub(x); aplicarTema(x) }
  return !suspendido();
}
/** vuelve a bajar los datos del club abierto */
export function actualizar() {
  if (trayendo) return trayendo; if (!D.club) return Promise.resolve(); est = 'va'; const c = D.club; olvidar();
  trayendo = refrescar().then(si => si ? D.cargar().then(adelantar) : undefined).then(() => { est = '' }, e => { fallo(e); if (est === 'corte' && !D.bajada) D.abrirCopia(c.id); }).finally(() => { trayendo = null; dibujar() }); dibujar(); return trayendo;
}
async function abrir() {
  if (!C.yo) return dibujar(); est = 'va'; const llega = D.traerCuenta(); llega.catch(() => 0);
  // lo último que se vio en este equipo aparece enseguida, mientras llega lo nuevo
  if (!D.club && ruta.tab !== 'invitacion' && ruta.tab !== 'plataforma' && D.abrirCopia(D.ultimoClub())) { aplicarTema(D.club); await adelantar() } dibujar();
  try {
    const c = await llega; est = ''; if (ruta.tab === 'invitacion' && ruta.id) return dibujar(); const u = D.ultimoClub(), L = c ? c.clubes : [], x = L.find(z => z.id === u) || (L.length === 1 && !(c && c.plataforma) ? L[0] : null);
    if (!L.length && c && c.plataforma && ruta.tab !== 'plataforma') cambiarRuta('plataforma'); if (x && D.club && D.bajada && D.club.id === x.id) { D.cambiarClub(x); aplicarTema(x); return actualizar() } if (x) return abrirClub(x); if (D.club) { D.elegirClub(null); D.borrarCopia(); aplicarTema(null) } dibujar();
  } catch (e) { fallo(e); if (C.yo && est === 'corte' && D.abrirCopia()) aplicarTema(D.club); dibujar() }
}
function abrirClub(/** @type {any} */ c) { D.elegirClub(c); ui.f = null; vaciar(); aplicarTema(c); return actualizar() }
async function salir(aca = true) { if (hojaAbierta()) cerrarHoja(); if (aca) await C.salir(); D.cerrar(); D.borrarCopia(); vaciar(); aplicarTema(null); for (const k in ui) delete ui[k]; if (ruta.tab !== 'invitacion') cambiarRuta(''); else dibujar() }
alDibujar(pantalla); siMarca(dibujar); siFalla(e => { console.error(e); aviso('Algo no salió bien. Probá de nuevo.') }); alEntrar(() => abrir().finally(alTitulo)); C.siSale(() => { conError('Tu sesión se cerró. Volvé a ingresar.'); salir(false) });
acciones({
  menu: () => menu(!document.body.classList.contains('menu')), recargarPanel: () => location.reload(), abrirDeNuevo: abrir, salirPanel: () => salir(), actualizar: async () => { await actualizar(); if (!est && D.club && !suspendido()) aviso('Datos actualizados') }, claveNueva: () => { cerrarHoja(); pedirClave(); dibujar() },
  abrirClub: id => { const c = D.cuenta && D.cuenta.clubes.find(x => x.id === id); if (hojaAbierta()) cerrarHoja(); if (c) { cambiarRuta(''); abrirClub(c).finally(alTitulo) } }, abrirPlataforma: () => { if (hojaAbierta()) cerrarHoja(); ir('plataforma') },
  menuCuenta: () => { const L = D.cuenta ? D.cuenta.clubes : []; abrirHoja('Tu cuenta', html`<div class="stack"><p class="mut">${C.yo ? C.yo.correo : ''}</p>${L.length > 1 || (L.length && D.cuenta && D.cuenta.plataforma) ? html`<h3>Clubes</h3><section class="rows caja">${L.map(c => html`<button class="row" data-a="abrirClub" data-v="${c.id}">${escudo(c, 32)}<span class="g"><b>${c.nombre}</b><small>${c.roles.map((/** @type {'pf'} */ r) => ROL[r]).join(', ')}</small></span>${D.club && c.id === D.club.id ? ic('check', 18) : ''}</button>`)}</section>` : ''}<section class="rows caja"><button class="row" data-a="claveNueva">${ic('lock')}<span class="g">Cambiar contraseña</span></button><a class="row" href="./">${ic('celu')}<span class="g">Ver la app del jugador</span></a><button class="row out" data-a="salirPanel">${ic('out')}<span class="g">Cerrar sesión</span></button></section></div>`) }
});
/* ---------- ARRANQUE ---------- */
if (window.top !== window.self) document.body.replaceChildren(); // no se muestra dentro de otra página
else {
  iniciarHoja(); const llego = C.desdeEnlace(); iniciarNav(); if (C.yo) est = 'va'; dibujar(); llego.then(r => { if (r && r.error) conError(r.error); else if (r && r.tipo === 'recovery') pedirClave(); if (r) dibujar(); return enClave() ? null : abrir() });
  $('#nav').addEventListener('click', () => menu(false)); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false) });
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; menu(false); dibujar() } }); addEventListener('online', () => { if (D.deCopia || !D.bajada) abrir() });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && D.club && !editando() && !hojaAbierta() && Date.now() - D.bajada > 6e4) actualizar() }); iniciarVersion(() => editando() || hojaAbierta(), true); /** @type {any} */ (window).APP = 'lista';
}
