# Asistente Mayores

Aplicación móvil con asistente de voz para **adultos mayores de 80 años o más**. Permite consultar
medicamentos por farmacia, acceder a trámites y programar alarmas de medicinas hablando, sin depender
de otra persona. Proyecto final de la carrera **Técnico en Programación y Análisis de Sistemas** (AIEP).

> **Estado:** prototipo funcional (MVP). Las farmacias (**Doctora Sima**, **Farmacia CruzRoja** y
> **Farmacias Ahumados**), sus precios y el stock son **datos simulados**, y no hay integración real con
> farmacias, AFP ni servicios del Estado.

## Qué hace

- **Bienvenida personalizada:** al abrir la app por primera vez pide nombre y edad (guardados solo en el
  teléfono) para saludar según la hora del día (*«Buenas tardes, María»*).
- **Voz:** el usuario toca **Hablar**, dice lo que necesita y la app responde en pantalla y en voz alta.
  Permite:
  - Buscar medicamentos y consultar disponibilidad en una farmacia (*«Dime si Doctora Sima tiene paracetamol»*).
  - Ordenar precios por voz (*«Pon las más caras primero»*, *«Ordénalas de la más barata a la más cara»*).
  - Crear, cambiar de horario y borrar alarmas con confirmación (*«Pon una alarma de Paracetamol a las cuatro y media de la tarde, solo los días lunes y miércoles»*, *«Cambia la alarma de Paracetamol a las cinco de la tarde»*, *«Borra la alarma de Paracetamol»*).
  - Cambiar nombre o foto de perfil (*«Quiero cambiar mi nombre»*, *«Quiero cambiar mi foto de perfil»*).
  - Ir directo a la ayuda (*«Necesito ayuda para usar la app»*).
- **Medicamentos y farmacias:** muestra precios y disponibilidad (`Disponible` / `Agotado`) en tres
  farmacias simuladas, con filtro para ordenar de la más barata a la más cara o viceversa.
- **Trámites:** accesos guiados (pensión y AFP, beneficios del Estado, Fonasa, ClaveÚnica, farmacia de turno)
  con pasos numerados.
- **Alarmas de medicamentos:** recordatorios locales con nombre, horario, días de la semana y notificación
  programada (*«Son las HH:MM, debe tomar su medicamento»*), con diseño destacado en naranjo y opciones
  para crear, editar, pausar o borrar.
- **Menú desplegable:** acceso desde la esquina superior derecha a **Perfil** (editar nombre y foto desde
  galería o cámara), **Notificaciones** (permiso del dispositivo e interruptor deslizante), **Ayuda**
  (preguntas frecuentes con pasos y ejemplos de voz), **Soporte** (guía rápida y contacto directo) y
  **Términos y condiciones**.
- **Accesibilidad:** letra grande (Atkinson Hyperlegible, mínimo 22 pt en textos principales), botones de
  al menos 64 px (88 px o más en acciones principales), contraste alto, estados escritos además del color
  y animaciones que respetan «reducir movimiento».

## Cómo funciona

```
Celular (app Expo)                      Servidor (Node.js en Render)                Gemini
┌────────────────────┐   audio (WAV/AAC)   ┌───────────────────────────┐  audio  ┌──────────┐
│ Graba la voz       │ ─────────────────▶ │ POST /voz/audio           │ ──────▶ │ Transcribe│
│ Lee la respuesta   │ ◀───────────────── │ Valida, clasifica la      │ ◀────── │ y clasifica│
│ en voz alta        │   JSON             │ intención y busca en la   │  JSON   │ la intención│
└────────────────────┘                    │ base de datos (SQLite)    │         └──────────┘
                                          └───────────────────────────┘
```

La IA **solo clasifica** lo que pidió la persona. Los datos (precios, farmacias, stock, trámites) salen
siempre de la base de datos, nunca de la IA.

## Estructura del repositorio

```
backend/                API en Node.js (Express + SQLite)
  server.js             rutas y límites de uso
  ia.js                 comunicación con Gemini (reintentos y modelo de respaldo)
  db.js                 tablas (medicamentos, farmacias, precios, trámites) y búsquedas
app/                    aplicación móvil (Expo + React Native + TypeScript)
  src/app/              pantalla principal y layout
  src/pantallas/        registro, inicio, catálogo, alarmas, perfil, notificaciones, ayuda, info,
                        respuesta, escuchando y error
  src/componentes/      botón, tarjetas, menú desplegable, marco y anillo animado
  src/hooks/            voz, catálogo, perfil, alarmas y «reducir movimiento»
  src/voz/              formatos de grabación y lectura en voz alta
  src/almacenamiento.ts lectura y escritura local en el dispositivo
  src/config.ts         dirección del servidor y constantes de validación
docs/                   entregables, carta Gantt y material del proyecto
```

## Requisitos

- Node.js 22.13 o superior (se usa el SQLite incluido en Node) — en Render se usa la 24.
- Una clave de la API de Gemini (Google AI Studio).
- Para probar la app: **Expo Go** en el celular, o un APK compilado.

## Cómo ejecutarlo

**Backend**

```bash
cd backend
npm install
cp .env.example .env     # en Windows: copy .env.example .env  (y completa la clave)
npm start
```

Variables de entorno (`backend/.env`, nunca se sube a GitHub):

| Variable | Descripción |
|---|---|
| `GEMINI_API_KEY` | Clave de la API de Gemini |
| `GEMINI_MODEL` | Modelo principal (por ejemplo `gemini-3.5-flash-lite`) |
| `GEMINI_MODEL_RESPALDO` | Modelo que se usa si el principal está saturado (opcional) |
| `IA_PROVEEDOR` | `gemini` o `simulado` (el modo simulado no usa internet, pero no entiende audio) |
| `PORT` | Puerto del servidor (por defecto 3000; en Render lo asigna la plataforma) |

Para comprobar que funciona: `http://localhost:3000/salud` debe responder `{"estado":"ok"}`.

**App**

```bash
cd app
npm install
npx expo start
```

Escanea el QR con Expo Go. Por defecto la app usa el servidor de internet; para usar el de tu computador,
cambia `USAR_SERVIDOR_LOCAL` a `true` en `app/src/config.ts`.

## API del servidor

| Ruta | Descripción |
|---|---|
| `GET /salud` | Comprueba que el servidor está activo |
| `GET /medicamentos?busqueda=texto&orden=precio_asc` | Busca medicamentos con precios por farmacia (`precio_asc` o `precio_desc`) |
| `GET /tramites` | Lista de trámites con sus pasos |
| `POST /voz/audio` | Recibe una grabación (`audio/wav` o `audio/aac`) y devuelve la respuesta del asistente |
| `POST /voz/interpretar` | Igual, pero con texto: `{"texto": "quiero losartán"}`. Sirve para pruebas sin micrófono |

Límite de uso: 10 consultas de voz por minuto y 120 del resto, por IP.

## Servidor en internet (Render)

Servicio web gratuito conectado a este repositorio: *Root Directory* `backend`, *Build Command* `npm install`,
*Start Command* `npm start`, y las variables de entorno de la tabla anterior más `NODE_VERSION=24`.
El plan gratuito se duerme tras 15 minutos sin uso, así que la primera consulta puede tardar hasta un minuto;
la app avisa al servidor apenas se abre para que despierte.

## Generar el APK (Android)

```bash
cd app
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

El perfil `preview` genera un `.apk` instalable directamente. Antes de compilar, comprueba que
`USAR_SERVIDOR_LOCAL` esté en `false`.

## Seguridad y privacidad

- La clave de Gemini vive solo en el servidor; nunca va dentro de la app ni en el repositorio.
- Los datos personales (nombre, edad, foto de perfil y alarmas) se guardan únicamente en el dispositivo.
- Las consultas a la base de datos son parametrizadas y toda entrada se valida y limita.
- La grabación de voz se envía a un servicio externo (Gemini) para transcribirla: las personas que
  participen en las pruebas deben dar su consentimiento informado. En el nivel gratuito de Gemini, Google
  puede usar los datos para mejorar sus productos, por lo que no deben enviarse datos reales de salud.
- Marco legal considerado: Ley 19.628, modificada por la Ley 21.719 (vigente desde el 1 de diciembre de 2026).

## Limitaciones conocidas

- Datos de medicamentos y farmacias simulados; los pasos de los trámites son una guía general.
- El audio se procesa en el servidor, por lo que se necesita internet.
- Las pruebas de usabilidad con adultos mayores de 80 años o más están en curso.
- La app compilada solo está disponible para Android.

## Autor

Gabriel Parrales Carcelen — Técnico en Programación y Análisis de Sistemas, AIEP.
