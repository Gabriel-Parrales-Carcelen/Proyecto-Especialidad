import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { base } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';

// Pantalla con contenido que se desplaza y un pie fijo (donde va el botón de voz)
export function PantallaConPie({ children, pie }: { children: ReactNode; pie: ReactNode }) {
  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido}>{children}</ScrollView>
      <View style={base.pie}>{pie}</View>
    </SafeAreaView>
  );
}

export function AvisoError({ mensaje }: { mensaje: string }) {
  if (!mensaje) return null;
  return (
    <View style={estilos.avisoError} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={28} color={COLORES.rojo} />
      <Text style={estilos.textoError}>{mensaje}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  avisoError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORES.rojoClaro,
    borderWidth: 2,
    borderColor: COLORES.rojo,
    borderRadius: 20,
    padding: 16,
  },
  textoError: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 22, lineHeight: 28, color: COLORES.rojo },
});
