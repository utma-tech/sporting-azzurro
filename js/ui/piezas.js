// Piezas que se repiten en la app y en el panel.
import { html, si } from './base.js';
import { ic } from './iconos.js';
import { BIENESTAR } from '../nucleo/alertas.js';
/** Opciones excluyentes @param {[string|number,any][]} ops @param {string|number} on @param {string} accion @param {string} lab */
export const seg = (ops, on, accion, lab) => html`<div class="seg" role="group" aria-label="${lab}">${ops.map(([k, t]) => html`<button type="button" aria-pressed="${String(k === on)}" data-a="${accion}" data-v="${k}">${t}</button>`)}</div>`;
/** @param {[string|number,any][]} ops @param {any} on */
export const opciones = (ops, on) => ops.map(([k, t]) => html`<option value="${k}" ${si(String(k) === String(on ?? ''), 'selected')}>${t}</option>`);
/** @param {string} lab @param {string} accion @param {[string|number,any][]} ops @param {any} on @param {string} [c] */
export const lista = (lab, accion, ops, on, c = '') => html`<select class="sel ${c}" aria-label="${lab}" data-c="${accion}">${opciones(ops, on)}</select>`;
/** campo de formulario @param {string} lab @param {string} id @param {any} v @param {{tipo?:string,modo?:string,max?:number,ph?:string,ayuda?:string,ops?:[string|number,any][],area?:boolean,auto?:string,min?:string,req?:boolean,accion?:string}} [o] */
export const campo = (lab, id, v, o = {}) => html`<label class="campo" for="${id}"><span>${lab}</span>${o.ops ? html`<select class="sel" id="${id}" name="${id}" ${o.accion ? html`data-c="${o.accion}"` : ''}>${opciones(o.ops, v)}</select>`
  : o.area ? html`<textarea class="in1" id="${id}" name="${id}" maxlength="${o.max || 1000}" placeholder="${o.ph || ''}">${v ?? ''}</textarea>`
  : html`<input class="in1 izq" id="${id}" name="${id}" type="${o.tipo || 'text'}" value="${v ?? ''}" ${o.modo ? html`inputmode="${o.modo}"` : ''} ${o.max ? html`maxlength="${o.max}"` : ''} ${o.min ? html`min="${o.min}"` : ''} placeholder="${o.ph || ''}" autocomplete="${o.auto || 'off'}" ${si(o.req, 'required')}>`}${o.ayuda ? html`<small>${o.ayuda}</small>` : ''}</label>`;
/** @param {any} t @param {any} sub @param {boolean} on @param {string} accion @param {string} v */
export const llave = (t, sub, on, accion, v) => html`<button type="button" class="sw" role="switch" aria-checked="${String(on)}" data-a="${accion}" data-v="${v}"><span><b>${t}</b>${sub ? html`<br><small class="mut">${sub}</small>` : ''}</span><i></i></button>`;
/** @param {string} icono @param {string} t @param {any} [sub] @param {any} [boton] */
export const vacio = (icono, t, sub, boton) => html`<section class="card empty">${ic(icono, 30)}<b>${t}</b>${sub ? html`<span>${sub}</span>` : ''}${boton || ''}</section>`;
export const cargando = (/** @type {number} */ n = 3) => html`<div class="stack" role="status" aria-label="Cargando">${Array.from({ length: n }, () => html`<div class="esq"></div>`)}</div>`;
/** @param {string} t @param {any} [boton] */
export const falla = (t, boton) => html`<section class="card empty" role="alert">${ic('alert', 30)}<b>${t}</b>${boton || ''}</section>`;
/** @param {string} tono r | w | a | ok @param {string} icono @param {any} t */
export const nota = (tono, icono, t) => html`<div class="msg ${tono === 'w' ? '' : tono}">${ic(icono)}<span>${t}</span></div>`;
/** @param {string} t @param {any} v @param {any} [sub] */
export const dato = (t, v, sub) => html`<div><span>${t}</span><b class="num">${v}</b> ${sub ? html`<small>${sub}</small>` : ''}</div>`;
export const barra = (/** @type {number} */ n, /** @type {number} */ de) => html`<div class="bar"><i data-st="width:${de ? Math.min(100, n / de * 100) : 0}%"></i></div>`;

/* ---------- BIENESTAR ---------- */
export const tono = (/** @type {any} */ q, /** @type {number} */ v) => 'c' + (q.inv ? 6 - v : v); // el sueño va al revés: 5 es lo mejor
export const respuesta = (/** @type {any} */ q, /** @type {number|null} */ v) => v == null ? html`<i class="pl no">–</i>` : html`<i class="pl ${tono(q, v)}" title="${q.w[v - 1]}">${v}</i>`;
export const respuestas = (/** @type {any} */ b) => html`<div class="pills">${BIENESTAR.filter(q => b[q.f] != null).map(q => html`<span>${respuesta(q, b[q.f])}${q.s}: ${q.w[b[q.f] - 1].toLowerCase()}</span>`)}</div>`;
/** escala de 1 a 5 @param {string} t @param {string[]} w @param {number|null|undefined} v @param {string} accion @param {string} k @param {boolean} [inv] */
export const escala = (t, w, v, accion, k, inv) => html`<div class="sc" role="group" aria-label="${t}"><div class="q">${t}<span>${v ? w[v - 1] : ''}</span></div><div class="bs">${[1, 2, 3, 4, 5].map(i => html`<button type="button" class="${tono({ inv }, i)}" aria-pressed="${String(v === i)}" aria-label="${i}, ${w[i - 1]}" data-a="${accion}" data-v="${k}:${i}">${i}</button>`)}</div><div class="ends"><span>${w[0]}</span><span>${w[4]}</span></div></div>`;
export const RPE = ['Reposo', 'Muy fácil', 'Muy fácil', 'Moderado', 'Moderado', 'Exigente', 'Exigente', 'Muy exigente', 'Muy exigente', 'Extremadamente exigente', 'Máximo'];
/** @param {string} t @param {number|null|undefined} v @param {string} accion */
export const escalaRpe = (t, v, accion) => html`<div class="sc" role="group" aria-label="Esfuerzo percibido"><div class="q">${t}</div><div class="bs r11">${RPE.map((n, i) => html`<button type="button" class="c${Math.ceil(i / 2)}" aria-pressed="${String(v === i)}" aria-label="${i}, ${n}" data-a="${accion}" data-v="${i}">${i}</button>`)}</div><div class="ends"><span>${v != null ? html`<b>${v} · ${RPE[v]}</b>` : '0 reposo, 10 máximo'}</span></div></div>`;
export const TIPOS = { gimnasio: 'Gimnasio', cancha: 'Cancha', partido: 'Partido', evaluacion: 'Evaluación', descanso: 'Descanso' };
export const ICONO = { gimnasio: 'gym', cancha: 'campo', partido: 'partido', evaluacion: 'test', descanso: 'luna' };
