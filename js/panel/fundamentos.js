// Comparación entre versiones de programas, y lo que respalda a un programa: niveles, combinación con cancha y fuentes.
import * as D from '../datos/panel.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { cargando, falla, vacio } from '../ui/piezas.js';
import { comparar, citaCorta } from '../nucleo/comparar.js';
import { fechaAr, plural } from '../nucleo/util.js';
import { diasDe, items, sesion } from '../nucleo/programa.js';
import { ui, dibujar } from './nav.js';
import { bib } from './biblioteca.js';
import { contenidoDe, completo } from './programas.js';
const EST = { agregado: ['Nuevo', 'ok'], quitado: ['Quitado', 'r'], modificado: ['Cambia', 'a'], igual: ['Igual', ''] };
const RES = /** @type {Object<string,string>} */ ({ solida: 'Respaldo sólido', limitada: 'Respaldo limitado', mixta: 'Estudios que se contradicen' });
/** la dirección se arma acá: del contenido solo sale el identificador @param {any} f */
export const enlace = f => f.doi ? 'https://doi.org/' + encodeURI(f.doi) : /^\d+$/.test(f.pmid || '') ? `https://pubmed.ncbi.nlm.nih.gov/${f.pmid}/` : '';
const cita = (/** @type {any} */ F, /** @type {string[]} */ L = []) => L.filter(k => F[k]).map((k, i) => html`${i ? ', ' : ''}<a href="${enlace(F[k])}" target="_blank" rel="noopener" title="${F[k].titulo}">${citaCorta(F, k)}</a>`);
const nombre = (/** @type {any} */ v) => D.nombrePrograma(v.programa_id) + (D.P.versiones.filter(x => x.programa_id === v.programa_id).length > 1 ? `, versión ${v.numero}` : '') + (v.estado === 'borrador' ? ' (borrador)' : '');
/** todas las versiones que se pueden comparar, las del programa abierto primero @param {number} id */
const versiones = id => D.P.versiones.filter(v => D.P.programas.some(p => p.id === v.programa_id && !p.archivado)).sort((a, b) => (a.programa_id === id ? 0 : 1) - (b.programa_id === id ? 0 : 1) || a.programa_id - b.programa_id || b.numero - a.numero);
/** @param {any} p programa @param {any} ver la versión que se está viendo */
export function vistaComparar(p, ver) {
  const V = versiones(p.id); if (V.length < 2) return vacio('list', 'No hay con qué comparar', 'Hace falta otra versión u otro programa.');
  const nueva = V.find(v => v.id === ui.cmpB) || ver, cb = completo(nueva), base = cb.v && cb.v.doc && V.find(v => D.nombrePrograma(v.programa_id) === cb.v.doc.base && v.estado === 'publicada'), antes = V.find(v => v.id === ui.cmpA && v.id !== nueva.id) || base || V.find(v => v.programa_id === nueva.programa_id && v.numero < nueva.numero) || V.find(v => v.id !== nueva.id), ca = contenidoDe(antes);
  const sel = (/** @type {string} */ t, /** @type {string} */ k, /** @type {any} */ x) => html`<label class="campo"><span>${t}</span><select class="sel" data-c="compara" data-v="${k}" data-ahora="${x.id}">${V.map(v => html`<option value="${v.id}" ${v.id === x.id ? html`selected` : ''}>${nombre(v)}</option>`)}</select></label>`;
  let cuerpo; if (ca.est === 'va' || cb.est === 'va') cuerpo = cargando(4); else if (!ca.v || !cb.v) cuerpo = falla('No se pudieron traer las dos versiones', '');
  else {
    const L = comparar(ca.v, cb.v), n = (/** @type {string} */ e) => L.filter(x => x.estado === e).length, doc = cb.v.doc || {}, M = doc.motivos && base && antes.id === base.id ? doc.motivos : {}, F = doc.fuentes || {}, igual = L.filter(x => x.estado === 'igual');
    cuerpo = html`<p>${[n('agregado') ? plural(n('agregado'), 'ejercicio nuevo', 'ejercicios nuevos') : '', n('quitado') ? plural(n('quitado'), 'quitado', 'quitados') : '', n('modificado') ? plural(n('modificado'), 'con cambios', 'con cambios') : '', igual.length ? plural(igual.length, 'igual', 'iguales') : ''].filter(Boolean).join(', ')}.</p>
    <section class="card bk"><h2>Ejercicio por ejercicio</h2>${L.filter(x => x.estado !== 'igual').map(x => html`<div class="row alto cmp" data-k="cmp-${x.ref}"><div><b>${x.nombre}</b> <span class="tag ${EST[x.estado][1]}">${EST[x.estado][0]}</span>${M[x.ref] ? html`<p class="txt">${M[x.ref].por}${M[x.ref].f ? html` <small>Fuentes: ${cita(F, M[x.ref].f)}.</small>` : html` <small>Criterio práctico.</small>`}</p>` : ''}</div>
      ${x.estado === 'modificado' ? html`<div class="tw"><table class="lt chica"><tr><th scope="col"></th><th scope="col">Antes</th><th scope="col">Ahora</th></tr>${x.cambios.map(c => html`<tr><th scope="row">${c.que}</th><td>${c.antes || '–'}</td><td>${c.ahora || '–'}</td></tr>`)}</table></div>` : html`<small>${x.cambios.map(c => `${c.que}: ${c.ahora || c.antes}`).join(' · ')}</small>`}</div>`)}
      ${igual.length ? html`<p class="pie mut">Sin cambios: ${igual.map(x => x.nombre).join(', ')}.</p>` : ''}</section>`;
  }
  return html`<div class="dos cmpv">${sel('Antes', 'cmpA', antes)}${sel('Ahora', 'cmpB', nueva)}</div>${cuerpo}`;
}
/** @param {any} c contenido con niveles o documento */
export function vistaFundamentos(c) {
  const N = Object.entries(c.niveles || {}), d = c.doc || {}, F = d.fuentes || {}, T = new Map(c.semanas.flatMap((/** @type {any} */ _, /** @type {number} */ w) => diasDe(c).flatMap(d => items(sesion(c, w + 1, d.n)).map(x => [x.id, x])))), B = bib();
  return html`${N.length ? html`<section class="card bk"><h2>Según el nivel del jugador</h2><p class="pad mut">Se aplica solo, según el nivel cargado en la ficha. Lo que adaptes para un jugador le gana a esto.</p>${N.map(([k, n]) => html`<details class="pad"><summary>${{ inicial: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' }[/** @type {'inicial'} */ (k)] || k} ${ic('down', 16)}</summary><p class="txt">${n.texto}</p>${Object.keys(n.ej).length ? html`<div class="tw"><table class="lt chica"><tr><th scope="col">Ejercicio</th><th scope="col">Hace</th><th scope="col">Nota</th></tr>${Object.entries(n.ej).map(([id, /** @type {any} */ e]) => html`<tr><th scope="row">${(T.get(id) || { n: id }).n}</th><td>${e.alt ? (B[e.alt] || { n: e.alt }).n : 'El mismo'}${e.r ? ` · ${e.r}${/^\d+(–\d+)?$/.test(e.r) ? ' rep.' : ''}` : ''}</td><td>${e.nota || ''}</td></tr>`)}</table></div>` : ''}</details>`)}</section>` : ''}
  ${d.combinacion ? html`<section class="card bk"><h2>Con cancha y partido</h2><div class="tw"><table class="lt chica larga"><tr>${d.combinacion.col.map((/** @type {string} */ t) => html`<th scope="col">${t}</th>`)}</tr>${d.combinacion.filas.map((/** @type {string[]} */ f) => html`<tr>${f.map((t, i) => i ? html`<td>${t}</td>` : html`<th scope="row">${t}</th>`)}</tr>`)}</table></div><ul class="pad pasos">${d.combinacion.notas.map((/** @type {string} */ t) => html`<li>${t}</li>`)}</ul></section>` : ''}
  ${d.respaldo ? html`<section class="card bk"><h2>De dónde sale cada número</h2>${d.respaldo.map((/** @type {any[]} */ [t, L]) => html`<details class="pad"><summary>${t} (${L.length}) ${ic('down', 16)}</summary>${L.map((/** @type {any[]} */ [q, f, x]) => html`<p class="txt"><b>${q}.</b> ${f.length ? html`${cita(F, f)}.` : html`<span class="tag">Criterio práctico</span>`} ${x}</p>`)}</details>`)}</section>` : ''}
  ${Object.keys(F).length ? html`<section class="card bk"><h2>Fuentes</h2><p class="pad mut">Consultadas en PubMed el ${fechaAr(d.consulta)}. El resumen es propio.</p>${Object.values(F).map((/** @type {any} */ f) => html`<div class="row alto"><span class="g"><a href="${enlace(f)}" target="_blank" rel="noopener">${f.titulo}</a><small>${f.autores}. ${f.revista}, ${f.anio}. PMID ${f.pmid}</small><p class="txt">${f.dice}</p></span><span class="tag ${f.respaldo === 'solida' ? 'ok' : f.respaldo === 'mixta' ? 'w' : ''}">${RES[f.respaldo] || ''}</span></div>`)}</section>` : ''}`;
}
/* si se elige lo mismo de los dos lados, se dan vuelta */
acciones({ compara: (k, el) => { const otro = k === 'cmpA' ? 'cmpB' : 'cmpA', s = /** @type {HTMLSelectElement|null} */ (document.querySelector(`[data-v=${otro}]`)), antes = +(el.dataset.ahora || 0), v = +el.value; if (s && +s.value === v) ui[otro] = antes; else if (s) ui[otro] = +s.value; ui[k] = v; dibujar() } });
