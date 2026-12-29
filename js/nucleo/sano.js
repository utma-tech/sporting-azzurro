// Revisa la forma de un dato antes de usarlo: un campo dañado se saltea y el resto se muestra igual.
const num = (/** @type {any} */ v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && isFinite(+String(v).replace(',', '.'));
const entre = (/** @type {number} */ a, /** @type {number} */ b) => (/** @type {any} */ v) => num(v) && +String(v).replace(',', '.') >= a && +String(v).replace(',', '.') <= b;
const letra = (/** @type {any} */ v) => typeof v === 'string', suelto = (/** @type {any} */ v) => ['string', 'number', 'boolean'].includes(typeof v), escrito = (/** @type {any} */ v) => letra(v) || num(v);
const fecha = (/** @type {any} */ v) => letra(v) && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)), marca = (/** @type {any} */ v) => v === true || v === false || num(v), cinco = entre(1, 5);
const plan = (/** @type {any} */ v) => Array.isArray(v) && v.every(x => x && letra(x.id) && letra(x.n) && letra(x.u) && num(x.s) && letra(x.r)), pausas = (/** @type {any} */ v) => Array.isArray(v) && v.every(x => Array.isArray(x) && num(x[0]));
const hizo = (/** @type {any} */ v) => plan([v]) && ['per', 'ref', 'cambio', 'lift', 'pct', 'rir'].every(c => v[c] === undefined || letra(v[c])) && (v.rest === undefined || num(v.rest));
/** qué espera cada campo, por tipo de dato. Lo que no figura tiene que ser un valor simple @type {Object<string,Object<string,(v:any)=>boolean>>} */
const FORMA = {
  l: { kg: escrito, rep: escrito, rir: escrito, ok: marca },
  s: { fin: marca, f: fecha, ini: num, reto: num, rpe: entre(0, 10), min: entre(0, 600), srpe: num, done: num, tot: num, vol: num, nota: letra, plan, pausas },
  b: { sue: cinco, dol: cinco, fat: cinco, art: cinco, hs: entre(0, 24) },
  m: { zona: letra, int: cinco, desde: fecha, hasta: fecha, nota: letra },
  k: { tipo: v => v === 'cancha' || v === 'partido', rpe: entre(0, 10), min: entre(0, 600) },
  x: { kg: num, ekg: num, er: num, ei: num }, h: { kg: num, ekg: num, er: num, ei: num }, e: { alt: letra, motivo: letra, nota: letra, hizo }, j: { n: letra, u: letra },
  p: { sem: entre(1, 60), wm: fecha, acepta: fecha, d: letra }
};
/** @param {string} k clave del dato @param {any} v @returns {{v:Object<string,any>,mal:boolean}} */
export function sano(k, v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { v: {}, mal: true };
  const F = FORMA[k[0]] || {}, o = /** @type {Object<string,any>} */ ({}); let mal = false;
  for (const c in v) { if (v[c] === null || v[c] === undefined) continue; if ((F[c] || suelto)(v[c])) o[c] = v[c]; else mal = true }
  return { v: o, mal };
}
