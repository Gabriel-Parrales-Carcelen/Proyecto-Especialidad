import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { base } from '@/estilos';

// Pantalla con contenido que se desplaza y un pie fijo (donde va el botón de voz)
export function PantallaConPie({ children, pie }: { children: ReactNode; pie: ReactNode }) {
  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido}>{children}</ScrollView>
      <View style={base.pie}>{pie}</View>
    </SafeAreaView>
  );
}
