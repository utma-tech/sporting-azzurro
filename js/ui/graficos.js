// Gráficos en SVG. Cada punto o barra es un botón grande con su valor; al lado siempre va una tabla con los mismos datos.
import { html, acciones, crudo } from './base.js';
import { ic } from './iconos.js';
import { nf, kgf } from '../nucleo/util.js';
import { tope, ejes } from '../nucleo/escalas.js';
const corto = (/** @type {number} */ v) => v >= 10000 ? kgf(v / 1000) + ' mil' : v < 10 ? kgf(v) : nf(v);
const T = (/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ t, a = 'middle', c = 'var(--mut)', w = 500) => html`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-weight="${w}">${t}</text>`;
/** @typedef {{k:string,full:string,v:number|null,partes?:{s:string,v:number}[],nota?:string,abajo?:string,fuerte?:boolean}} Punto */
const detalle = (/** @type {string|undefined} */ n) => n ? '. ' + n[0].toUpperCase() + n.slice(1) : '';
/** valor marcado de cada gráfico, para que no se pierda al redibujar */
const marca = /** @type {Object<string,number>} */ ({});
const boton = (/** @type {string} */ id, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ w, /** @type {string} */ lab, /** @type {boolean} */ on) => html`<button type="button" class="t" data-st="left:${x}px;width:${w}px;top:0;bottom:0" aria-pressed="${String(on)}" aria-label="${lab}" data-a="verPunto" data-v="${id}:${i}"></button>`;
/** 24 px por punto como mínimo, para poder tocarlo */
const MIN = 24, marco = (/** @type {number} */ W, /** @type {number} */ total, /** @type {any} */ v, /** @type {string} */ lab, /** @type {any} */ eje, /** @type {number} */ H) => total > W ? html`<div class="gfm" data-st="max-width:${W}px"><div class="gfw" tabindex="0" role="group" aria-label="${lab}, se desliza">${v}</div><svg class="eje" width="60" height="${H}" aria-hidden="true">${eje}</svg></div>` : v;
/** Barras, apiladas si traen partes. W: ancho disponible en px @param {string} id @param {Punto[]} L @param {{W:number,unidad?:string,lab:string,H?:number,nombres?:Object<string,string>}} o */
export function barras(id, L, o) {
  const W = Math.max(o.W, 40 + MIN * L.length), H = o.H || 176, l = 40, t = 26, b = L.some(p => p.abajo) ? 42 : 24, ph = H - t - b, st = (W - l) / L.length, bw = Math.max(6, Math.min(34, st * .58)), max = tope(Math.max(...L.map(p => p.v || 0))), y = (/** @type {number} */ v) => t + ph * (1 - v / max);
  const G = L.some(p => p.v) ? [0, .5, 1] : [0]; // sin datos no hay escala que mostrar
  let sel = marca[id]; if (sel === undefined || sel >= L.length) { sel = -1; L.forEach((p, i) => { if (p.v) sel = i }) }
  const val = (/** @type {number|null} */ v) => v === null ? 'sin datos' : corto(v) + (o.unidad ? ' ' + o.unidad : '');
  const lab = (/** @type {Punto} */ p) => `${p.full}: ${val(p.v)}${p.partes && p.partes.filter(q => q.v).length > 1 ? ' (' + p.partes.filter(q => q.v).map(q => `${(o.nombres || {})[q.s] || q.s} ${corto(q.v)}`).join(', ') + ')' : ''}${detalle(p.nota)}`;
  const g = L.map((p, i) => {
    const cx = l + st * (i + .5), x = cx - bw / 2, P = (p.partes || [{ s: 'uno', v: p.v || 0 }]).filter(q => q.v > 0); let base = H - b;
    const cols = P.map((q, j) => { const h = Math.max(2, ph * q.v / max) - (j ? 2 : 0), top = base - h, r = j === P.length - 1 ? Math.min(4, h) : 0; base = top - 2; return html`<path class="s-${q.s}" d="M${x} ${top + h}V${top + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${top + h}z"/>` });
    return html`${cols}${i === sel && p.v ? T(cx, y(p.v) - 7, corto(p.v), 'middle', 'var(--ink)', 700) : ''}${T(cx, H - b + 17, p.k, 'middle', p.fuerte ? 'var(--navy)' : 'var(--mut)', p.fuerte ? 700 : 500)}${p.abajo ? T(cx, H - 6, p.abajo, 'middle', 'var(--ink)', 600) : ''}`;
  });
  return html`${marco(o.W, W, html`<div class="gf" data-st="width:${W}px" role="group" aria-label="${o.lab}"><svg width="${W}" height="${H}" aria-hidden="true">${G.map(f => html`<line x1="${l}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="var(${f ? '--pista' : '--borde'})"/>${T(l - 6, y(max * f) + 4, corto(max * f), 'end')}`)}${g}</svg>${L.map((p, i) => boton(id, i, l + st * i, st, lab(p), i === sel))}</div>`, o.lab, G.map(f => T(l - 6, y(max * f) + 4, corto(max * f), 'end')), H)}
  <p class="mut" role="status">${sel >= 0 && L[sel] ? lab(L[sel]) : 'Sin datos en este período'}</p>`;
}
/** Línea de un solo valor en el tiempo @param {string} id @param {Punto[]} L @param {{W:number,unidad?:string,lab:string,H?:number,record?:boolean,entero?:boolean,min?:number,max?:number}} o */
export function linea(id, L, o) {
  const W = Math.max(o.W, 54 + MIN * (L.length - 1)), H = o.H || 150, l = 40, r = 14, t = 26, b = 24, V = L.map(p => p.v).filter(v => v !== null), hi = Math.max(.../** @type {number[]} */ (V)), lo = Math.min(.../** @type {number[]} */ (V)), E = o.min != null && o.max != null ? [o.min, (o.min + o.max) / 2, o.max] : ejes(lo, hi), a = E[0], z = E[E.length - 1];
  const st = L.length > 1 ? (W - l - r) / (L.length - 1) : 0, x = (/** @type {number} */ i) => L.length > 1 ? l + st * i : l + (W - l - r) / 2, y = (/** @type {number} */ v) => t + (H - t - b) * (1 - (v - a) / ((z - a) || 1)), u = o.unidad ? ' ' + o.unidad : '';
  let sel = marca[id]; if (sel === undefined || sel >= L.length) sel = L.length - 1; const paso = Math.ceil(L.length / Math.max(2, Math.floor((W - l) / 46)));
  let d = '', sube = true; L.forEach((p, i) => { if (p.v === null) { sube = true; return } d += `${sube ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`; sube = false });
  const lab = (/** @type {Punto} */ p) => `${p.full}: ${p.v === null ? 'sin datos' : kgf(p.v) + u}${detalle(p.nota)}`, w = Math.max(24, Math.min(st || 60, 60));
  return html`${marco(o.W, W, html`<div class="gf" data-st="width:${W}px" role="group" aria-label="${o.lab}"><svg width="${W}" height="${H}" aria-hidden="true">${E.map(v => html`<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(${v === a ? '--borde' : '--pista'})"/>${T(l - 6, y(v) + 4, o.entero ? nf(v) : corto(v), 'end')}`)}<path d="${d}" fill="none" stroke="var(--az-d)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
  ${L.map((p, i) => html`${p.v === null ? '' : html`<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === sel ? 6 : 4.5}" fill="var(--az-d)" stroke="var(--card)" stroke-width="2"/>`}${i === L.length - 1 || i % paso === 0 && (L.length - 1 - i) * st >= 56 ? T(x(i), H - 6, p.k, i === 0 && L.length > 1 ? 'start' : i === L.length - 1 && L.length > 1 ? 'end' : 'middle') : ''}${i === sel && p.v !== null ? T(Math.min(W - 24, Math.max(l + 14, x(i))), y(p.v) - 11, kgf(p.v) + u, 'middle', 'var(--ink)', 700) : ''}`)}</svg>${L.map((p, i) => boton(id, i, x(i) - w / 2, w, lab(p), i === sel))}</div>`, o.lab, E.map(v => T(l - 6, y(v) + 4, o.entero ? nf(v) : corto(v), 'end')), H)}
  <p class="mut" role="status">${L[sel] ? lab(L[sel]) : ''}</p>`;
}
let alMarcar = () => {}; export const siMarca = (/** @type {()=>void} */ f) => { alMarcar = f };
acciones({ verPunto: v => { const i = v.lastIndexOf(':'); marca[v.slice(0, i)] = +v.slice(i + 1); alMarcar() } });
/** @param {[string,string][]} L [serie, nombre] */
export const leyenda = L => html`<div class="ley">${L.map(([s, n]) => html`<span><i class="s-${s}"></i>${n}</span>`)}</div>`;
/** Los datos del gráfico en una tabla @param {string[]} cab @param {any[][]} filas */
export const tabla = (cab, filas) => html`<details><summary>Ver los datos ${ic('down', 16)}</summary><div class="tw"><table><tr>${cab.map(c => html`<th scope="col">${c}</th>`)}</tr>${filas.map(f => html`<tr>${f.map((c, i) => i ? html`<td>${c}</td>` : html`<th scope="row">${c}</th>`)}</tr>`)}</table></div></details>`;
/** anillo de avance @param {number} n @param {number} de */
export function anillo(n, de) { const C = 2 * Math.PI * 27; return html`<div class="ring"><svg width="60" height="60" aria-hidden="true"><circle cx="30" cy="30" r="27"/>${n && de ? crudo(`<circle class="p${n >= de ? ' ok' : ''}" cx="30" cy="30" r="27" stroke-dasharray="${C * Math.min(1, n / de)} ${C}"/>`) : ''}</svg><b>${n}/${de}</b></div>` }
/** Ancho útil para un gráfico dentro de una tarjeta del contenedor, sin contar los márgenes. parte: cuánto del ancho que ocupa la tarjeta cuando hay dos columnas @param {string} sel @param {number} [parte] */
export const ancho = (sel, parte = 1) => { const e = document.querySelector(sel); let w = innerWidth - 24; if (e) { const s = getComputedStyle(e); w = e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) } if (parte < 1 && innerWidth >= 760) w = (w - 16) * parte; return Math.max(230, Math.floor(w - 2 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pc')) || 14))) };
