import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AudioModule, AudioQuality, IOSOutputFormat, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import type { RecordingOptions } from 'expo-audio';
import * as Speech from 'expo-speech';
import Constants from 'expo-constants';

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
type Pantalla = 'inicio' | 'medicamentos' | 'tramites' | 'asistente';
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

// Botón grande y de alto contraste, pensado para dedos poco precisos
function BotonGrande({ texto, onPress, peligro = false }: { texto: string; onPress: () => void; peligro?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onPress={onPress}
      style={({ pressed }) => [estilos.boton, peligro && estilos.botonPeligro, pressed && estilos.botonPresionado]}
    >
      <Text style={estilos.botonTexto}>{texto}</Text>
    </Pressable>
  );
}

function TarjetaMedicamento({ m }: { m: Medicamento }) {
  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.tarjetaTitulo}>{m.nombre}</Text>
      <Text style={estilos.tarjetaTexto}>{m.presentacion}</Text>
      <Text style={estilos.tarjetaTexto}>Precio: ${m.precio.toLocaleString('es-CL')}</Text>
      <Text style={[estilos.tarjetaEstado, { color: m.disponible ? '#0B6B2E' : '#B00020' }]}>
        {m.disponible ? 'Disponible' : 'No disponible'}
      </Text>
    </View>
  );
}

function TarjetaTramite({ t }: { t: Tramite }) {
  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.tarjetaTitulo}>{t.nombre}</Text>
      <Text style={estilos.tarjetaTexto}>{t.descripcion}</Text>
      {t.pasos.map((paso, i) => (
        <Text key={i} style={estilos.tarjetaTexto}>
          {i + 1}. {paso}
        </Text>
      ))}
    </View>
  );
}

export default function Inicio() {
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [tramites, setTramites] = useState<Tramite[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState('');
  const [estadoVoz, setEstadoVoz] = useState<EstadoVoz>('quieto');
  const [lento, setLento] = useState(false);
  const [respuesta, setRespuesta] = useState<RespuestaVoz | null>(null);
  const grabador = useAudioRecorder(OPCIONES_GRABACION);

  // El servidor gratuito se duerme si nadie lo usa. Al abrir la app se le avisa para que despierte.
  useEffect(() => {
    fetch(`${API_URL}/salud`).catch(() => {});
  }, []);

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
      setError('No pude conectarme. Revise que el servidor esté encendido.');
    } finally {
      setCargando(false);
    }
  }

  function decir(texto: string) {
    Speech.stop();
    Speech.speak(texto, { language: 'es-CL', rate: 0.9 });
  }

  // ---------- Voz: primer toque empieza a grabar, segundo toque termina ----------
  async function alternarVoz() {
    let aviso: ReturnType<typeof setTimeout> | undefined;
    if (estadoVoz === 'procesando' || estadoVoz === 'preparando') return;
    try {
      if (estadoVoz === 'quieto') {
        setEstadoVoz('preparando');
        setError('');
        setDetalle('');
        Speech.stop();

        console.log('[voz] pidiendo permiso');
        const permiso = await conLimite(AudioModule.requestRecordingPermissionsAsync(), 60000, 'permiso del micrófono');
        if (!permiso.granted) {
          setError('Necesito permiso para usar el micrófono. Puede activarlo en los Ajustes del teléfono.');
          setRespuesta(null);
          setPantalla('asistente');
          setEstadoVoz('quieto');
          return;
        }

        console.log('[voz] configurando el audio');
        await conLimite(setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }), 8000, 'configurar el audio');

        console.log('[voz] preparando el grabador');
        await conLimite(grabador.prepareToRecordAsync(), 8000, 'preparar el grabador');

        grabador.record({ forDuration: 10 }); // se detiene sola a los 10 segundos
        console.log('[voz] grabando');
        setEstadoVoz('escuchando');
        return;
      }

      // estadoVoz === 'escuchando'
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
        fetch(`${API_URL}/voz/audio`, {
          method: 'POST',
          headers: { 'Content-Type': TIPO_AUDIO },
          body: audio,
        }),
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
      const mensaje = 'No pude escuchar bien. Revise que el servidor esté encendido e intente de nuevo.';
      setError(mensaje);
      setDetalle(e instanceof Error ? e.message : String(e));
      setRespuesta(null);
      setPantalla('asistente');
      setEstadoVoz('quieto');
      decir(mensaje);
    }
  }

  // ---------- Pantalla de inicio ----------
  if (pantalla === 'inicio') {
    return (
      <SafeAreaView style={estilos.pantalla}>
        <View style={estilos.contenido}>
          <Text accessibilityRole="header" style={estilos.titulo}>
            ¿Qué necesita hoy?
          </Text>
          <BotonGrande texto="Medicamentos" onPress={() => abrir('medicamentos')} />
          <BotonGrande texto="Trámites" onPress={() => abrir('tramites')} />
          <BotonGrande
            texto={
              estadoVoz === 'quieto'
                ? 'Hablar'
                : estadoVoz === 'preparando'
                  ? 'Preparando micrófono...'
                  : estadoVoz === 'escuchando'
                    ? 'Estoy escuchando... toque para terminar'
                    : 'Procesando...'
            }
            peligro={estadoVoz === 'escuchando'}
            onPress={alternarVoz}
          />
          {(estadoVoz === 'procesando' || estadoVoz === 'preparando') && <ActivityIndicator size="large" color="#0B3D91" />}
          {estadoVoz === 'procesando' && lento && (
            <Text style={estilos.tarjetaTexto}>Estoy conectando con el servidor, un momento por favor...</Text>
          )}
          {error !== '' && <Text style={estilos.error}>{error}</Text>}
        </View>
      </SafeAreaView>
    );
  }

  // ---------- Pantalla del asistente de voz ----------
  if (pantalla === 'asistente') {
    return (
      <SafeAreaView style={estilos.pantalla}>
        <ScrollView contentContainerStyle={estilos.contenido}>
          <BotonGrande
            texto="Volver"
            onPress={() => {
              Speech.stop();
              setPantalla('inicio');
            }}
          />
          {respuesta ? (
            <>
              {respuesta.transcripcion !== '' && (
                <Text style={estilos.tarjetaTexto}>Escuché: «{respuesta.transcripcion}»</Text>
              )}
              <Text accessibilityRole="header" style={estilos.titulo}>
                {respuesta.mensaje}
              </Text>
              <BotonGrande texto="Escuchar de nuevo" onPress={() => decir(respuesta.mensaje)} />
              {respuesta.accion === 'buscar_medicamento' &&
                (respuesta.resultados as Medicamento[]).map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
              {respuesta.accion === 'ver_tramite' &&
                (respuesta.resultados as Tramite[]).map((t) => <TarjetaTramite key={t.id} t={t} />)}
            </>
          ) : (
            <>
              <Text style={estilos.error}>{error}</Text>
              {detalle !== '' && <Text style={estilos.detalle}>Detalle técnico: {detalle}</Text>}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Pantallas de lista ----------
  const titulo = pantalla === 'medicamentos' ? 'Medicamentos' : 'Trámites';

  return (
    <SafeAreaView style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <BotonGrande texto="Volver" onPress={() => setPantalla('inicio')} />
        <Text accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Text>

        {cargando && <ActivityIndicator size="large" color="#0B3D91" />}
        {error !== '' && <Text style={estilos.error}>{error}</Text>}

        {pantalla === 'medicamentos' && medicamentos.map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
        {pantalla === 'tramites' && tramites.map((t) => <TarjetaTramite key={t.id} t={t} />)}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#FFFFFF' },
  contenido: { padding: 20, gap: 20 },
  titulo: { fontSize: 34, fontWeight: '800', color: '#111111' },
  boton: {
    minHeight: 96,
    backgroundColor: '#0B3D91',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  botonPeligro: { backgroundColor: '#B00020' },
  botonPresionado: { opacity: 0.8 },
  botonTexto: { fontSize: 30, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  tarjeta: { borderWidth: 3, borderColor: '#0B3D91', borderRadius: 16, padding: 16, gap: 8 },
  tarjetaTitulo: { fontSize: 26, fontWeight: '800', color: '#111111' },
  tarjetaTexto: { fontSize: 22, color: '#111111' },
  tarjetaEstado: { fontSize: 24, fontWeight: '800' },
  error: { fontSize: 24, fontWeight: '700', color: '#B00020' },
  detalle: { fontSize: 16, color: '#444444' },
});
