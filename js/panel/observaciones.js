// Observaciones del cuerpo técnico: privadas, para el resto del cuerpo técnico o para el jugador.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { html, $, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, confirmar } from '../ui/hoja.js';
import { campo, cargando } from '../ui/piezas.js';
import { fechaDe, fechaAr } from '../nucleo/util.js';
import { usar } from './nav.js';
import { guardar, error, falta } from './guardar.js';
/** id de jugador, o vacío para las últimas del club @param {string} id */
export const traerObs = id => usar('obs/' + (id || 'club'), () => C.leer('observaciones', { select: 'id,player_id,autor,por,texto,para_jugador,para_staff,creado', club_id: 'eq.' + D.club.id, ...(id ? { player_id: 'eq.' + id } : {}), order: 'id.desc', limit: id ? 100 : 6 }));
const quien = (/** @type {any} */ o) => o.para_jugador ? 'La ve el jugador' + (o.para_staff ? ' y el cuerpo técnico' : '') : o.para_staff ? 'La ve el cuerpo técnico' : D.rol('pf') && !(C.yo && o.autor === C.yo.id) ? 'Privada del director técnico' : D.rol('dt') && !D.rol('pf') ? 'La ven vos y el preparador físico' : 'Privada';
const fila = (/** @type {any} */ o, /** @type {boolean} */ conNombre) => html`<div class="obs" data-k="o${o.id}">${conNombre ? html`<b>${o.player_id ? (D.jugador(o.player_id) || { name: 'Jugador' }).name : 'Plantel'}</b>` : ''}<p>${o.texto}</p><div class="fila"><span>${o.por} · ${fechaAr(fechaDe(new Date(o.creado)))} · ${quien(o)}</span>${C.yo && o.autor === C.yo.id ? html`<button class="lnk bad" data-a="borrarObs" data-v="${o.id}">Borrar</button>` : ''}</div></div>`;
/** @param {string} id */
export function observaciones(id) {
  const e = traerObs(id); return html`<section class="card bk"><div class="bh"><h2>Observaciones</h2>${D.rol('pf', 'dt') ? html`<button class="lnk" data-a="nuevaObs" data-v="${id}">${ic('plus', 18)}Agregar</button>` : ''}</div>${e.est === 'va' ? html`<div class="pad">${cargando(1)}</div>` : e.est === 'mal' ? html`<p class="pad mut">${e.error} <button class="lnk" data-a="reintentarPedido" data-v="obs/">Reintentar</button></p>` : e.v.length ? e.v.map((/** @type {any} */ o) => fila(o, false)) : html`<p class="pad mut">Todavía no hay observaciones.</p>`}</section>`;
}
export function observacionesRecientes() {
  const e = traerObs(''); if (e.est !== 'ok') return ''; return html`<section class="card bk"><div class="bh"><h2>Observaciones recientes</h2><button class="lnk" data-a="nuevaObs" data-v="">${ic('plus', 18)}Del plantel</button></div>${e.v.length ? e.v.map((/** @type {any} */ o) => fila(o, true)) : html`<p class="pad mut">Todavía no hay observaciones. Se agregan acá o desde la ficha de cada jugador.</p>`}</section>`;
}
acciones({
  nuevaObs: id => { const j = id ? D.jugador(id) : null, dt = !D.rol('pf'); abrirHoja(j ? 'Observación sobre ' + j.name : 'Observación sobre el plantel', html`<form data-s="guardarObs" data-v="${id}" novalidate>${campo('Observación', 'obt', '', { area: true, max: 1000 })}<label class="marca"><input type="checkbox" id="obs"><span>Compartir con el cuerpo técnico<small>${dt ? 'El preparador físico siempre la ve.' : 'La ven el director técnico y los demás preparadores.'}</small></span></label>${j ? html`<label class="marca"><input type="checkbox" id="obj"><span>Mostrársela al jugador<small>Le aparece en su perfil.</small></span></label>` : ''}${error()}<button class="btn">Guardar</button></form>`) },
  guardarObs: id => { const t = $('#obt').value.trim(); if (!t) return falta('obt', 'Escribí la observación.'); return guardar(() => C.agregar('observaciones', { club_id: D.club.id, player_id: id || null, texto: t, para_staff: $('#obs').checked, para_jugador: !!($('#obj') && $('#obj').checked) }), { ok: 'Observación guardada', recargar: false, olvida: 'obs/' }) },
  borrarObs: async id => { if (await confirmar('Borrar observación', 'Se borra para todos y no se puede recuperar.', 'Borrar')) await guardar(() => C.quitar('observaciones', { id: 'eq.' + id }), { ok: 'Observación borrada', recargar: false, olvida: 'obs/' }) }
});
