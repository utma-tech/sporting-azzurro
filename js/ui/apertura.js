// iPhone, app instalada: iOS la abre más corta que la pantalla, justo por el alto de la barra de estado, y la estira enseguida (WebKit 301994).
// Todo lo que está pegado abajo se vería bajar. Se espera a que termine y recién ahí se muestra, ya en su lugar.
const TOPE = 1000, QUIETO = 200, LIMITE = 2500;
/** lo que falta para llenar la pantalla, solo si es esa franja: ni el teclado ni una ventana de iPad */
function franja() {
  const falta = screen.height - innerHeight, barra = document.querySelector('.status'), alto = barra ? barra.getBoundingClientRect().height : 0;
  return /** @type {any} */ (navigator).standalone === true && innerHeight > innerWidth && falta > 1 && falta <= alto + 2;
}
/** no muestra nada hasta que la app ocupa la pantalla; si iOS no la estira, se muestra igual */
export function esperarPantalla() {
  if (!franja()) return; const c = document.documentElement.classList, t0 = performance.now(); let alto = innerHeight, cambio = t0; c.add('abre');
  const ver = () => { const t = performance.now(); if (innerHeight !== alto) { alto = innerHeight; cambio = t } if (!franja() || t - t0 > LIMITE || (t - t0 > TOPE && t - cambio > QUIETO)) c.remove('abre'); else setTimeout(ver, 16) }; ver();
}
