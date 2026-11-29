import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, BotonHablar } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';

type Props = {
  mensaje: string;
  detalle: string; // dato técnico, útil mientras se desarrolla
  onReintentar: () => void;
  onVolver: () => void;
  preparando: boolean;
};

export function PantallaError({ mensaje, detalle, onReintentar, onVolver, preparando }: Props) {
  return (
    <SafeAreaView style={base.pantalla}>
      <View style={[base.contenido, { flex: 1, alignItems: 'center' }]}>
        <View style={{ flex: 1 }} />
        <View style={estilos.icono}>
          <Ionicons name="alert-circle" size={72} color={COLORES.rojo} />
        </View>
        <Text accessibilityRole="header" style={[texto.titulo, { textAlign: 'center' }]}>
          No pude escuchar bien
        </Text>
        <Text style={[texto.subtitulo, { textAlign: 'center' }]}>{mensaje}</Text>
        {detalle !== '' && <Text style={estilos.detalle}>Detalle técnico: {detalle}</Text>}
        <View style={{ flex: 1 }} />
        <View style={{ width: '100%', gap: 14 }}>
          <BotonHablar texto="Intentar de nuevo" alto={104} tam={34} onPress={onReintentar} preparando={preparando} />
          <Boton texto="Volver al inicio" alto={76} tam={28} onPress={onVolver} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  icono: { width: 140, height: 140, borderRadius: 70, backgroundColor: COLORES.rojoClaro, alignItems: 'center', justifyContent: 'center' },
  detalle: { fontFamily: FUENTE.normal, fontSize: 14, color: COLORES.gris, textAlign: 'center' },
});
