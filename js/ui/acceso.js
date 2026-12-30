// Ingreso que comparten la app del jugador y el panel: mismo marco, mismo ícono y mismos campos. Acá está solo lo que se ve; cómo se entra lo resuelve cada uno.
import { html, $, acciones, pintar } from './base.js';
import { ic } from './iconos.js';
/** el ícono de la app (el león). Identifica a Azzurro Performance; el escudo de cada club está en tema.js @param {number} px */
export const icono = px => html`<img class="appic" src="icons/app-icon-512.png" width="${px}" height="${px}" alt="">`;
/** tarjeta de ingreso @param {string} sub para quién es @param {any} v */
export const marco = (sub, v) => html`<div class="login"><div class="ing">${icono(92)}<h1>AZZURRO PERFORMANCE</h1><p>${sub}</p>${v}</div></div>`;
/** campo que se escribe tapado, con el botón para verlo @param {string} lab @param {string} id @param {string} auto @param {{que?:string,pin?:boolean}} [o] que: cómo se lo nombra en el botón */
export const clave = (lab, id, auto, o = {}) => html`<label class="campo" for="${id}"><span>${lab}</span><span class="pin"><input id="${id}" class="in1 izq" type="password" autocomplete="${auto}" ${o.pin ? html`inputmode="numeric" maxlength="6" enterkeyhint="go"` : html`maxlength="72"`}><button type="button" class="icb" data-a="verClave" data-v="${id}" data-que="${o.que || 'contraseña'}" aria-label="Mostrar ${o.que || 'contraseña'}">${ic('eye')}</button></span></label>`;
export const err = (/** @type {string} */ t) => html`<p class="err" id="lerr" role="alert">${t}</p>`;
acciones({ verClave: (id, el) => { const i = $('#' + id), v = i.type === 'password'; i.type = v ? 'text' : 'password'; pintar(el, ic(v ? 'eyeoff' : 'eye')); el.setAttribute('aria-label', (v ? 'Ocultar ' : 'Mostrar ') + el.dataset.que); i.focus() } });
