// Conexión a Supabase. La clave publishable está pensada para ir en la app (la seguridad la dan las reglas de la base).
// Nunca poner acá la secret / service_role key.
window.AZZ = {
  url: 'https://edumzbporqdpvzdonazp.supabase.co',
  key: 'sb_publishable_2CG1oV2JgSSmlvMd1omgzQ_57BUCEo8',
  // Club que se abre cuando el enlace no trae ?club=…
  club: 'sporting-azzurro',
  // Lunes de la semana 1 del programa, formato 'AAAA-MM-DD'. Con la fecha cargada, todos ven la misma semana.
  // Vacío: cada jugador avanza a la semana siguiente después de una semana con entrenamientos (se corrige en Perfil).
  inicio: ''
};
