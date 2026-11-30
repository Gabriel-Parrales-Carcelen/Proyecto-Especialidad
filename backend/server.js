require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { buscarMedicamentos, buscarFarmaciaPorNombre, listarTramites, buscarTramites, db } = require('./db');
const { interpretar, interpretarAudio } = require('./ia');

const app = express();

// Render (y la mayoría de los hostings) funcionan detrás de un proxy: así se ve la IP real del visitante
app.set('trust proxy', 1);

app.use(cors());

// ---------- Límites de uso: protegen tu cuota de Gemini de abusos ----------
const avisoLimite = (mensaje) => ({ error: mensaje });

// Voz: cada consulta gasta cuota de Gemini, así que se limita más
const limiteVoz = rateLimit({
  windowMs: 60 * 1000, // por minuto
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: avisoLimite('Demasiadas consultas seguidas. Espere un momento e intente de nuevo.'),
});

// Resto de la API: límite más holgado
const limiteGeneral = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: avisoLimite('Demasiadas peticiones. Espere un momento e intente de nuevo.'),
});

app.use('/voz', limiteVoz);
app.use(limiteGeneral);

app.use(express.json({ limit: '10kb' }));

// Prueba de que el servidor está vivo
app.get('/salud', (req, res) => {
  res.json({ estado: 'ok' });
});

// Buscar medicamentos: GET /medicamentos?busqueda=paracetamol&orden=precio_asc
app.get('/medicamentos', (req, res) => {
  res.json(buscarMedicamentos(req.query.busqueda, { orden: req.query.orden }));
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
  res.json(listarTramites().map(({ busqueda, ...resto }) => resto));
});

// ---------- Asistente de voz ----------
// La app envía el texto que dijo el usuario (ya convertido de voz a texto en el celular).
// POST /voz/interpretar   cuerpo: { "texto": "quiero comprar losartán" }
const pesos = (n) => n.toLocaleString('es-CL');

const MENSAJES = {
  ayuda: 'Puedo ayudarle a buscar un medicamento, revisar un trámite o crear una alarma para su medicina. Dígame qué necesita.',
  consulta_medica: 'Esa consulta es mejor hacerla con su médico o su farmacéutico. Yo puedo ayudarle a buscar un medicamento.',
  no_entendido: 'No le entendí bien. ¿Puede repetirlo, por favor?',
};

// Convierte la intención en una respuesta. Los datos salen siempre de la base de datos.
function armarRespuesta(accion, consulta, alarma = null, extra = {}) {
  const orden = extra.orden === 'precio_desc' ? 'precio_desc' : extra.orden === 'precio_asc' ? 'precio_asc' : '';

  if (accion === 'ordenar_medicamentos') {
    const ordenFinal = orden || 'precio_asc';
    return {
      accion,
      orden: ordenFinal,
      mensaje:
        ordenFinal === 'precio_desc'
          ? 'Listo, ordené los medicamentos con los más caros primero.'
          : 'Listo, ordené los medicamentos del más barato al más caro.',
      resultados: [],
    };
  }

  if (accion === 'crear_alarma') {
    if (!alarma) {
      return {
        accion,
        mensaje: 'No alcancé a entender la hora de la alarma. Por favor, dígame a qué hora la quiere.',
        resultados: [],
        alarma: null,
      };
    }
    const horaTexto = `${String(alarma.hora).padStart(2, '0')}:${String(alarma.minuto).padStart(2, '0')}`;
    return {
      accion,
      mensaje: `Listo, guardé su alarma de ${alarma.nombre} para las ${horaTexto}.`,
      resultados: [],
      alarma,
    };
  }

  if (accion === 'editar_alarma') {
    if (!alarma) {
      return {
        accion,
        mensaje: 'No alcancé a entender el nuevo horario. ¿A qué hora quiere cambiar la alarma?',
        resultados: [],
        alarma: null,
      };
    }
    const horaTexto = `${String(alarma.hora).padStart(2, '0')}:${String(alarma.minuto).padStart(2, '0')}`;
    return {
      accion,
      mensaje: `Listo, cambié el horario a las ${horaTexto}.`,
      resultados: [],
      alarma,
    };
  }

  if (accion === 'eliminar_alarma') {
    return {
      accion,
      mensaje: 'Confirme si quiere borrar esta alarma.',
      resultados: [],
      alarma: alarma || { nombre: '', hora: null, minuto: null },
    };
  }

  if (accion === 'editar_perfil') {
    const perfil = extra.perfil || { campo: 'nombre', nuevoNombre: '' };
    if (perfil.campo === 'foto') {
      return {
        accion,
        mensaje: 'Aquí puede elegir su nueva foto de perfil.',
        resultados: [],
        perfil,
      };
    }
    return {
      accion,
      mensaje: perfil.nuevoNombre
        ? `Listo, cambié su nombre a ${perfil.nuevoNombre}.`
        : 'Aquí puede cambiar su nombre.',
      resultados: [],
      perfil,
    };
  }

  if (accion === 'buscar_medicamento') {
    const ordenFinal = orden || 'precio_asc';
    const resultados = buscarMedicamentos(consulta, { orden: ordenFinal });
    const farmaciaPedida = extra.farmacia ? buscarFarmaciaPorNombre(extra.farmacia) : null;
    let mensaje = 'No encontré ese medicamento. ¿Puede decir el nombre más despacio?';

    if (resultados.length >= 1) {
      const m = resultados[0];
      if (farmaciaPedida) {
        const enFarmacia = m.farmacias.find((f) => f.id === farmaciaPedida.id);
        if (enFarmacia?.disponible) {
          mensaje = `Sí, ${farmaciaPedida.nombre} tiene ${m.nombre} disponible a ${pesos(enFarmacia.precio)} pesos.`;
        } else {
          const alternativa = m.farmacias.find((f) => f.disponible);
          mensaje = alternativa
            ? `${farmaciaPedida.nombre} no tiene ${m.nombre} por ahora, pero sí hay en ${alternativa.nombre} a ${pesos(alternativa.precio)} pesos.`
            : `${farmaciaPedida.nombre} no tiene ${m.nombre} disponible por ahora.`;
        }
      } else {
        const disponibles = m.farmacias.filter((f) => f.disponible);
        if (disponibles.length > 0) {
          const destacada = disponibles[0];
          mensaje =
            ordenFinal === 'precio_desc'
              ? `Encontré ${m.nombre}. La opción más cara es ${destacada.nombre} a ${pesos(destacada.precio)} pesos.`
              : `Encontré ${m.nombre} desde ${pesos(destacada.precio)} pesos en ${destacada.nombre}.`;
        } else {
          mensaje = `Encontré ${m.nombre}, pero por ahora no hay disponible en ninguna farmacia.`;
        }
      }
    }
    return { accion, orden: ordenFinal, farmacia: farmaciaPedida?.nombre || '', mensaje, resultados };
  }

  if (accion === 'ver_tramite') {
    const resultados = buscarTramites(consulta);
    const mensaje = resultados.length
      ? `Para eso le recomiendo: ${resultados[0].nombre}. Le muestro los pasos.`
      : 'No encontré ese trámite. Puedo mostrarle los trámites disponibles.';
    return { accion, mensaje, resultados: resultados.map(({ busqueda, ...r }) => r) };
  }

  return { accion, mensaje: MENSAJES[accion] || MENSAJES.no_entendido, resultados: [] };
}

app.post('/voz/interpretar', async (req, res, next) => {
  try {
    const texto = req.body?.texto;
    if (typeof texto !== 'string' || texto.trim().length === 0 || texto.length > 200) {
      return res.status(400).json({ error: 'Necesito una frase de hasta 200 letras.' });
    }
    const { accion, consulta, farmacia, orden, alarma, perfil } = await interpretar(texto.trim());
    res.json(armarRespuesta(accion, consulta, alarma, { farmacia, orden, perfil }));
  } catch (error) {
    next(error);
  }
});

// La app envía la GRABACIÓN de la voz (WAV o AAC) como cuerpo de la petición.
// POST /voz/audio   Content-Type: audio/wav   (cuerpo: el archivo de audio)
const TIPOS_AUDIO = ['audio/wav', 'audio/x-wav', 'audio/aac'];

app.post('/voz/audio', express.raw({ type: 'audio/*', limit: '2mb' }), async (req, res, next) => {
  try {
    const tipo = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (!TIPOS_AUDIO.includes(tipo)) {
      return res.status(415).json({ error: 'Formato de audio no permitido.' });
    }
    if (!Buffer.isBuffer(req.body) || req.body.length < 1000) {
      return res.status(400).json({ error: 'No recibí audio. Intente de nuevo.' });
    }
    const mime = tipo === 'audio/x-wav' ? 'audio/wav' : tipo;

    let intencion;
    try {
      intencion = await interpretarAudio(req.body, mime);
    } catch (error) {
      console.warn(`No se pudo interpretar el audio: ${error.message}`);
      return res.status(503).json({ error: 'No pude escuchar el audio. Intente de nuevo en un momento.' });
    }
    res.json({
      transcripcion: intencion.transcripcion,
      ...armarRespuesta(intencion.accion, intencion.consulta, intencion.alarma, {
        farmacia: intencion.farmacia,
        orden: intencion.orden,
        perfil: intencion.perfil,
      }),
    });
  } catch (error) {
    next(error);
  }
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
