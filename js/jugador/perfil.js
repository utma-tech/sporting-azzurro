// Perfil: foto, programa, recordatorios, ayuda, sincronización y salida.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones, si } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, aviso, confirmar } from '../ui/hoja.js';
import { llave, lista, nota } from '../ui/piezas.js';
import { iniciales } from '../ui/tema.js';
import { fechaAr, fechaDe, horaDe, plural, fechaLarga } from '../nucleo/util.js';
import { largo } from '../nucleo/programa.js';
import { conPrefijo } from '../nucleo/datos.js';
import { dibujar, reiniciarUi } from './nav.js';
import { cortarDescanso } from './cronometro.js';
import { instalada } from './guias.js';
import { CONSENTIMIENTO } from './bienestar.js';
export const nombre = () => { const n = J.ses ? J.ses.nombre : 'Jugador', s = n.includes(' ') ? n : n.replace(/[._-]+/g, ' '); return s === s.toLowerCase() ? s.replace(/(^|\s)\S/g, c => c.toUpperCase()) : s };
const foto = () => { const f = J.dato('p/foto').d; return typeof f === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f) ? f : '' };
/** lo que se ve en el botón va primero en su nombre, para quien lo maneja con la voz */
export const rotulo = (/** @type {string} */ t) => foto() ? t[0].toUpperCase() + t.slice(1) : iniciales(nombre()) + ': ' + t;
export const cara = () => foto() ? html`<img src="${foto()}" alt="" data-ini="${iniciales(nombre())}">` : iniciales(nombre());
document.addEventListener('error', e => { const t = e.target; if (t instanceof HTMLImageElement && t.dataset.ini) t.replaceWith(t.dataset.ini) }, true); // una foto dañada muestra las iniciales
const hace = () => { const t = J.ultimaSubida(); if (!t) return 'Todavía no se subió nada'; const m = Math.round((J.hora() - t) / 6e4); return 'Última subida: ' + (m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : fechaDe(t) === J.hoy() ? 'hoy ' + horaDe(t) : fechaAr(fechaDe(t))) };
export const textoSync = () => { const e = J.estadoSync(), n = J.faltan(), f = n ? `${plural(n, 'cambio', 'cambios')} sin subir. ` : ''; return (e === 'ok' ? 'Todo guardado en la nube. ' : e === 'save' ? J.sinBajar() ? 'Trayendo tus datos… ' : 'Guardando… ' : e === 'off' ? 'Sin conexión. ' + (f || '') : e === 'auth' ? 'Volvé a ingresar para subir. ' + f : e === 'susp' ? 'El acceso de tu club está suspendido. ' + f : e === 'lleno' ? 'Este celular no está guardando los datos. ' : 'No se pudo subir, se reintenta solo. ' + f) + hace() };
/** claves de bienestar y molestias con algo cargado */
const registros = () => ['b/', 'm/'].flatMap(p => conPrefijo(J.D, p)).filter(k => Object.keys(J.D[k].v).length);
export function vistaPerfil() {
  const a = M.actual(), w = a ? M.semanaVisible(a) : 0, y = M.yo(), j = J.paquete.jugador || {}, O = J.paquete.observaciones, fila = (/** @type {string} */ i, /** @type {string} */ t, /** @type {any} */ s, /** @type {string} */ ac) => html`<button class="row" data-a="${ac}">${ic(i)}<span class="g"><b>${t}</b>${s ? html`<small>${s}</small>` : ''}</span>${ic('right', 18)}</button>`;
  return { t: 'Perfil', s: J.paquete.club ? J.paquete.club.nombre : '', v: html`<section class="card pf"><button class="av" data-a="elegirFoto" aria-label="${rotulo(foto() ? 'cambiar foto' : 'agregar foto')}">${cara()}<i>${ic('cam', 14)}</i></button><div class="g"><h2>${nombre()}</h2><p class="mut">${[j.posicion, j.categoria || j.plantel].filter(Boolean).join(' · ') || `Usuario: ${J.ses ? J.ses.nombre : ''}`}</p><p class="err" id="ferr" role="alert"></p><div class="ph"><button class="lnk" data-a="elegirFoto">${foto() ? 'Cambiar foto' : 'Agregar foto'}</button>${foto() ? html`<button class="lnk" data-a="quitarFoto">Quitar</button>` : ''}</div></div><input type="file" id="fin" accept="image/*" hidden data-c="foto" aria-label="Foto de perfil"></section>
  ${a ? html`<section class="card"><h2>${a.programa}</h2><p class="mut">${plural(largo(a), 'semana', 'semanas')}, ${plural(M.dias(a).length, 'sesión', 'sesiones')} por semana · versión ${a.version}</p><div class="hd sep"><div><b>Semana actual</b><p class="mut">${(a.contenido.semanas[w - 1] || {}).fase || (a.contenido.semanas[w - 1] || {}).nombre || ''}</p></div>${a.inicio ? html`<b>${M.semana(a) > largo(a) ? 'Terminado' : M.semana(a) < 1 ? 'Empieza el ' + fechaLarga(a.inicio).toLowerCase() : `${w} de ${largo(a)}`}</b>` : lista('Semana actual', 'semanaActual', a.contenido.semanas.map((_, i) => [i + 1, 'Semana ' + (i + 1)]), w)}</div></section>` : ''}
  ${O.length ? html`<section class="card bk"><h2>Mensajes del cuerpo técnico</h2>${O.slice(0, 5).map(o => html`<div class="row"><span class="g"><span class="txt">${o.texto}</span><small>${o.por} · ${fechaAr(o.en)}</small></span></div>`)}</section>` : ''}
  <section class="card"><h2>Recordatorios</h2><p class="mut">Aparecen en Inicio al abrir la app.</p>${llave('Bienestar del día', '', y.r_bien !== false, 'recordatorio', 'r_bien')}${llave('Sesión del día y lo que quedó sin cargar', 'La de hoy, la que dejaste sin finalizar y el esfuerzo de cancha', y.r_ses !== false, 'recordatorio', 'r_ses')}</section>
  <section class="card rows">${fila('tip', 'Consejos', 'Técnica, RIR, descanso y comida', 'consejos')}${fila('bike', 'Guía y test aeróbico', 'Sesión de 10 min y registro del test', 'aerobico')}${instalada() ? '' : fila('celu', 'Instalar la app en el celular', 'Para Android y iPhone', 'instalar')}${fila('shield', 'Mis datos de bienestar', M.acepto() ? 'Los estás registrando' : 'No los estás registrando', 'privacidad')}${fila(J.estadoSync() === 'ok' ? 'cok' : 'cup', 'Sincronización', textoSync(), 'sincronizar')}</section>
  <section class="card rows"><button class="row out" data-a="pedirSalir">${ic('out')}<span class="g"><b>Cerrar sesión</b></span></button></section><p class="foot">Azzurro Performance${J.paquete.club ? ' · ' + J.paquete.club.nombre : ''}</p>` };
}
/** recorta al centro y achica a 256 px antes de guardar: la foto original no sale del celular @param {any} el */
function usarFoto(el) {
  const f = el.files[0], quien = J.ses && J.ses.id, im = new Image(); el.value = ''; if (!f) return; const u = URL.createObjectURL(f), mal = () => { URL.revokeObjectURL(u); const e = $('#ferr'); if (e) e.textContent = 'No se pudo usar esa imagen. Probá con otra foto.' };
  im.onerror = mal; im.onload = () => {
    const n = 256, c = document.createElement('canvas'), x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')), k = Math.min(im.naturalWidth, im.naturalHeight); if (!k || !J.ses || J.ses.id !== quien) return mal();
    c.width = c.height = n; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, n, n); const d = c.toDataURL('image/jpeg', .8); if (!d.startsWith('data:image/jpeg')) return mal(); URL.revokeObjectURL(u); J.guardar('p/foto', { d }); dibujar();
  }; im.src = u;
}
const hojaSalir = () => { const n = J.faltan(), a = M.activa(); return html`<div class="stack"><p class="mut">Para volver a entrar vas a necesitar tu PIN.</p>${a ? nota('w', 'alert', 'Tenés un entrenamiento sin finalizar. Las series quedan guardadas, pero la sesión todavía no cuenta.') : ''}${n ? nota('w', 'cup', html`Hay ${plural(n, 'cambio', 'cambios')} sin subir. ${si(true, '')}Si salís sin señal quedan guardados en este celular y se suben cuando vuelvas a ingresar acá.`) : ''}<button class="btn bad" data-a="salir">${n ? 'Subir y cerrar sesión' : 'Cerrar sesión'}</button><button class="btn alt" data-a="cerrarHoja">Cancelar</button></div>` };
acciones({
  elegirFoto: () => $('#fin').click(), foto: (_, el) => usarFoto(el), quitarFoto: () => { const d = foto(); J.guardar('p/foto', { d: null }); dibujar(); aviso('Foto quitada', { deshacer: () => { J.guardar('p/foto', { d }); dibujar() } }) },
  semanaActual: (_, el) => { M.ponerSemana(+el.value); dibujar() }, recordatorio: k => { J.guardar('p/yo', { [k]: M.yo()[k] === false ? null : false }); dibujar() },
  privacidad: () => abrirHoja('Mis datos de bienestar', html`<div class="stack">${CONSENTIMIENTO}${M.acepto() ? html`<button class="btn alt" data-a="noAcepto">Dejar de registrarlos</button>` : html`<button class="btn" data-a="aceptoHoja">Acepto registrar mi bienestar</button>`}${registros().length ? html`<button class="btn alt bad" data-a="borrarSalud">Borrar todo lo que cargué</button><p class="mut">Tenés ${plural(registros().length, 'registro guardado', 'registros guardados')}. Dejar de registrar no los borra.</p>` : ''}</div>`),
  borrarSalud: async () => { const L = registros(); if (!await confirmar('Borrar tus datos de bienestar', `Se borran ${plural(L.length, 'registro', 'registros')} de sueño, dolor, fatiga y molestias, en este celular y en la nube. El preparador físico deja de verlos y no se pueden recuperar. Tus entrenamientos no cambian.`, 'Borrar todo')) return; L.forEach(k => J.guardar(k, Object.fromEntries(Object.keys(J.D[k].v).map(c => [c, null])))); dibujar(); aviso(navigator.onLine ? 'Tus datos de bienestar se borraron' : 'Se borraron de este celular. En la nube se borran cuando vuelva la señal') },
  noAcepto: () => { J.guardar('p/yo', { acepta: null }); cerrarHoja(); dibujar(); aviso('Ya no se registra tu bienestar') }, aceptoHoja: () => { J.guardar('p/yo', { acepta: J.hoy() }); cerrarHoja(); dibujar() },
  pedirSalir: () => abrirHoja('¿Cerrar sesión?', hojaSalir()),
  salir: async (_, el) => { if (J.faltan() && navigator.onLine && !el.dataset.igual) { el.disabled = true; el.textContent = 'Subiendo…'; if (await J.reintentar() !== 'ok') { el.disabled = false; el.dataset.igual = '1'; el.textContent = 'Salir igual y subir después'; return } } cerrarHoja(); cortarDescanso(); J.salir(); reiniciarUi(); dibujar(); scrollTo(0, 0) }
});
