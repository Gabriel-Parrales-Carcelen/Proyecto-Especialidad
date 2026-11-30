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

  CREATE TABLE IF NOT EXISTS farmacias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    busqueda TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS precios_farmacia (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medicamento_id INTEGER NOT NULL,
    farmacia_id INTEGER NOT NULL,
    precio INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (medicamento_id) REFERENCES medicamentos(id),
    FOREIGN KEY (farmacia_id) REFERENCES farmacias(id)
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

const FARMACIAS = ['Farmacias Ahumados', 'Farmacia CruzRoja', 'Doctora Sima'];

// Precios y stock simulados por medicamento [Ahumados, CruzRoja, Doctora Sima]
const PRECIOS_POR_ACTIVO = {
  Paracetamol: [[2490, 20], [1890, 15], [1390, 30]],
  Loratadina: [[1990, 0], [1490, 10], [990, 18]],
  'Losartán': [[5890, 9], [4690, 0], [3490, 12]],
  Metformina: [[4190, 8], [3190, 14], [2390, 22]],
  Atorvastatina: [[6990, 0], [5790, 0], [4490, 0]],
  Enalapril: [[3190, 16], [2490, 12], [1790, 25]],
  Amlodipino: [[3690, 7], [2890, 10], [2190, 14]],
  Levotiroxina: [[4690, 5], [3890, 0], [2990, 8]],
  Omeprazol: [[2890, 5], [2190, 0], [1790, 12]],
  'Ácido acetilsalicílico': [[2290, 14], [1790, 20], [1290, 24]],
};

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

if (cantidad('farmacias') === 0) {
  const insertar = db.prepare('INSERT INTO farmacias (nombre, busqueda) VALUES (?, ?)');
  for (const nombre of FARMACIAS) {
    insertar.run(nombre, normalizar(nombre));
  }
}

if (cantidad('precios_farmacia') === 0) {
  const filasMeds = db.prepare('SELECT id, principio_activo, precio, stock FROM medicamentos').all();
  const filasFarmacias = db.prepare('SELECT id, nombre FROM farmacias ORDER BY id').all();
  const insertarPrecio = db.prepare(
    'INSERT INTO precios_farmacia (medicamento_id, farmacia_id, precio, stock) VALUES (?, ?, ?, ?)'
  );

  for (const med of filasMeds) {
    const tabla = PRECIOS_POR_ACTIVO[med.principio_activo];
    filasFarmacias.forEach((farm, idx) => {
      const [precio, stock] = tabla?.[idx] ?? [med.precio, med.stock];
      insertarPrecio.run(med.id, farm.id, precio, stock);
    });
  }
}

// ---------- Funciones de búsqueda (las usan la API y el asistente de voz) ----------

function buscarFarmaciaPorNombre(texto) {
  const termino = normalizar(String(texto || '').slice(0, 50));
  if (!termino) return null;
  const filas = db.prepare('SELECT id, nombre, busqueda FROM farmacias').all();
  return filas.find((f) => f.busqueda.includes(termino) || termino.includes(f.busqueda) || (termino.includes('ahumad') && f.busqueda.includes('ahumad')) || (termino.includes('cruz') && f.busqueda.includes('cruz')) || (termino.includes('sima') && f.busqueda.includes('sima'))) ?? null;
}

function buscarMedicamentos(texto, opciones = {}) {
  const limpio = String(texto || '').slice(0, 50); // largo máximo
  // Se escapan los comodines de LIKE (% y _) para que no cambien la búsqueda
  const termino = normalizar(limpio).replace(/[\\%_]/g, '\\$&');
  const orden = opciones.orden === 'precio_desc' ? 'precio_desc' : 'precio_asc';

  const filas = db
    .prepare(
      `SELECT id, nombre, principio_activo, presentacion, precio, stock
       FROM medicamentos
       WHERE busqueda LIKE ? ESCAPE '\\'
       ORDER BY nombre
       LIMIT 20`
    )
    .all(`%${termino}%`);

  const consultaFarmacias = db.prepare(
    `SELECT f.id, f.nombre, pf.precio, pf.stock
     FROM precios_farmacia pf
     JOIN farmacias f ON f.id = pf.farmacia_id
     WHERE pf.medicamento_id = ?`
  );

  const resultados = filas.map((f) => {
    const farmacias = consultaFarmacias
      .all(f.id)
      .map((pf) => ({ ...pf, disponible: pf.stock > 0 }))
      .sort((a, b) => (orden === 'precio_desc' ? b.precio - a.precio : a.precio - b.precio));

    const disponibles = farmacias.filter((pf) => pf.disponible);
    const referencia = disponibles.length > 0 ? disponibles : farmacias;
    const precioReferencia = referencia.length > 0 ? referencia[0].precio : f.precio;

    return {
      ...f,
      precio: precioReferencia,
      disponible: disponibles.length > 0,
      farmacias,
    };
  });

  resultados.sort((a, b) => (orden === 'precio_desc' ? b.precio - a.precio : a.precio - b.precio));
  return resultados;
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

module.exports = { db, normalizar, buscarMedicamentos, buscarFarmaciaPorNombre, listarTramites, buscarTramites };
