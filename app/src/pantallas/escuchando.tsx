import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Anillo } from '@/componentes/anillo';
import { Boton } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES } from '@/tema';

type Props = {
  procesando: boolean; // false = grabando; true = enviando y esperando respuesta
  lento: boolean;
  sinMovimiento: boolean;
  onTerminar: () => void;
  onCancelar: () => void;
};

// Pantalla completa mientras se graba y se procesa la voz
export function PantallaEscuchando({ procesando, lento, sinMovimiento, onTerminar, onCancelar }: Props) {
  const quieto = sinMovimiento || procesando;
  const mensaje = !procesando
    ? 'Hable con calma. Cuando termine, toque «Terminar».'
    : lento
      ? 'Estoy conectando con el servidor, un momento por favor.'
      : 'Estoy pensando en lo que me pidió.';

  return (
    <SafeAreaView style={[base.pantalla, { backgroundColor: COLORES.azulOscuro }]}>
      <View style={[base.contenido, { flex: 1, alignItems: 'center' }]}>
        <View style={estilos.centro}>
          <Anillo tam={290} retraso={0} quieto={quieto} />
          <Anillo tam={290} retraso={1100} quieto={quieto} />
          <View style={estilos.microfono}>
            <Ionicons name="mic" size={72} color={COLORES.blanco} />
          </View>
        </View>
        <Text accessibilityRole="header" style={[texto.titulo, estilos.centrado, { color: COLORES.blanco }]}>
          {procesando ? 'Un momento...' : 'Estoy escuchando...'}
        </Text>
        <Text style={[texto.subtitulo, estilos.centrado, { color: COLORES.textoSuave }]}>{mensaje}</Text>
        {procesando && <ActivityIndicator size="large" color={COLORES.blanco} />}
        <View style={{ flex: 1 }} />
        {!procesando && (
          <View style={{ width: '100%', gap: 14 }}>
            <Boton texto="Terminar" variante="blanco" alto={108} tam={36} onPress={onTerminar} />
            <Boton texto="Cancelar" variante="contorno" alto={72} tam={26} onPress={onCancelar} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  centro: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  microfono: { width: 140, height: 140, borderRadius: 70, backgroundColor: COLORES.naranja, alignItems: 'center', justifyContent: 'center' },
  centrado: { textAlign: 'center' },
});
