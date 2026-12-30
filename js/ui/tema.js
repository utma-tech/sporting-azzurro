// Identidad del club: colores, escudo y nombre. Los tonos salen de dos colores y siempre quedan legibles con texto blanco.
import { html } from './base.js';
/** @param {string} h */ const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (/** @type {number[]} */ c) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
/** mezcla a con b; p es cuánto de b @param {string} a @param {string} b @param {number} p */
export const mezclar = (a, b, p) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * p)) };
const lum = (/** @type {string} */ h) => { const [r, g, b] = rgb(h).map(v => { const s = v / 255; return s <= .03928 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b };
/** contraste entre dos colores, de 1 a 21 @param {string} a @param {string} b */
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
export const esColor = (/** @type {any} */ c) => /^#[0-9a-f]{6}$/i.test(c || '');
/** oscurece hasta que el texto blanco se lea @param {string} c @param {number} min @returns {{color:string,cambio:boolean}} */
export function legible(c, min = 4.6) { let n = c, i = 0; while (contraste(n, '#FFFFFF') < min && i++ < 40) n = mezclar(n, '#000000', .06); return { color: n, cambio: n !== c } }
export const BASE = { primario: '#0A2342', acento: '#0B78B8' };
/** variables de CSS a partir de los dos colores del club @param {{primario?:string,acento?:string}|null|undefined} c */
export function variables(c) {
  const p = legible(c && esColor(c.primario) ? /** @type {string} */ (c.primario) : BASE.primario, 7).color, a = legible(c && esColor(c.acento) ? /** @type {string} */ (c.acento) : BASE.acento).color;
  if (p.toUpperCase() === BASE.primario && a.toUpperCase() === BASE.acento) return null; // los de sistema.css
  return { '--navy': p, '--navy-2': legible(mezclar(p, '#FFFFFF', .14), 5).color, '--navy-3': mezclar(p, '#FFFFFF', .2), '--navy-t': mezclar(p, '#FFFFFF', .8), '--navy-b': mezclar(p, '#FFFFFF', .4),
    '--az-d': a, '--az-h': mezclar(a, '#000000', .12), '--az': mezclar(a, '#FFFFFF', .2), '--az-l': mezclar(a, '#FFFFFF', .55), '--az-s': mezclar(a, '#FFFFFF', .9), '--az-t': legible(mezclar(a, '#000000', .15), 6).color, '--az-r': mezclar(a, '#FFFFFF', .8), '--az-b': mezclar(a, '#FFFFFF', .5) };
}
let puestas = /** @type {string[]} */ ([]);
/** @param {{colores?:any,nombre?:string,escudo?:string|null}|null|undefined} club */
export function aplicarTema(club) {
  const r = document.documentElement.style, v = variables(club && club.colores); puestas.forEach(k => r.removeProperty(k)); puestas = v ? Object.keys(v) : [];
  if (v) for (const k in v) r.setProperty(k, v[/** @type {'--navy'} */ (k)]);
  barra = v ? v['--navy'] : BASE.primario; colorBarra();
}
let barra = BASE.primario;
/** color de la barra de estado del celular: el del club, y en el ingreso el del fondo, que es claro */
export function colorBarra() { const m = document.querySelector('meta[name=theme-color]'); if (m && !m.hasAttribute('data-fijo')) m.setAttribute('content', document.body.classList.contains('auth') ? getComputedStyle(document.documentElement).getPropertyValue('--field').trim() : barra) }
export const iniciales = (/** @type {string} */ n) => n.trim().split(/\s+/).map(x => [...x][0] || '').slice(0, 2).join('').toUpperCase();
/** escudo del club o, si no tiene, un monograma @param {{nombre:string,escudo?:string|null,colores?:any}|null|undefined} club @param {number} px @param {string} [c] */
export const escudo = (club, px, c = '') => club && club.escudo ? html`<img class="${c}" src="${club.escudo}" width="${px}" height="${px}" alt="Escudo de ${club.nombre}">` : html`<span class="monograma ${c}" role="img" aria-label="${club ? club.nombre : 'Club'}" data-st="width:${px}px;height:${px}px;font-size:${Math.round(px * .4)}px${club && club.colores && esColor(club.colores.primario) ? ';--mono:' + legible(club.colores.primario, 7).color : ''}">${iniciales(club ? club.nombre : '·')}</span>`;
