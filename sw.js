// Service worker: la app del jugador y el panel abren sin señal.
// Todos los archivos de una versión se bajan juntos y se usan juntos: nunca se mezclan dos versiones.
// La lista y las versiones las escribe «npm run version:app» (herramientas/version.mjs); una prueba falla si quedaron viejas.
/* lista */
const VERSION = '7e8c8455431f', VERSION_PANEL = '551aabfe844c';
const ARCHIVOS = [ 'config.js', 'css/jugador.css', 'css/sistema.css', 'fonts/inter.woff2', 'icons/app-icon-192.png', 'icons/app-icon-512.png', 'icons/apple-touch-icon.png', 'icons/escudo-transparente.png', 'icons/favicon.ico', 'index.html', 'js/datos/guardado.js', 'js/datos/jugador.js', 'js/datos/red.js', 'js/jugador/bienestar.js', 'js/jugador/calendario.js', 'js/jugador/cancha.js', 'js/jugador/cronometro.js', 'js/jugador/entrenar.js', 'js/jugador/finalizar.js', 'js/jugador/guias.js', 'js/jugador/ingreso.js', 'js/jugador/inicio.js', 'js/jugador/maximos.js', 'js/jugador/modelo.js', 'js/jugador/nav.js', 'js/jugador/perfil.js', 'js/jugador/principal.js', 'js/jugador/progreso.js', 'js/jugador/registrar.js', 'js/nucleo/alertas.js', 'js/nucleo/carga.js', 'js/nucleo/datos.js', 'js/nucleo/escalas.js', 'js/nucleo/maximos.js', 'js/nucleo/modelo.js', 'js/nucleo/nombres.js', 'js/nucleo/objetivos.js', 'js/nucleo/programa.js', 'js/nucleo/progresion.js', 'js/nucleo/sano.js', 'js/nucleo/util.js', 'js/ui/acceso.js', 'js/ui/apertura.js', 'js/ui/base.js', 'js/ui/graficos.js', 'js/ui/hoja.js', 'js/ui/iconos.js', 'js/ui/piezas.js', 'js/ui/tema.js', 'js/ui/version.js', 'manifest.json' ];
const PANEL = [ 'coach.html', 'css/panel.css', 'js/datos/cuenta.js', 'js/datos/panel.js', 'js/nucleo/asistencia.js', 'js/nucleo/comparar.js', 'js/nucleo/csv.js', 'js/nucleo/edicion.js', 'js/nucleo/evaluaciones.js', 'js/panel/adaptar.js', 'js/panel/asistencia.js', 'js/panel/biblioteca.js', 'js/panel/calendario.js', 'js/panel/club.js', 'js/panel/datosjugador.js', 'js/panel/editor.js', 'js/panel/estado.js', 'js/panel/ficha.js', 'js/panel/fundamentos.js', 'js/panel/guardar.js', 'js/panel/identidad.js', 'js/panel/ingreso.js', 'js/panel/inicio.js', 'js/panel/jugadores.js', 'js/panel/nav.js', 'js/panel/observaciones.js', 'js/panel/plataforma.js', 'js/panel/principal.js', 'js/panel/programas.js', 'js/panel/reportes.js', 'js/panel/seguimiento.js' ];
/* /lista */
const CACHE = 'azzurro-app-' + VERSION, CPANEL = 'azzurro-panel-' + VERSION_PANEL, base = new URL('./', self.location.href).href, propios = new Set(ARCHIVOS.map(a => base + a)), delPanel = new Set(PANEL.map(a => base + a));
/** Baja una lista completa o nada. El número de versión en la dirección evita recibir una copia vieja de la red de distribución. */
async function bajar(nombre, lista, version) {
  const c = await caches.open(nombre); if ((await c.keys()).length >= lista.length) return;
  const L = await Promise.all(lista.map(async a => { const r = await fetch(new Request(`${base}${a}?v=${version}`, { cache: 'reload' })); if (!r.ok) throw new Error(a + ': ' + r.status); return [a, r] }));
  await Promise.all(L.map(([a, r]) => c.put(base + a, r)));
}
const completa = async (nombre, lista) => await caches.has(nombre) && (await (await caches.open(nombre)).keys()).length >= lista.length;
self.addEventListener('install', e => e.waitUntil((async () => {
  const ya = await caches.keys(), igual = await completa(CACHE, ARCHIVOS), panel = ya.some(k => k.startsWith('azzurro-panel-'));
  await bajar(CACHE, ARCHIVOS, VERSION); if (panel) await bajar(CPANEL, PANEL, VERSION_PANEL);
  // no hace falta avisar si es la primera vez (o venía de la app anterior, que siempre abre desde la red) ni si en este equipo no cambia nada de lo que se usa
  if (!ya.some(k => k.startsWith('azzurro-app-')) || (igual && (!panel || ya.includes(CPANEL)))) self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('azzurro-') && k !== CACHE && k !== CPANEL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); if (e.data === 'panel') e.waitUntil(bajar(CPANEL, PANEL, VERSION_PANEL).catch(() => { /* se vuelve a intentar la próxima vez que se abra */ })) });
const de = async (nombre, clave) => (await caches.open(nombre)).match(clave);
/** qué página hace el pedido: 'app', 'panel' u otra */
const quien = async id => { const c = id && await self.clients.get(id), u = c ? c.url.replace(/[?#].*/, '') : ''; return u === base || u === base + 'index.html' ? 'app' : u === base + 'coach.html' ? 'panel' : '' };
async function responder(r, limpia, id) {
  const q = r.mode === 'navigate' ? (limpia === base + 'coach.html' ? 'panel' : 'app') : await quien(id), clave = r.mode === 'navigate' && q === 'app' ? base + 'index.html' : limpia;
  if (q === 'app') return (await de(CACHE, clave)) || fetch(r);
  if (q === 'panel' && await completa(CPANEL, PANEL)) return (await de(CPANEL, clave)) || (await de(CACHE, clave)) || fetch(r);
  return r.mode === 'navigate' ? fetch(r) : fetch(r, { cache: 'no-cache' }); // el panel sin copia completa usa todo de la red
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), limpia = u.origin + u.pathname; if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  if (r.mode === 'navigate' ? [base, base + 'index.html', base + 'coach.html'].includes(limpia) : propios.has(limpia) || delPanel.has(limpia)) e.respondWith(responder(r, limpia, e.clientId));
});
