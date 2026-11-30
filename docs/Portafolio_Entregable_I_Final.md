# ENTREGABLE PARTE I — VERSIÓN FINAL (PORTAFOLIO)

| Campo | Detalle |
|---|---|
| **ESCUELA** | Construcción e Ingeniería |
| **CARRERA** | Ingeniería en Informática *(Portada) / Técnico en Programación y Análisis de Sistemas* |
| **SECCIÓN** | 16093 |
| **NOMBRE DEL DESAFÍO** | Inclusión Digital para la Tercera Edad mediante Interfaz Asistida por Voz - App Tercera Edad |
| **INTEGRANTES DEL EQUIPO** | Gabriel Francisco Parrales Carcelen |

---

## AVANCE 1

### Diagnóstico

El acelerado avance de la digitalización de trámites y servicios en la sociedad actual ha provocado una brecha digital significativa en la población de adultos mayores de 80 años o más. Muchos trámites esenciales, como la gestión de pensiones en AFP, consultas en ChileAtiende o la verificación de precios y disponibilidad de medicamentos en farmacias, migraron hacia plataformas digitales. Sin embargo, la gran mayoría de estas aplicaciones y sitios web presentan interfaces complejas, tipografía reducida y menús poco intuitivos que restringen la autonomía de las personas mayores. El principal desafío es la falta de accesibilidad y adaptación técnica a las limitaciones cognitivas, sensoriales y motrices propias de esta etapa de la vida, además de la dificultad para recordar horarios de medicamentos y navegar por configuraciones complejas del teléfono.

Desde el perfil de egreso de la carrera, este desafío se aborda aplicando competencias clave en desarrollo de software móvil, procesamiento de lenguaje natural, diseño de interfaces de usuario adaptadas (UI/UX accesible) e integración de arquitecturas en la nube para el consumo de APIs. Específicamente, se despliegan herramientas de desarrollo móvil multiplataforma (**Expo SDK 58, React Native y TypeScript**) combinadas con un backend en **Node.js, Express y SQLite** desplegado en **Render**, junto con reconocimiento de voz y clasificación de intenciones mediante **Inteligencia Artificial Generativa (Gemini API)** y síntesis de voz local (**Text-to-Speech**).

El entorno actual se caracteriza por una población progresivamente envejecida que requiere realizar gestiones cotidianas de forma independiente. Los beneficiarios directos son adultos mayores de 80 años o más, con un nivel de alfabetización digital generalmente bajo, deterioro visual y auditivo de leve a moderado, motricidad fina reducida y mayor dificultad para recordar secuencias de pasos en pantallas complejas, lo que hace de la voz una vía de interacción especialmente adecuada para este grupo. Los beneficiarios indirectos incluyen a sus cuidadores y familiares, quienes sufren la sobrecarga de realizar dichas gestiones por ellos.

En relación con el marco normativo vigente, el proyecto se enmarca dentro de la **Ley N° 19.628** sobre protección de la vida privada, modificada por la **Ley N° 21.719** (vigente desde el 1 de diciembre de 2026), resguardando que datos personales como nombre, edad, foto de perfil y alarmas se almacenen únicamente en el teléfono del usuario y que no se envíen datos reales de salud a servicios externos. Asimismo, el diseño sigue los criterios de la norma **WCAG 2.1 nivel AA** (tipografía Atkinson Hyperlegible desde 22 pt, botones de al menos 64 px, alto contraste, estados escritos además del color y respeto por la preferencia «reducir movimiento»).

El proyecto propone una solución sostenible e innovadora: una aplicación móvil híbrida asistida por voz que, además de conservar una interfaz táctil simple de alto contraste, permite consultar precios y stock de medicamentos en tres farmacias simuladas (**Doctora Sima**, **Farmacia CruzRoja** y **Farmacias Ahumados**) con ordenamiento por precio, revisar trámites paso a paso, programar y editar **alarmas de medicamentos** con notificaciones locales, y gestionar perfil, notificaciones y ayuda por voz o tacto.

**Datos de respaldo:** El Censo 2024 registra 3.665.028 personas de 60 años o más (19,8% de la población), de las cuales 593.010 tienen 80 años o más (INE y SENAMA, 2026); en este último tramo, el 53,5% presenta algún tipo de discapacidad (Universidad del Desarrollo, 2025). Según la VI Encuesta de Calidad de Vida en la Vejez 2022, el 66% de los mayores de 80 años tiene celular, pero solo el 27% usa activamente un smartphone (frente al 82% entre los 60 y 69 años) y los trámites por internet no superan el 5% (UC–Caja Los Andes, 2023). Además, el **67,3%** de este grupo no tenía internet en el hogar y calificaba su habilidad para usar internet con nota **1,7** en una escala de 1 a 7 (Rojas, 2020). Es decir, muchos tienen celular, pero no las herramientas adecuadas para usarlo en gestiones esenciales.

---

### Fundamentación del proyecto

La ejecución de este proyecto es fundamental porque aborda directamente la exclusión digital que sufren diariamente los adultos mayores de 80 años o más en un entorno cada vez más automatizado. La falta de accesibilidad en las aplicaciones actuales afecta de manera negativa la autonomía, la autoestima y la calidad de vida de estas personas, obligándolas a depender de terceros para tareas cotidianas como consultar su pensión, comparar el precio de un medicamento o recordar a qué hora tomar sus remedios. Entre los mayores de 80 años la realización de trámites por internet no supera el 5% (UC–Caja Los Andes, 2023), y depender de otras personas es la principal preocupación de las personas mayores, con un 60% que se declara muy preocupado (ALGEC, 2023).

Desarrollar una aplicación móvil asistida por voz, con lectura en voz alta y diseño de alto contraste, representa una solución inclusiva e innovadora. La voz es la forma más natural e intuitiva de comunicación humana; transformar la navegación compleja en órdenes simples (*«Dime si Doctora Sima tiene paracetamol»*, *«Pon una alarma de Paracetamol a las cuatro y media de la tarde»* o *«Necesito ayuda para usar la app»*) permite reducir las barreras motrices, visuales y cognitivas. Este proyecto tiene un alto valor social y tecnológico: promueve la equidad digital y la independencia en salud y previsión, y demuestra cómo las competencias técnicas de la especialidad y la Inteligencia Artificial pueden ponerse al servicio de la comunidad.

---

## AVANCE 2

### Definición y delimitación del desafío

El desafío consiste en resolver la brecha de accesibilidad digital que impide a los adultos mayores de 80 años o más realizar gestiones cotidianas de salud y previsión de manera independiente desde su teléfono.

El proyecto abarca desde el diagnóstico, diseño UI/UX accesible y arquitectura cliente-servidor, hasta la construcción y despliegue de un prototipo funcional (**MVP**) en plataforma móvil. La aplicación final incluye:

1. Registro inicial local (nombre y edad) con saludo personalizado según la hora.
2. Asistente conversacional por voz (grabación, transcripción e interpretación de intenciones con IA, más lectura en voz alta).
3. Consulta de medicamentos con precios y disponibilidad en tres farmacias simuladas (**Doctora Sima**, **Farmacia CruzRoja** y **Farmacias Ahumados**), con filtro de ordenamiento táctil y por voz.
4. Acceso guiado paso a paso a trámites frecuentes (AFP, ChileAtiende, Fonasa, ClaveÚnica y farmacia de turno).
5. Gestión de alarmas de medicamentos con notificaciones locales programables, editable de forma táctil y por voz (creación, cambio de horario y borrado con confirmación).
6. Menú desplegable accesible con Perfil (nombre y foto), Notificaciones, Ayuda interactiva, Soporte y Términos y condiciones.

Como límite del proyecto, no se integra mediante APIs oficiales ni transaccionales con bancos, AFPs ni cadenas de farmacias reales por razones legales, de seguridad y presupuesto; todos los datos de farmacias, precios y stock son simulados y no se realizan pagos ni trámites legales definitivos dentro de la app.

---

### Objetivos del Proyecto

- **Objetivo General:** Desarrollar un prototipo funcional de aplicación móvil asistida por voz, orientada a adultos mayores de 80 años o más, que permita consultar medicamentos por farmacia, acceder a trámites guiados y gestionar alarmas de medicinas de forma accesible en un plazo de 2 meses.
- **Objetivo Específico 1:** Diseñar e implementar un módulo de interacción por voz (grabación, transcripción e interpretación con IA en backend Node.js/Gemini y lectura en voz alta) con un tiempo de respuesta habitual menor a 3 segundos (con servidor activo) y una precisión de reconocimiento de al menos 85% en pruebas de usabilidad.
- **Objetivo Específico 2:** Construir una interfaz móvil híbrida accesible (norma WCAG 2.1 AA) que integre los flujos principales de medicamentos con comparador de farmacias, trámites guiados, alarmas con notificaciones locales y menú de perfil, ayuda y soporte antes del cierre del semestre académico.

---

### Impacto Esperado del Proyecto

El proyecto busca generar un impacto cuantitativo y cualitativo directo en la autonomía de las personas adultas mayores de 80 años o más al interactuar con su teléfono, medido en pruebas de usabilidad con entre 5 y 8 voluntarios de este rango etario.

- **Resultado 1 (Mayor autonomía en gestiones y recordatorios):** Se espera que los participantes completen sin ayuda los flujos principales (consulta de medicamentos y farmacias, revisión de trámites y creación/gestión de alarmas). *Indicadores:* tasa de éxito ≥ 80% sin asistencia externa; tiempo promedio por tarea ≤ 3 minutos; promedio ≤ 1 error o solicitud de ayuda por tarea.
- **Resultado 2 (Interacción por voz efectiva):** Se espera que el asistente comprenda solicitudes cotidianas en español de Chile con habla pausada. *Indicadores:* precisión ≥ 85% en una lista de frases predefinidas; tiempo de respuesta < 3 segundos con el servidor activo.
- **Resultado 3 (Usabilidad y satisfacción percibida):** *Indicadores:* puntaje ≥ 68 en la escala SUS aplicada oralmente y ≥ 80% de disposición a volver a usar la aplicación.
- **Impacto cualitativo:** Menor sobrecarga para familiares y cuidadores, y mayor confianza e independencia de la persona mayor para consultar sus remedios, trámites y horarios de medicación.

---

### Producto Esperado del Proyecto

El producto final consiste en un prototipo funcional de aplicación móvil (Android/iOS en Expo Go y APK compilado para Android) junto con su servidor backend en la nube (Node.js + SQLite en Render). La app integra una interfaz táctil simplificada de alto contraste (tipografía Atkinson Hyperlegible, botones amplios y acento naranjo para voz y alarmas) con un asistente conversacional por voz que permite buscar medicamentos y comparar precios en tres farmacias simuladas, consultar trámites paso a paso, programar y editar alarmas con notificaciones locales, y configurar perfil, notificaciones y ayuda.

---

## AVANCE 3

### Recursos y presupuesto para el Proyecto

| Recursos | Cantidad | Costo Unitario | Costo Final |
|---|---:|---:|---:|
| **Recursos Humanos:** | | | |
| Estudiante a cargo del proyecto (analista, diseñador, desarrollador y tester) | 2 meses | $800.000 | $1.600.000 |
| Adultos mayores voluntarios de 80 años o más para pruebas de usabilidad | 5 | $0 | $0 |
| **Recursos Materiales:** | | | |
| Impresiones y papelería (consentimientos, encuestas y pautas de observación) | 1 | $0 | $0 |
| **Recursos Financieros:** | | | |
| Transporte para sesiones de entrevistas y pruebas con usuarios (8 pasajes) | 8 | $290 | $2.320 |
| Imprevistos (contingencia) | 1 | $10.000 | $10.000 |
| **Recursos Tecnológicos:** | | | |
| Computador personal del estudiante (recurso propio) | 1 | $0 | $0 |
| Software de desarrollo y emuladores (VS Code, Expo / React Native / TypeScript, Node.js, Android Studio / BlueStacks, GitHub; gratuitos) | 1 | $0 | $0 |
| Servicios de voz, notificaciones e IA generativa (Gemini API y Render en capa gratuita) | 1 | $0 | $0 |
| Celular personal iOS | 1 | $0 | $0 |
| Celular personal Android | 1 | $0 | $0 |
| Conexión a internet fija domiciliaria | 2 meses | $13.000 | $26.000 |
| **Total** | | | **$1.638.320** |

---

### Carta Gantt del Proyecto

*(Adjuntar la misma imagen/planilla Excel «Anexo Carta Gantt» de Oct–Dic).*

---

### Organización del Proyecto

| Actividad | Responsable | Rol o función |
|---|---|---|
| 1. Planificación de recursos y organización: planificar recursos, presupuesto, cronograma y distribución de tareas. | Gabriel Parrales | Gestor del proyecto. |
| 2. Análisis de requerimientos: definir alcance y objetivos, aplicar encuestas a adultos mayores y levantar requerimientos funcionales y no funcionales. | Gabriel Parrales | Analista de sistemas. |
| 3. Diseño UI/UX accesible y prototipo de pantallas: diseño de pantallas de alto contraste, letra grande y flujo accesible. | Gabriel Parrales | Diseñador UI/UX. |
| 4. Desarrollo Backend: construcción de la API en Node.js/Express, base de datos SQLite, seguridad y clasificación con Gemini. | Gabriel Parrales | Desarrollador backend. |
| 5. Desarrollo Frontend: programación de la app móvil en Expo/React Native/TypeScript, voz, alarmas y menú accesible. | Gabriel Parrales | Desarrollador frontend y móvil. |
| 6. Pruebas técnicas y de usabilidad: ejecutar pruebas técnicas y de usabilidad con adultos mayores y registrar mejoras. | Gabriel Parrales | Tester (QA). |
| 7. Despliegue y mantenimiento: desplegar backend en Render, compilar APK en EAS, corregir fallas y dar soporte. | Gabriel Parrales | Responsable de despliegue y soporte. |

---

### Elevator Pitch

Soy Gabriel Parrales, estudiante de la carrera **Técnico en Programación y Análisis de Sistemas** de la Escuela de Construcción e Ingeniería. Busco ayudar a adultos mayores de 80 años o más y a sus familias a realizar gestiones cotidianas sin depender de otras personas, debido a que el **67,3%** de este grupo no posee internet en el hogar y tiene una calificación de **1,7** en una escala del 1 al 7 al momento de usar internet; es decir, muchos tienen celular, pero no herramientas adaptadas para usarlo en gestiones esenciales.

Para ello desarrollé una aplicación móvil simple y de alto contraste, con un asistente de voz que escucha, responde y guía paso a paso. A través de este prototipo pueden consultar medicamentos comparando precios entre farmacias simuladas, acceder a trámites importantes como AFP y ChileAtiende, programar alarmas para sus remedios con notificaciones y configurar su perfil o pedir ayuda con solo hablar. De esta forma, la aplicación acerca la tecnología de manera útil y funcional a su vida diaria. Si quieres apoyar o conocer esta propuesta, puedes ponerte en contacto conmigo mediante este QR.
