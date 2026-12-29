// El modelo del jugador (js/nucleo/modelo.js) sobre los datos de este celular.
import * as J from '../datos/jugador.js';
import { crearModelo } from '../nucleo/modelo.js';
import { largo, refDe } from '../nucleo/programa.js';
import { leer } from '../nucleo/datos.js';
/** @typedef {import('../nucleo/modelo.js').Ref} Ref */
/** @typedef {import('../nucleo/modelo.js').Registro} Registro */
export const { funcion, asignacion, actual, yo, kSes, datoSes, terminada, series, dias, semana, semanaVisible, avanzarSemana, ponerSemana, biblioteca, ficha, sesionDe, itemsDe, cuenta, nota, fecha, estado, vale, previstas, activa, minutosReales, enPausa, queToca, registros, todasPrevistas, cumplido, fechaDeSes, historias, anterior, basicos, maximo, historiaMax, bienestar, kBien, completo, acepto, molestias, kCancha, registroDe, actividades, agenda, recordatorios } = crearModelo(J);
export { leer, largo, refDe };
