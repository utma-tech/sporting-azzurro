// Marcas redondas para los ejes de los gráficos.
/** tope redondo del eje @param {number} m */
export const tope = m => { if (m <= 0) return 1; const p = 10 ** Math.floor(Math.log10(m)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= m) || m };
/** marcas redondas para un eje que no arranca en cero @param {number} lo @param {number} hi */
export function ejes(lo, hi) {
  if (hi === lo) { const m = Math.max(1, hi * .05); lo = Math.max(0, lo - m); hi += m } const b = (hi - lo) / 2, k = 10 ** Math.floor(Math.log10(b)), p = ([1, 2, 2.5, 5, 10].find(x => x * k >= b * .999) || 10) * k, a = Math.floor(lo / p + 1e-9) * p, o = []; for (let v = a; o.length < 6; v += p) { o.push(Math.round(v * 1000) / 1000); if (v >= hi - 1e-9) break } return o;
}
