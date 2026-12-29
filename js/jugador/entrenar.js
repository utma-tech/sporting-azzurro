// Entrenar: la sesión elegida, con el registro de series.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, si } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { lista, seg, vacio, nota, barra } from '../ui/piezas.js';
import { sinEspacio } from '../datos/guardado.js';
import { CALOR_MIN, contactosDe, grupos, minutos, items } from '../nucleo/programa.js';
import { kSerie } from '../nucleo/datos.js';
import { sugerir, APROX, kilosAprox } from '../nucleo/progresion.js';
import { kilosPara, kilosDe } from '../nucleo/maximos.js';
import { pesoValido, porciento } from '../nucleo/carga.js';
import { num, kgf, fechaCorta, descanso, nombreDia, repsHechas, textoReps, SEMANA, plural } from '../nucleo/util.js';
import { ui, abierto, deRef } from './nav.js';
import { lineaSesion, guiaSemana } from './inicio.js';
import { tarjetaBienestar } from './bienestar.js';
/** @typedef {import('./modelo.js').Ref} Ref */ /** @typedef {import('../nucleo/programa.js').Item} Item */
/** grupo en curso: se abre solo */ export const foco = { g: /** @type {string|null} */ (null), de: '' };
/** lo que el jugador escribió y no se pudo aceptar, por campo: se sigue viendo en rojo y no se guarda */ export const malos = /** @type {Map<string,string>} */ (new Map());
/** la sesión que se está viendo @returns {Ref|null} */
export function vista() {
  const r = ui.r; if (r && M.vale(r)) return r; const t = M.activa() || M.queToca().r; if (t) return ui.r = { asig: t.asig, sem: t.sem, dia: t.dia };
  const a = M.actual(); return a ? ui.r = { asig: a.id, sem: M.semanaVisible(a), dia: 1 } : null;
}
export const serie = (/** @type {Ref} */ r, /** @type {string} */ id, /** @type {string|number} */ i) => J.dato(kSerie(r.asig, r.sem + '-' + r.dia, id, i));
export const hechas = (/** @type {Item} */ x, /** @type {Ref} */ r) => { let n = 0; for (let i = 0; i < x.s; i++) if (serie(r, x.id, i).ok) n++; return n };
export const lleno = (/** @type {{xs:Item[]}} */ g, /** @type {Ref} */ r) => g.xs.every(x => hechas(x, r) === x.s);
export const estaAbierto = (/** @type {Item} */ x, /** @type {{id:string}} */ g) => abierto[x.id] ?? g.id === foco.g;
export const coma = (/** @type {number} */ n) => String(n).replace('.', ',');
export const corto = (/** @type {string} */ n) => n.replace(/ \(.*/, '');

/** Con qué peso va una serie si se marca sin escribir: el de la serie anterior, el sugerido o el de la última vez
 * @param {Item} x @param {Ref} r @param {number} i @param {ReturnType<typeof ayuda>} A */
export function pesoPrevisto(x, r, i, A) { for (let j = i - 1; j >= 0; j--) { const k = pesoValido(serie(r, x.id, j).kg); if (k) return k } if (A.sug) return A.sug.kg; if (A.ant) { const l = A.ant.series[i] || A.ant.series[0]; return pesoValido(l && l.kg) } return null }
/** sugerencia y última vez de un ejercicio @param {Item} x @param {Ref} r @param {ReturnType<typeof M.historias>} H */
export function ayuda(x, r, H) { const ant = M.anterior(H, x, r), max = M.maximo(x.lift), sug = M.funcion('sugerencias') || x.kg || x.pctObj ? sugerir(x, ant, max) : null; return { ant, sug, max } }

function chips(/** @type {Item} */ x) {
  const o = [], n = /^\d/.test(x.pct || ''), max = M.maximo(x.lift); if (x.kg) o.push(['kg', `Objetivo ${kgf(x.kg)} kg`]); if (x.pctObj) o.push(['kg', `Objetivo ${kgf(x.pctObj)} %${max ? ` ≈ ${kgf(kilosDe(max, x.pctObj))} kg` : ''}`]);
  if (x.lift && x.pct && !x.kg && !x.pctObj) { o.push(['kg', n ? x.pct + ' % 1RM' : x.pct]); const k = n && max ? kilosPara(max, x.pct) : null; if (k) o.push(['kg', `≈ ${k[0] === k[1] ? kgf(k[0]) : `${kgf(k[0])}–${kgf(k[1])}`} kg`]) }
  if (x.rir) o.push(['', 'RIR ' + x.rir]); if (x.ss) o.push(['su', 'Superserie ' + x.ss]); if (x.p) o.push(['', plural(contactosDe(x), 'contacto', 'contactos')]); if (x.cambio) o.push(['cb', 'En lugar de ' + corto(x.cambio)]); if (x.extra) o.push(['cb', 'Ya no está en la rutina']); if (x.ahora) o.push(['cb', 'Ahora en la rutina: ' + corto(x.ahora)]);
  return o.length ? html`<span class="meta num">${o.map(([c, t]) => html`<i class="${c}">${t}</i>`)}</span>` : '';
}
const entrada = (/** @type {string} */ k, /** @type {any} */ v, /** @type {any} */ ph, /** @type {string} */ lab, /** @type {string} */ modo) => html`<input class="in1 ${malos.has(k) ? 'bad' : ''}" id="${'i-' + k.replace(/:/g, '-')}" inputmode="${modo}" enterkeyhint="done" autocomplete="off" aria-label="${lab}" ${si(malos.has(k), 'aria-invalid="true"')} placeholder="${ph}" value="${malos.get(k) ?? v ?? ''}" data-sel data-c="serie" data-v="${k}">`;
/** Registro de series: con peso (kg, repeticiones y RIR en los básicos), con el peso del cuerpo (repeticiones) o de un toque (saltos, planchas) */
function registro(/** @type {Item} */ x, /** @type {Ref} */ r, /** @type {any} */ A) {
  const S = Array.from({ length: x.s }, (_, i) => i);
  if (x.u !== 'kg' && x.u !== 'bw') return html`<div class="tks">${S.map(i => { const on = !!serie(r, x.id, i).ok; return html`<button class="tk" id="${`m-${x.id}-${i}`}" aria-pressed="${String(on)}" data-a="marcar" data-v="${x.id}:${i}">Serie ${i + 1}<small>${textoReps(x)}</small></button>` })}</div>`;
  const kg = x.u === 'kg', rir = kg && !!x.rir, c = kg ? (rir ? 'rir' : '') : 'bw', fijo = /^\d+$/.test(x.r) ? x.r : '';
  return html`<div class="set h ${c}" aria-hidden="true"><span></span>${kg ? html`<span>Peso (kg)</span>` : ''}<span>Reps</span>${rir ? html`<span>RIR</span>` : ''}<span></span></div>${S.map(i => {
    const l = serie(r, x.id, i), p = kg && !l.kg ? pesoPrevisto(x, r, i, A) : null; return html`<div class="set ${c} ${l.ok ? 'done' : ''}"><span class="l">${i + 1}</span>${kg ? entrada(`${x.id}:${i}:kg`, l.kg, p ? coma(p) : 'peso', `Serie ${i + 1}, peso en kg${p ? `, previsto ${coma(p)}` : ''}`, 'decimal') : ''}${entrada(`${x.id}:${i}:rep`, l.rep ?? fijo, x.r.replace(/ .*/, ''), `Serie ${i + 1}, repeticiones`, 'numeric')}${rir ? entrada(`${x.id}:${i}:rir`, l.rir, x.rir, `Serie ${i + 1}, RIR, opcional`, 'numeric') : ''}<button class="ck" id="${`m-${x.id}-${i}`}" aria-pressed="${String(!!l.ok)}" aria-label="Serie ${i + 1} de ${corto(x.n)} hecha" data-a="marcar" data-v="${x.id}:${i}">${ic('check', 22)}</button></div>`;
  })}`;
}
/** kilos de trabajo para calcular las series de aproximación @param {Item} x @param {Ref} r @param {any} A */
export const trabajo = (x, r, A) => pesoValido(serie(r, x.id, 0).kg) || pesoPrevisto(x, r, 0, A);
function aproximacion(/** @type {Item} */ x, /** @type {Ref} */ r, /** @type {any} */ A) {
  if (x.u !== 'kg' || !(x.lift || x.rir)) return ''; const t = trabajo(x, r, A), n = APROX.filter((_, i) => serie(r, x.id, 'a' + i).ok).length;
  return html`<details class="apx" id="${'ap-' + x.id}"><summary>Series de aproximación${n ? ` · ${n} de 3` : ''} ${ic('down', 16)}</summary><p class="note">Preparan el movimiento. Se guardan aparte: no suman en el volumen ni en las series.</p>${APROX.map(([, reps], i) => { const l = serie(r, x.id, 'a' + i), k = kilosAprox(t, i); return html`<div class="set ${l.ok ? 'done' : ''}"><span class="l">${i + 1}</span>${entrada(`${x.id}:a${i}:kg`, l.kg, k ? coma(k) : 'peso', `Aproximación ${i + 1}, peso en kg`, 'decimal')}${entrada(`${x.id}:a${i}:rep`, l.rep ?? reps, reps, `Aproximación ${i + 1}, repeticiones`, 'numeric')}<button class="ck" id="${`m-${x.id}-a${i}`}" aria-pressed="${String(!!l.ok)}" aria-label="Aproximación ${i + 1} hecha" data-a="marcar" data-v="${x.id}:a${i}">${ic('check', 22)}</button></div>` })}</details>`;
}
const DECI = { subir: 'Probá con', mantener: 'Repetí', bajar: 'Bajá a', objetivo: 'Usá', inicio: 'Empezá con' };
const deSerie = (/** @type {any} */ l, /** @type {string} */ r) => `${l.kg ? l.kg + ' × ' : ''}${repsHechas(l, r)}${l.rir != null && l.rir !== '' ? ` (RIR ${l.rir})` : ''}`;
function ejercicio(/** @type {Item} */ x, /** @type {number} */ letra, /** @type {any} */ g, /** @type {Ref} */ r, /** @type {any} */ H, /** @type {boolean} */ conDescanso) {
  const ab = estaAbierto(x, g), n = hechas(x, r), full = n === x.s, e = M.nota(r, x.id), A = ab ? ayuda(x, r, H) : null, f = M.ficha(x), sug = A && !full ? A.sug : null;
  return html`<div class="ex ${ab ? 'open' : ''} ${full ? 'full' : ''}" id="${'x-' + x.id}"><button class="ext" aria-expanded="${String(ab)}" data-a="abrirEj" data-v="${x.id}"><span class="badge" aria-hidden="true">${String.fromCharCode(65 + letra % 26)}</span><span class="n"><b>${x.n}</b>${chips(x)}</span><span class="side"><span class="sr">${x.s} × ${x.r}${x.per ? html` <small>/${x.per}</small>` : ''}</span><span class="cnt num">${full ? html`<b role="img" aria-label="Completo">${ic('check', 15)}</b>` : html`<span>${n}/${x.s}</span>`}${ic('down', 18)}</span></span></button>
  ${ab && A ? html`<div class="exb">${x.note ? html`<p class="note">${x.note}</p>` : ''}${sug ? html`<div class="sug"><span>${DECI[sug.accion]} ${kgf(sug.kg)} kg</span><button class="lnk" data-a="porQue" data-v="${x.id}">¿Por qué?</button></div>` : ''}${A.ant ? html`<p class="kgs num">Última vez${A.ant.fecha ? ` (${fechaCorta(A.ant.fecha)})` : ''}: ${A.ant.series.filter(Boolean).map((/** @type {any} */ l) => deSerie(l, A.ant.r)).join(' · ')}</p>` : ''}${registro(x, r, A)}${aproximacion(x, r, A)}
  <div class="acts">${conDescanso && x.rest ? html`<button class="rst" data-a="descansar" data-v="${x.rest}:${x.ss ? 'Superserie ' + x.ss : corto(x.n)}">${ic('timer', 18)}${descanso(x.rest)}</button>` : ''}${f && (f.ej || f.video) ? html`<button class="rst" data-a="comoSeHace" data-v="${x.id}">${ic('book', 17)}Cómo se hace</button>` : ''}${!M.terminada(r) && !n && f ? html`<button class="rst" data-a="cambiarEj" data-v="${x.id}">${ic('swap', 17)}Cambiar</button>` : ''}<button class="rst" data-a="notaEj" data-v="${x.id}">${ic('nota', 17)}${e.nota ? 'Ver nota' : 'Nota'}</button></div></div>` : ''}</div>`;
}
function calor(/** @type {any[]} */ L, /** @type {Ref} */ r) {
  if (!L.length) return ''; const m = J.dato(`c/${r.asig}/${r.sem}-${r.dia}`), n = L.filter((_, i) => m[i]).length, todo = n === L.length, ab = abierto.calor ?? (!todo && !M.cuenta(r).hechas && !M.terminada(r));
  return html`<section class="card bk ${ab ? 'open' : ''} ${todo ? 'full' : ''}" id="calor"><h2>Entrada en calor<span class="tag num">${CALOR_MIN} min · ${n}/${L.length}</span></h2><button class="ext" aria-expanded="${String(ab)}" data-a="abrirCalor"><span class="n"><b>Movilidad y activación</b><small>${ab ? 'No se saltea: tocá cada ejercicio al terminarlo' : 'Tocá para ver los ejercicios'}</small></span><span class="cnt">${todo ? html`<b>${ic('check', 15)}</b>` : ''}${ic('down', 18)}</span></button>
  ${ab ? L.map((x, i) => html`<button class="wm" aria-pressed="${String(!!m[i])}" data-a="calor" data-v="${i}"><i>${ic('check', 15)}</i><span><b>${x[0]}<em>${x[1]}</em></b><small>${x[2]}</small></span></button>`) : ''}</section>`;
}
function avance(/** @type {Ref} */ r) {
  const c = M.cuenta(r), s = M.datoSes(r), fin = !!s.fin, act = !fin && s.ini && M.activa() && deRef(/** @type {Ref} */ (M.activa())) === deRef(r), pa = act && M.enPausa(r);
  return html`<div class="tp" id="avance"><div class="hd num"><span>${c.hechas} de ${plural(c.tot, 'serie', 'series')}${act ? ` · ${M.minutosReales(r)} min` : ''}</span>${fin ? html`<span>Sesión finalizada</span>` : act ? html`<button class="lnk" data-a="pausar">${ic(pa ? 'play' : 'pause', 16)}${pa ? 'Reanudar' : 'Pausar'}</button>` : html`<span>${porciento(c.hechas, c.tot) || 0} %</span>`}</div>${barra(c.hechas, c.tot)}</div>`;
}
export function vistaEntrenar() {
  const r = vista(); if (!r) return { t: 'Entrenar', s: '', v: html`${vacio('gym', 'Todavía no tenés un programa asignado', 'Cuando tu preparador físico lo asigne, aparece acá solo.', html`<button class="btn sm alt" data-a="ir" data-v="bienestar">Cargar bienestar</button>`)}` };
  const a = M.asignacion(r.asig), s = M.sesionDe(r), G = grupos(s), fin = M.terminada(r), k = deRef(r), H = M.historias(), sem = a && a.contenido.semanas[r.sem - 1];
  if (foco.de !== k) malos.clear(); if (foco.de !== k || !G.some(g => g.id === foco.g)) { foco.de = k; const g = fin ? null : G.find(g => !lleno(g, r)); foco.g = g ? g.id : null }
  const dias = a ? [...new Set([...M.dias(a), r.dia])].sort((x, y) => x - y) : []; // el que está viendo aparece aunque ya no esté en el programa
  const dia = (/** @type {number} */ d) => { const f = a && M.fecha(a, r.sem, d); return (f ? nombreDia(f) : SEMANA[((a && a.contenido.dias[d - 1].dow) || d) - 1]).slice(0, 3) }, hoy = M.fechaDeSes(r) === J.hoy() || !!M.datoSes(r).ini;
  return {
    t: s.titulo, s: lineaSesion(r), v: html`${a ? html`<div class="pick">${lista('Semana', 'verSemana', [...a.contenido.semanas.map((_, i) => i + 1), ...(sem ? [] : [r.sem])].map(w => [w, 'Semana ' + w]), r.sem)}${dias.length > 1 ? seg(dias.map(d => [d, html`${dia(d)}${M.terminada({ ...r, dia: d }) ? html`${ic('check', 15)}<span class="oculto"> terminada</span>` : ''}`]), r.dia, 'verDia', 'Día') : ''}</div>` : ''}
    <div class="datos"><span>${[items(s).length ? `≈ ${minutos(s)} min` : '', guiaSemana(r)].filter(Boolean).join(' · ')}</span><button class="lnk" data-a="consejos">${ic('tip', 17)}Consejos</button></div>
    ${sinEspacio() ? nota('r', 'alert', html`<b>Este celular no está guardando los datos.</b> Liberá espacio o salí del modo privado antes de entrenar. Si seguís, no cierres la app hasta que diga que se subió.`) : ''}${avance(r)}
    ${M.enPausa(r) && !fin ? nota('a', 'pause', html`<b>En pausa.</b> El tiempo no corre hasta que toques Reanudar.`) : ''}${sem && sem.nota ? html`<section class="card mut">${sem.nota}</section>` : ''}${!fin && hoy ? tarjetaBienestar(true) : ''}
    ${s.bloques.length ? calor(s.calor, r) : vacio('gym', 'Esta sesión no tiene ejercicios', 'Avisale a tu preparador físico.')}
    ${s.bloques.map((b, bi) => html`<section class="card bk"><h2>${b.t}${b.tag ? html`<span class="tag">${b.tag}</span>` : ''}</h2>${G.filter(g => g.bi === bi).map(g => { const ss = g.xs.length > 1, igual = g.xs.every(x => x.rest === g.xs[0].rest), ult = g.xs.filter(x => estaAbierto(x, g)).pop(); return html`<div class="gr ${ss ? 'ss' : ''}" id="${'g-' + g.id}">${g.xs.map((x, i) => ejercicio(x, g.n + i, g, r, H, !igual || x === ult))}</div>` })}</section>`)}
    ${s.cardio ? html`<section class="card bk"><h2>Resistencia<span class="tag">${s.cardio.min} min</span></h2><div class="row">${ic('bike', 22)}<span class="g"><b>${s.cardio.n}</b><small>${s.cardio.note}</small></span></div><div class="row"><button class="lnk" data-a="aerobico">Guía y test aeróbico</button></div></section>` : ''}
    ${s.bloques.length ? html`<button class="btn" data-a="finalizar">${fin ? 'Actualizar sesión guardada' : 'Finalizar entrenamiento'}</button>` : ''}<p class="foot">Los porcentajes son una guía: mandan el RIR y la calidad del movimiento. Ante cualquier dolor articular o muscular, avisale al preparador físico antes de seguir.</p>`
  };
}
export { num };
