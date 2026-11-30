# Asistente Mayores — guía para agentes de IA

Aplicación móvil con asistente de voz para **adultos mayores de 80 años o más**. Permite consultar
medicamentos y acceder a trámites hablando. Es el proyecto final de un Técnico en Informática (AIEP),
desarrollado por una sola persona. Prioriza siempre: **accesibilidad, simplicidad y que no se rompa lo que ya funciona**.

## Arquitectura

```
app/        Expo SDK 58 + React Native 0.88 + React 19 + TypeScript (Expo Router, carpeta src/)
backend/    Node.js 24 + Express 5 + SQLite (node:sqlite), desplegado en Render
Gemini API  Transcribe el audio y clasifica la intención (el modelo se define en variables de entorno)
```

Flujo de voz: la app graba (WAV en iPhone, AAC en Android, máximo 10 s) → `POST /voz/audio` → el servidor
envía el audio a Gemini → Gemini devuelve la transcripción y una acción (`buscar_medicamento`, `ver_tramite`,
`ayuda`, `consulta_medica`, `no_entendido`) → **los datos salen siempre de la base de datos**, nunca de la IA.

Estructura de `app/src/`:

| Carpeta o archivo | Responsabilidad |
|---|---|
| `app/` | Solo rutas: `_layout.tsx` y `index.tsx` (decide qué pantalla mostrar) |
| `pantallas/` | Una pantalla por archivo, solo presentación |
| `componentes/` | Piezas reutilizables (botón, tarjetas, anillo animado) |
| `hooks/` | Lógica: `use-voz`, `use-catalogo`, `use-reducir-movimiento` |
| `voz/` | Formatos de grabación y lectura en voz alta |
| `api.ts`, `config.ts` | Llamadas al servidor y dirección del backend |
| `tema.ts`, `estilos.ts`, `tipos.ts` | Colores y tipografía, estilos compartidos y tipos |

## Reglas de accesibilidad (no negociables)

- Letra de **22 pt o más** en textos principales y botones de **64 pt de alto o más** (los de acción, 88 o más).
- Contraste **WCAG AA como mínimo**. Los estados se escriben en texto, no solo con color (por ejemplo, «Disponible» con ícono).
- Colores y tipografía **solo desde `tema.ts`**. No escribir colores sueltos en las pantallas.
- Tipografía Atkinson Hyperlegible. Textos en español, tratando de «usted», con frases cortas (se leen en voz alta).
- Toda animación debe respetar «reducir movimiento» (`useReducirMovimiento`).
- Un solo objetivo por pantalla. El botón de voz (naranja) siempre en el mismo lugar.

## Reglas de voz y de IA

- La IA **solo clasifica** la intención. Nunca debe inventar stock, precios ni trámites.
- No dar consejos médicos, dosis ni diagnósticos: la acción es `consulta_medica` y se deriva al médico o farmacéutico.
- Todo lo que devuelva la IA se **valida** antes de usarlo (acción dentro de la lista permitida, largo máximo).
- No cambiar `voz/grabacion.ts` sin probar en **iPhone y en Android**: usan formatos distintos.
- Mantener el flujo de error con mensaje claro y lectura en voz alta.

## Reglas del backend y de seguridad

- Consultas SQL **siempre parametrizadas**. Nunca concatenar texto del usuario en el SQL.
- Validar y limitar toda entrada (tipo y largo). En `LIKE`, escapar `%`, `_` y `\`.
- Búsquedas sin tildes ni mayúsculas con `normalizar()`.
- Errores al cliente en español y sin detalles internos (nunca stack traces ni rutas).
- Las claves viven **solo en variables de entorno** (`.env` local, panel de Render). Nunca en el código, en la app ni en Git.
- Solo datos **simulados**: sin datos reales de salud ni integraciones con farmacias, AFP o bancos.
- Conservar los límites de uso (10 consultas de voz y 120 del resto, por minuto y por IP) y la lógica de reintentos y modelo de respaldo de `ia.js`.
- Marco legal: Ley 19.628, modificada por la Ley 21.719 (vigente desde el 1 de diciembre de 2026).

## Estilo de código

- Identificadores y comentarios **en español**, igual que el resto del proyecto.
- Archivos pequeños con una sola responsabilidad. Las pantallas no contienen lógica de red ni de voz: eso va en `hooks/` y `api.ts`.
- Sin código duplicado ni números «mágicos»: usar constantes con nombre.
- No agregar librerías si Expo o React Native ya resuelven lo mismo. Mínimo de dependencias.
- Al entregar cambios: archivos **completos** (no fragmentos) y una lista breve de qué cambió y por qué.

## Expo: no confiar en la memoria

Expo cambia mucho entre versiones. Antes de escribir código que use una API de Expo, EAS o React Native:

1. Revisar la versión de `expo` en `app/package.json` (hoy, SDK 58).
2. Consultar la documentación de esa versión: `https://docs.expo.dev/versions/v58.0.0/`
3. Para cualquier otra cosa, usar el índice `https://docs.expo.dev/llms.txt` y seguir sus enlaces. No responder de memoria.

## Comandos (se usa npm)

Desde `app/`:

```bash
npx expo install <paquete>   # SIEMPRE en vez de npm install: elige la versión compatible con el SDK
npx expo start -c            # servidor de desarrollo (con caché limpia)
npx tsc --noEmit             # revisar tipos: debe terminar sin errores
npx expo-doctor              # diagnóstico de dependencias y configuración
npx expo install --check     # ver paquetes desactualizados
```

Desde `backend/`:

```bash
npm start                    # servidor en http://localhost:3000  (comprobar /salud)
```

Compilar el APK (desde `app/`): `npx eas-cli build --platform android --profile preview`.

## Antes de dar una tarea por terminada

1. `npx tsc --noEmit` sin errores en `app/`.
2. Probar en Expo Go: inicio, medicamentos, trámites, una consulta de voz, cancelar y un error (sin internet).
3. Confirmar que `USAR_SERVIDOR_LOCAL` está en `false` en `app/src/config.ts` antes de compilar.
4. Revisar que no se suban `.env` ni `datos.db` (están en `.gitignore`).

## Reglas de Expo

- Si no existen las carpetas `ios/` y `android/`, se generan solas (Continuous Native Generation). No crearlas ni editarlas a mano: configurar lo nativo en `app.json` y plugins.
- Expo Go solo incluye sus módulos nativos. Una librería con código nativo nuevo exige una *development build*.
- Preferir los módulos recomendados de Expo antes que librerías de terceros.
