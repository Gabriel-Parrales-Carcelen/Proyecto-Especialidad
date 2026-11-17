// Base de datos del proyecto (SQLite incluido en Node.js).
// El archivo datos.db se crea solo la primera vez que se ejecuta el servidor.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'datos.db'));

// Quita tildes y pasa a minúsculas para buscar sin importar cómo se escriba
// ("Losartán", "losartan" y "LOSARTAN" se tratan igual).
function normalizar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

db.exec(`
  CREATE TABLE IF NOT EXISTS medicamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    principio_activo TEXT NOT NULL,
    presentacion TEXT NOT NULL,
    precio INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    busqueda TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tramites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    url TEXT NOT NULL,
    pasos TEXT NOT NULL,
    busqueda TEXT NOT NULL
  );
`);

// Datos SIMULADOS: precios y stock son inventados, solo para el prototipo.
const medicamentos = [
  ['Paracetamol 500 mg', 'Paracetamol', 'Caja de 16 comprimidos', 1990, 25],
  ['Loratadina 10 mg', 'Loratadina', 'Caja de 10 comprimidos', 1490, 12],
  ['Losartán 50 mg', 'Losartán', 'Caja de 30 comprimidos', 4990, 8],
  ['Metformina 850 mg', 'Metformina', 'Caja de 30 comprimidos', 3290, 15],
  ['Atorvastatina 20 mg', 'Atorvastatina', 'Caja de 30 comprimidos', 5990, 0],
  ['Enalapril 10 mg', 'Enalapril', 'Caja de 30 comprimidos', 2490, 20],
  ['Amlodipino 5 mg', 'Amlodipino', 'Caja de 30 comprimidos', 2990, 10],
  ['Levotiroxina 50 mcg', 'Levotiroxina', 'Caja de 30 comprimidos', 3890, 6],
  ['Omeprazol 20 mg', 'Omeprazol', 'Caja de 14 cápsulas', 2290, 0],
  ['Ácido acetilsalicílico 100 mg', 'Ácido acetilsalicílico', 'Caja de 30 comprimidos', 1790, 18],
];

// Los enlaces apuntan a sitios oficiales. Los pasos son una guía general:
// conviene revisarlos en cada sitio y afinarlos más adelante.
const tramites = [
  ['Consultar mi pensión y mi AFP', 'Revisar información de tu pensión y tu AFP en el sitio de la Superintendencia de Pensiones.', 'https://www.spensiones.cl',
    ['Abre el sitio oficial.', 'Si te lo piden, ingresa con tu ClaveÚnica.', 'Busca la opción de pensiones en el menú principal.']],
  ['Trámites y beneficios del Estado', 'ChileAtiende reúne los trámites y beneficios del Estado en un solo lugar.', 'https://www.chileatiende.gob.cl',
    ['Abre el sitio oficial.', 'Escribe en el buscador el trámite que necesitas.', 'Sigue las instrucciones de la ficha del trámite.']],
  ['Salud: Fonasa', 'Información y servicios de Fonasa, como tu tramo y tus bonos.', 'https://www.fonasa.cl',
    ['Abre el sitio oficial.', 'Si te lo piden, ingresa con tu ClaveÚnica.', 'Busca la opción que necesitas en el menú.']],
  ['Obtener o recuperar mi ClaveÚnica', 'La ClaveÚnica es la llave para hacer muchos trámites del Estado por internet.', 'https://claveunica.gob.cl',
    ['Abre el sitio oficial.', 'Elige la opción para obtener o recuperar tu clave.', 'Sigue los pasos que indica la página.']],
  ['Buscar una farmacia de turno', 'Encuentra la farmacia de turno más cercana con el buscador del Ministerio de Salud (Farmanet).', 'https://www.minsal.cl/farmanet/',
    ['Abre el sitio oficial.', 'Elige tu región y tu comuna.', 'Revisa la dirección y el horario de la farmacia.']],
];

const cantidad = (tabla) => db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}`).get().n;

if (cantidad('medicamentos') === 0) {
  const insertar = db.prepare(
    'INSERT INTO medicamentos (nombre, principio_activo, presentacion, precio, stock, busqueda) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const [nombre, activo, presentacion, precio, stock] of medicamentos) {
    insertar.run(nombre, activo, presentacion, precio, stock, normalizar(`${nombre} ${activo}`));
  }
}

if (cantidad('tramites') === 0) {
  const insertar = db.prepare(
    'INSERT INTO tramites (nombre, descripcion, url, pasos, busqueda) VALUES (?, ?, ?, ?, ?)'
  );
  for (const [nombre, descripcion, url, pasos] of tramites) {
    insertar.run(nombre, descripcion, url, JSON.stringify(pasos), normalizar(`${nombre} ${descripcion}`));
  }
}

// ---------- Funciones de búsqueda (las usan la API y el asistente de voz) ----------

function buscarMedicamentos(texto) {
  const limpio = String(texto || '').slice(0, 50); // largo máximo
  // Se escapan los comodines de LIKE (% y _) para que no cambien la búsqueda
  const termino = normalizar(limpio).replace(/[\\%_]/g, '\\$&');
  const filas = db
    .prepare(
      `SELECT id, nombre, principio_activo, presentacion, precio, stock
       FROM medicamentos
       WHERE busqueda LIKE ? ESCAPE '\\'
       ORDER BY nombre
       LIMIT 20`
    )
    .all(`%${termino}%`);
  return filas.map((f) => ({ ...f, disponible: f.stock > 0 }));
}

function listarTramites() {
  const filas = db.prepare('SELECT id, nombre, descripcion, url, pasos, busqueda FROM tramites ORDER BY id').all();
  return filas.map((f) => ({ ...f, pasos: JSON.parse(f.pasos) }));
}

// Busca trámites por palabras clave ("pension", "farmacia de turno", etc.)
function buscarTramites(texto) {
  const palabras = normalizar(String(texto || '').slice(0, 60))
    .split(/\s+/)
    .filter((p) => p.length >= 4);
  return listarTramites()
    .filter((t) => palabras.some((p) => t.busqueda.includes(p)))
    .map(({ busqueda, ...resto }) => resto);
}

module.exports = { db, normalizar, buscarMedicamentos, listarTramites, buscarTramites };
