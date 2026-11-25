import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AudioModule, AudioQuality, IOSOutputFormat, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import type { RecordingOptions } from 'expo-audio';
import * as Speech from 'expo-speech';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  useFonts,
} from '@expo-google-fonts/atkinson-hyperlegible';

// ---------- Dirección del backend ----------
// La app usa el servidor que está en internet (Render), así funciona en cualquier celular.
const SERVIDOR_EN_INTERNET = 'https://proyecto-especialidad-hjpd.onrender.com';
// Poner en true SOLO si estás desarrollando con Expo Go y el backend corriendo en tu computador.
const USAR_SERVIDOR_LOCAL = false;
const IP_RESPALDO = '192.168.100.12'; // solo para el modo local, si no se detecta sola

function obtenerApiUrl(): string {
  if (!USAR_SERVIDOR_LOCAL) return SERVIDOR_EN_INTERNET;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  // Con "expo start --tunnel" el host es un dominio de Expo y no tu computador
  const esIp = !!host && /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  return `http://${esIp ? host : IP_RESPALDO}:3000`;
}
const API_URL = obtenerApiUrl();
console.log('[app] Backend en', API_URL);

type Medicamento = { id: number; nombre: string; presentacion: string; precio: number; disponible: boolean };
type Tramite = { id: number; nombre: string; descripcion: string; pasos: string[] };
type Pantalla = 'inicio' | 'medicamentos' | 'tramites' | 'asistente' | 'error';
type EstadoVoz = 'quieto' | 'preparando' | 'escuchando' | 'procesando';
type RespuestaVoz = {
  transcripcion: string;
  accion: string;
  mensaje: string;
  resultados: (Medicamento | Tramite)[];
};

// Formato de grabación: WAV en iPhone y AAC en Android (ambos los entiende el servidor)
const OPCIONES_GRABACION: RecordingOptions = Platform.select({
  ios: {
    extension: '.wav',
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    android: { outputFormat: 'aac_adts', audioEncoder: 'aac' },
    ios: {
      outputFormat: IOSOutputFormat.LINEARPCM,
      audioQuality: AudioQuality.MAX,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {},
  },
  default: {
    extension: '.aac',
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
    android: { extension: '.aac', outputFormat: 'aac_adts', audioEncoder: 'aac' },
    ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.MEDIUM },
    web: {},
  },
}) as RecordingOptions;
const TIPO_AUDIO = Platform.OS === 'ios' ? 'audio/wav' : 'audio/aac';

// Si un paso se queda esperando más de la cuenta, falla con un mensaje que dice cuál fue
function conLimite<T>(promesa: Promise<T>, ms: number, paso: string): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<T>((_, rechazar) =>
      setTimeout(() => rechazar(new Error(`Se quedó esperando en: ${paso}`)), ms)
    ),
  ]);
}

// ---------- Diseño ----------
const AZUL = '#0B3D91';
const NARANJA = '#B54708';
const CREMA = '#F7F4EE';
const TEXTO = '#14213D';
const GRIS = '#3B4658';
const MARINO = '#0B2A5B';
const FUENTE = { normal: 'AtkinsonHyperlegible_400Regular', negrita: 'AtkinsonHyperlegible_700Bold' };

type NombreIcono = ComponentProps<typeof Ionicons>['name'];
type Variante = 'azul' | 'naranja' | 'blanco' | 'contorno';

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

// Botón grande y de alto contraste, pensado para dedos poco precisos
function Boton(props: {
  texto: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  alto?: number;
  tam?: number;
  compacto?: boolean;
}) {
  const { texto, onPress, variante = 'azul', icono, alto = 88, tam = 30, compacto = false } = props;
  const fondo = variante === 'azul' ? AZUL : variante === 'naranja' ? NARANJA : variante === 'blanco' ? '#FFFFFF' : 'transparent';
  const color = variante === 'blanco' ? MARINO : '#FFFFFF';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.boton,
        { backgroundColor: fondo, minHeight: alto, opacity: pressed ? 0.85 : 1 },
        variante === 'contorno' && { borderWidth: 3, borderColor: '#FFFFFF' },
        compacto && { alignSelf: 'flex-start', paddingHorizontal: 24, borderRadius: 20 },
      ]}
    >
      {icono && <Ionicons name={icono} size={tam + 8} color={color} />}
      <Text style={[estilos.botonTexto, { color, fontSize: tam }]}>{texto}</Text>
    </Pressable>
  );
}

function TarjetaOpcion({ icono, titulo, detalle, onPress }: { icono: NombreIcono; titulo: string; detalle: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={titulo} onPress={onPress} style={({ pressed }) => [estilos.tarjeta, estilos.opcion, pressed && { opacity: 0.85 }]}>
      <View style={estilos.opcionIcono}>
        <Ionicons name={icono} size={38} color={AZUL} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilos.opcionTitulo}>{titulo}</Text>
        <Text style={estilos.opcionDetalle}>{detalle}</Text>
      </View>
    </Pressable>
  );
}

function TarjetaMedicamento({ m }: { m: Medicamento }) {
  return (
    <View style={[estilos.tarjeta, { gap: 6 }]}>
      <Text style={estilos.tarjetaTitulo}>{m.nombre}</Text>
      <Text style={estilos.tarjetaTexto}>{m.presentacion}</Text>
      <View style={estilos.filaEntre}>
        <Text style={estilos.precio}>${m.precio.toLocaleString('es-CL')}</Text>
        <View style={[estilos.chip, { backgroundColor: m.disponible ? '#DFF3E4' : '#FCE4E1' }]}>
          <Ionicons name={m.disponible ? 'checkmark' : 'close'} size={26} color={m.disponible ? '#0B5D2A' : '#9B1C1C'} />
          <Text style={[estilos.chipTexto, { color: m.disponible ? '#0B5D2A' : '#9B1C1C' }]}>{m.disponible ? 'Disponible' : 'No disponible'}</Text>
        </View>
      </View>
    </View>
  );
}

function TarjetaTramite({ t, abierto, onToggle }: { t: Tramite; abierto: boolean; onToggle: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: abierto }}
      onPress={onToggle}
      style={[estilos.tarjeta, { gap: 10 }, abierto && { borderColor: AZUL, borderWidth: 3 }]}
    >
      <View style={estilos.filaEntre}>
        <Text style={[estilos.tarjetaTitulo, { flex: 1 }]}>{t.nombre}</Text>
        <Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={30} color={AZUL} />
      </View>
      {abierto && (
        <>
          <Text style={estilos.tarjetaTexto}>{t.descripcion}</Text>
          {t.pasos.map((paso, i) => (
            <Text key={i} style={estilos.tarjetaTexto}>
              <Text style={{ fontFamily: FUENTE.negrita, color: AZUL }}>{i + 1}. </Text>
              {paso}
            </Text>
          ))}
        </>
      )}
    </Pressable>
  );
}

// Círculo que late mientras se escucha. Si el teléfono tiene "reducir movimiento", queda quieto.
function Anillo({ tam, retraso, quieto }: { tam: number; retraso: number; quieto: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (quieto) return;
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.delay(retraso),
        Animated.timing(v, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    animacion.start();
    return () => animacion.stop();
  }, [quieto, retraso, v]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: tam,
        height: tam,
        borderRadius: tam / 2,
        backgroundColor: '#FFFFFF',
        opacity: quieto ? 0.15 : v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
        transform: [{ scale: quieto ? 1 : v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }],
      }}
    />
  );
}

export default function Inicio() {
  const [fuentesListas, errorFuentes] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [tramites, setTramites] = useState<Tramite[]>([]);
  const [tramiteAbierto, setTramiteAbierto] = useState<number | null>(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState('');
  const [estadoVoz, setEstadoVoz] = useState<EstadoVoz>('quieto');
  const [lento, setLento] = useState(false);
  const [sinMovimiento, setSinMovimiento] = useState(false);
  const [respuesta, setRespuesta] = useState<RespuestaVoz | null>(null);
  const grabador = useAudioRecorder(OPCIONES_GRABACION);

  // El servidor gratuito se duerme si nadie lo usa. Al abrir la app se le avisa para que despierte.
  useEffect(() => {
    fetch(`${API_URL}/salud`).catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled().then(setSinMovimiento).catch(() => {});
  }, []);

  if (!fuentesListas && !errorFuentes) return null; // espera a que cargue la tipografía

  async function abrir(destino: 'medicamentos' | 'tramites') {
    Speech.stop();
    setPantalla(destino);
    setCargando(true);
    setError('');
    try {
      const r = await conLimite(fetch(`${API_URL}/${destino}`), 60000, 'respuesta del servidor');
      if (!r.ok) throw new Error('Respuesta no válida');
      const datos = await r.json();
      if (destino === 'medicamentos') setMedicamentos(datos);
      else setTramites(datos);
    } catch {
      setError('No pude conectarme. Revise que tenga internet e intente de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  function decir(texto: string) {
    Speech.stop();
    Speech.speak(texto, { language: 'es-CL', rate: 0.9 });
  }

  function mostrarError(mensaje: string, tecnico: string) {
    setError(mensaje);
    setDetalle(tecnico);
    setRespuesta(null);
    setPantalla('error');
    setEstadoVoz('quieto');
    decir(mensaje);
  }

  // ---------- Voz: "Hablar" empieza a grabar; "Terminar" envía; "Cancelar" descarta ----------
  async function empezarVoz() {
    if (estadoVoz !== 'quieto') return;
    try {
      setEstadoVoz('preparando');
      setError('');
      setDetalle('');
      Speech.stop();

      console.log('[voz] pidiendo permiso');
      const permiso = await conLimite(AudioModule.requestRecordingPermissionsAsync(), 60000, 'permiso del micrófono');
      if (!permiso.granted) {
        mostrarError('Necesito permiso para usar el micrófono. Puede activarlo en los Ajustes del teléfono.', '');
        return;
      }
      console.log('[voz] configurando el audio');
      await conLimite(setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }), 8000, 'configurar el audio');
      console.log('[voz] preparando el grabador');
      await conLimite(grabador.prepareToRecordAsync(), 8000, 'preparar el grabador');

      grabador.record({ forDuration: 10 }); // se detiene sola a los 10 segundos
      console.log('[voz] grabando');
      setEstadoVoz('escuchando');
    } catch (e) {
      console.log('[voz] ERROR', e);
      mostrarError('No pude usar el micrófono. Intente de nuevo.', e instanceof Error ? e.message : String(e));
    }
  }

  async function cancelarVoz() {
    try {
      await grabador.stop();
    } catch {}
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    setEstadoVoz('quieto');
  }

  async function terminarVoz() {
    if (estadoVoz !== 'escuchando') return;
    let aviso: ReturnType<typeof setTimeout> | undefined;
    try {
      setEstadoVoz('procesando');
      setLento(false);
      aviso = setTimeout(() => setLento(true), 8000);
      console.log('[voz] deteniendo la grabación');
      await conLimite(grabador.stop(), 8000, 'detener la grabación');
      await conLimite(setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }), 8000, 'restablecer el audio');
      const uri = grabador.uri;
      console.log('[voz] archivo:', uri);
      if (!uri) throw new Error('La grabación no generó ningún archivo');

      const archivo = await conLimite(fetch(uri), 8000, 'leer el archivo grabado');
      const audio = await archivo.blob();
      console.log('[voz] enviando', audio.size, 'bytes a', API_URL);
      const r = await conLimite(
        fetch(`${API_URL}/voz/audio`, { method: 'POST', headers: { 'Content-Type': TIPO_AUDIO }, body: audio }),
        60000,
        'respuesta del servidor'
      );
      const datos = await r.json();
      console.log('[voz] respuesta', r.status, JSON.stringify(datos).slice(0, 200));
      if (!r.ok) throw new Error(datos?.error || `El servidor respondió ${r.status}`);

      clearTimeout(aviso);
      setLento(false);
      setRespuesta(datos as RespuestaVoz);
      setPantalla('asistente');
      setEstadoVoz('quieto');
      decir(datos.mensaje);
    } catch (e) {
      clearTimeout(aviso);
      setLento(false);
      console.log('[voz] ERROR', e);
      mostrarError(
        'No pude escuchar bien. Revise que tenga internet e intente de nuevo.',
        e instanceof Error ? e.message : String(e)
      );
    }
  }

  const textoHablar = estadoVoz === 'preparando' ? 'Preparando micrófono...' : 'Hablar';

  // ---------- Escuchando / procesando (pantalla completa) ----------
  if (estadoVoz === 'escuchando' || estadoVoz === 'procesando') {
    const procesando = estadoVoz === 'procesando';
    return (
      <SafeAreaView style={[estilos.pantalla, { backgroundColor: MARINO }]}>
        <View style={[estilos.contenido, { alignItems: 'center', flex: 1 }]}>
          <View style={estilos.centroAnillos}>
            <Anillo tam={290} retraso={0} quieto={sinMovimiento || procesando} />
            <Anillo tam={290} retraso={1100} quieto={sinMovimiento || procesando} />
            <View style={estilos.microfono}>
              <Ionicons name="mic" size={72} color="#FFFFFF" />
            </View>
          </View>
          <Text accessibilityRole="header" style={[estilos.titulo, { color: '#FFFFFF', textAlign: 'center' }]}>
            {procesando ? 'Un momento...' : 'Estoy escuchando...'}
          </Text>
          <Text style={[estilos.subtitulo, { color: '#DCE6F7', textAlign: 'center' }]}>
            {procesando
              ? lento
                ? 'Estoy conectando con el servidor, un momento por favor.'
                : 'Estoy pensando en lo que me pidió.'
              : 'Hable con calma. Cuando termine, toque «Terminar».'}
          </Text>
          {procesando && <ActivityIndicator size="large" color="#FFFFFF" />}
          <View style={{ flex: 1 }} />
          {!procesando && (
            <View style={{ width: '100%', gap: 14 }}>
              <Boton texto="Terminar" variante="blanco" alto={108} tam={36} onPress={terminarVoz} />
              <Boton texto="Cancelar" variante="contorno" alto={72} tam={26} onPress={cancelarVoz} />
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const botonHablar = (texto: string, alto = 88, tam = 32) => (
    <Boton texto={texto} variante="naranja" icono="mic" alto={alto} tam={tam} onPress={empezarVoz} />
  );

  // ---------- Inicio ----------
  if (pantalla === 'inicio') {
    return (
      <SafeAreaView style={estilos.pantalla}>
        <View style={[estilos.contenido, { flex: 1 }]}>
          <Text style={estilos.saludo}>{saludo()}</Text>
          <Text accessibilityRole="header" style={estilos.titulo}>
            ¿Qué necesita hoy?
          </Text>
          <TarjetaOpcion icono="medkit" titulo="Medicamentos" detalle="Busque y revise precios" onPress={() => abrir('medicamentos')} />
          <TarjetaOpcion icono="document-text" titulo="Trámites" detalle="Pensión, salud y más" onPress={() => abrir('tramites')} />
          <View style={{ flex: 1 }} />
          {botonHablar(textoHablar, 116, 38)}
          <Text style={[estilos.subtitulo, { textAlign: 'center', fontSize: 20 }]}>Toque y diga: «quiero comprar losartán»</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---------- Error ----------
  if (pantalla === 'error') {
    return (
      <SafeAreaView style={estilos.pantalla}>
        <View style={[estilos.contenido, { flex: 1, alignItems: 'center' }]}>
          <View style={{ flex: 1 }} />
          <View style={estilos.iconoError}>
            <Ionicons name="alert-circle" size={72} color="#9B1C1C" />
          </View>
          <Text accessibilityRole="header" style={[estilos.titulo, { textAlign: 'center' }]}>
            No pude escuchar bien
          </Text>
          <Text style={[estilos.subtitulo, { textAlign: 'center' }]}>{error}</Text>
          {detalle !== '' && <Text style={estilos.detalle}>Detalle técnico: {detalle}</Text>}
          <View style={{ flex: 1 }} />
          <View style={{ width: '100%', gap: 14 }}>
            {botonHablar('Intentar de nuevo', 104, 34)}
            <Boton texto="Volver al inicio" alto={76} tam={28} onPress={() => { Speech.stop(); setPantalla('inicio'); }} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ---------- Respuesta por voz ----------
  if (pantalla === 'asistente' && respuesta) {
    return (
      <SafeAreaView style={estilos.pantalla}>
        <ScrollView contentContainerStyle={estilos.contenido}>
          <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={() => { Speech.stop(); setPantalla('inicio'); }} />
          {respuesta.transcripcion !== '' && (
            <View style={[estilos.tarjeta, { paddingVertical: 14 }]}>
              <Text style={estilos.tarjetaTexto}>Escuché: «{respuesta.transcripcion}»</Text>
            </View>
          )}
          <View style={estilos.mensaje}>
            <Text accessibilityRole="header" style={estilos.mensajeTexto}>
              {respuesta.mensaje}
            </Text>
            <Boton texto="Escuchar de nuevo" variante="blanco" icono="volume-high" alto={72} tam={26} onPress={() => decir(respuesta.mensaje)} />
          </View>
          {respuesta.accion === 'buscar_medicamento' &&
            (respuesta.resultados as Medicamento[]).map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
          {respuesta.accion === 'ver_tramite' &&
            (respuesta.resultados as Tramite[]).map((t) => (
              <TarjetaTramite key={t.id} t={t} abierto={tramiteAbierto === t.id} onToggle={() => setTramiteAbierto(tramiteAbierto === t.id ? null : t.id)} />
            ))}
        </ScrollView>
        <View style={estilos.pie}>{botonHablar(textoHablar === 'Hablar' ? 'Hablar otra vez' : textoHablar, 96)}</View>
      </SafeAreaView>
    );
  }

  // ---------- Listas: medicamentos y trámites ----------
  const titulo = pantalla === 'medicamentos' ? 'Medicamentos' : 'Trámites';
  return (
    <SafeAreaView style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={() => setPantalla('inicio')} />
        <Text accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Text>
        {cargando && <ActivityIndicator size="large" color={AZUL} />}
        {error !== '' && <Text style={estilos.errorTexto}>{error}</Text>}
        {pantalla === 'medicamentos' && medicamentos.map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
        {pantalla === 'tramites' &&
          tramites.map((t) => (
            <TarjetaTramite key={t.id} t={t} abierto={tramiteAbierto === t.id} onToggle={() => setTramiteAbierto(tramiteAbierto === t.id ? null : t.id)} />
          ))}
      </ScrollView>
      <View style={estilos.pie}>{botonHablar(textoHablar)}</View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: CREMA },
  contenido: { padding: 24, gap: 16 },
  pie: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  saludo: { fontFamily: FUENTE.normal, fontSize: 22, color: GRIS },
  titulo: { fontFamily: FUENTE.negrita, fontSize: 40, lineHeight: 46, color: TEXTO },
  subtitulo: { fontFamily: FUENTE.normal, fontSize: 24, lineHeight: 33, color: GRIS },
  boton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: 24, paddingHorizontal: 16 },
  botonTexto: { fontFamily: FUENTE.negrita, textAlign: 'center' },
  tarjeta: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#C9D3E6', borderRadius: 24, padding: 20 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 132 },
  opcionIcono: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#E4ECFA', alignItems: 'center', justifyContent: 'center' },
  opcionTitulo: { fontFamily: FUENTE.negrita, fontSize: 30, color: TEXTO },
  opcionDetalle: { fontFamily: FUENTE.normal, fontSize: 21, color: GRIS },
  tarjetaTitulo: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: TEXTO },
  tarjetaTexto: { fontFamily: FUENTE.normal, fontSize: 22, lineHeight: 30, color: GRIS },
  precio: { fontFamily: FUENTE.negrita, fontSize: 34, color: TEXTO },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  chipTexto: { fontFamily: FUENTE.negrita, fontSize: 22 },
  mensaje: { backgroundColor: AZUL, borderRadius: 24, padding: 24, gap: 16 },
  mensajeTexto: { fontFamily: FUENTE.negrita, fontSize: 32, lineHeight: 40, color: '#FFFFFF' },
  centroAnillos: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  microfono: { width: 140, height: 140, borderRadius: 70, backgroundColor: NARANJA, alignItems: 'center', justifyContent: 'center' },
  iconoError: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#FCE4E1', alignItems: 'center', justifyContent: 'center' },
  errorTexto: { fontFamily: FUENTE.negrita, fontSize: 24, color: '#9B1C1C' },
  detalle: { fontFamily: FUENTE.normal, fontSize: 14, color: GRIS, textAlign: 'center' },
});
