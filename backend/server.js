require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { db, normalizar } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Prueba de que el servidor está vivo
app.get('/salud', (req, res) => {
  res.json({ estado: 'ok' });
});

// Buscar medicamentos: GET /medicamentos?busqueda=paracetamol
app.get('/medicamentos', (req, res) => {
  const texto = String(req.query.busqueda || '').slice(0, 50); // largo máximo
  // Se escapan los comodines de LIKE (% y _) para que no cambien la búsqueda
  const termino = normalizar(texto).replace(/[\\%_]/g, '\\$&');

  const filas = db
    .prepare(
      `SELECT id, nombre, principio_activo, presentacion, precio, stock
       FROM medicamentos
       WHERE busqueda LIKE ? ESCAPE '\\'
       ORDER BY nombre
       LIMIT 20`
    )
    .all(`%${termino}%`);

  res.json(filas.map((f) => ({ ...f, disponible: f.stock > 0 })));
});

// Ver un medicamento: GET /medicamentos/3
app.get('/medicamentos/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'El identificador no es válido.' });
  }
  const fila = db
    .prepare('SELECT id, nombre, principio_activo, presentacion, precio, stock FROM medicamentos WHERE id = ?')
    .get(id);
  if (!fila) {
    return res.status(404).json({ error: 'No encontré ese medicamento.' });
  }
  res.json({ ...fila, disponible: fila.stock > 0 });
});

// Listar trámites: GET /tramites
app.get('/tramites', (req, res) => {
  const filas = db.prepare('SELECT id, nombre, descripcion, url, pasos FROM tramites ORDER BY id').all();
  res.json(filas.map((f) => ({ ...f, pasos: JSON.parse(f.pasos) })));
});

// Rutas que no existen
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

// Cualquier error inesperado: se responde sin mostrar detalles internos
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un problema en el servidor.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor funcionando en http://localhost:${PORT}`);
});
