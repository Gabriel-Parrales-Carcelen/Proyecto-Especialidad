import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Dirección del backend. Si cambia la IP de tu computador, actualízala aquí.
// La ves en la terminal de Expo, en la línea "Metro: exp://IP:8081".
const API_URL = 'http://192.168.1.88:3000';

type Medicamento = { id: number; nombre: string; presentacion: string; precio: number; disponible: boolean };
type Tramite = { id: number; nombre: string; descripcion: string; pasos: string[] };
type Pantalla = 'inicio' | 'medicamentos' | 'tramites';

// Botón grande y de alto contraste, pensado para dedos poco precisos
function BotonGrande({ texto, onPress }: { texto: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onPress={onPress}
      style={({ pressed }) => [estilos.boton, pressed && estilos.botonPresionado]}
    >
      <Text style={estilos.botonTexto}>{texto}</Text>
    </Pressable>
  );
}

export default function Inicio() {
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [tramites, setTramites] = useState<Tramite[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function abrir(destino: 'medicamentos' | 'tramites') {
    setPantalla(destino);
    setCargando(true);
    setError('');
    try {
      const respuesta = await fetch(`${API_URL}/${destino}`);
      if (!respuesta.ok) throw new Error('Respuesta no válida');
      const datos = await respuesta.json();
      if (destino === 'medicamentos') setMedicamentos(datos);
      else setTramites(datos);
    } catch {
      setError('No pude conectarme. Revise que el servidor esté encendido.');
    } finally {
      setCargando(false);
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
            texto="Hablar"
            onPress={() => Alert.alert('Próximamente', 'La voz la conectaremos en el siguiente paso.')}
          />
        </View>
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

        {pantalla === 'medicamentos' &&
          medicamentos.map((m) => (
            <View key={m.id} style={estilos.tarjeta}>
              <Text style={estilos.tarjetaTitulo}>{m.nombre}</Text>
              <Text style={estilos.tarjetaTexto}>{m.presentacion}</Text>
              <Text style={estilos.tarjetaTexto}>Precio: ${m.precio.toLocaleString('es-CL')}</Text>
              <Text style={[estilos.tarjetaEstado, { color: m.disponible ? '#0B6B2E' : '#B00020' }]}>
                {m.disponible ? 'Disponible' : 'No disponible'}
              </Text>
            </View>
          ))}

        {pantalla === 'tramites' &&
          tramites.map((t) => (
            <View key={t.id} style={estilos.tarjeta}>
              <Text style={estilos.tarjetaTitulo}>{t.nombre}</Text>
              <Text style={estilos.tarjetaTexto}>{t.descripcion}</Text>
              {t.pasos.map((paso, i) => (
                <Text key={i} style={estilos.tarjetaTexto}>
                  {i + 1}. {paso}
                </Text>
              ))}
            </View>
          ))}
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
  botonPresionado: { backgroundColor: '#072B66' },
  botonTexto: { fontSize: 30, fontWeight: '700', color: '#FFFFFF' },
  tarjeta: { borderWidth: 3, borderColor: '#0B3D91', borderRadius: 16, padding: 16, gap: 8 },
  tarjetaTitulo: { fontSize: 26, fontWeight: '800', color: '#111111' },
  tarjetaTexto: { fontSize: 22, color: '#111111' },
  tarjetaEstado: { fontSize: 24, fontWeight: '800' },
  error: { fontSize: 24, fontWeight: '700', color: '#B00020' },
});
