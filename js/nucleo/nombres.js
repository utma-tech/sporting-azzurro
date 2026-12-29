// Nombres para mostrar de las claves de la biblioteca de ejercicios.
/** @type {Object<string,string>} */
export const EQUIPO = { barra: 'Barra', rack: 'Rack', mancuernas: 'Mancuernas', cajon: 'Cajón', maquina: 'Máquina', discos: 'Discos', step: 'Step', banco: 'Banco', barra_fija: 'Barra fija', banda: 'Banda', polea: 'Polea', colchoneta: 'Colchoneta', balon: 'Balón medicinal', kettlebell: 'Pesa rusa', soga: 'Soga', espacio: 'Espacio libre', pared: 'Pared', pelota: 'Pelota', rueda: 'Rueda abdominal', minibanda: 'Minibanda' };
/** @type {Object<string,string>} */
export const PATRON = { sentadilla: 'Sentadilla', bisagra: 'Bisagra de cadera', empuje_h: 'Empuje horizontal', empuje_v: 'Empuje vertical', traccion_v: 'Tracción vertical', traccion_h: 'Tracción horizontal', zancada: 'Zancada', flexion_rodilla: 'Flexión de rodilla', hombro: 'Hombro', codo: 'Codo', rotacion: 'Rotación', reactivo: 'Reactivo', salto_v: 'Salto vertical', salto_h: 'Salto horizontal', salto_lat: 'Salto lateral', aceleracion: 'Aceleración', desaceleracion: 'Desaceleración', cambio_dir: 'Cambio de dirección', aduccion: 'Aducción', abduccion: 'Abducción', pantorrilla: 'Pantorrilla', antiextension: 'Antiextensión', antirrotacion: 'Antirrotación', antiflexion: 'Antiflexión lateral', movilidad: 'Movilidad' };
/** @type {Object<string,string>} */
export const OBJETIVO = { fuerza: 'Fuerza', hipertrofia: 'Hipertrofia', prevencion: 'Prevención', potencia: 'Potencia', pliometria: 'Pliometría', velocidad: 'Velocidad', core: 'Core', movilidad: 'Movilidad' };
/** @param {string[]|undefined} L */
export const equipo = L => (L || []).map(e => EQUIPO[e] || e).join(', ');
