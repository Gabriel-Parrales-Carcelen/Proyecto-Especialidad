import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { COLORES, FUENTE } from '@/tema';

export type NombreIcono = ComponentProps<typeof Ionicons>['name'];
type Variante = 'azul' | 'celeste' | 'blanco' | 'contorno';

const FONDOS: Record<Variante, string> = {
  azul: COLORES.azul,
  celeste: COLORES.celeste,
  blanco: COLORES.blanco,
  contorno: 'transparent',
};

type Props = {
  texto: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  alto?: number;
  tam?: number; // tamaño de la letra
  compacto?: boolean; // ocupa solo el ancho necesario (por ejemplo, "Volver")
};

// Botón grande y de alto contraste, pensado para dedos poco precisos
export function Boton({ texto, onPress, variante = 'azul', icono, alto = 88, tam = 30, compacto = false }: Props) {
  const color = variante === 'blanco' ? COLORES.azulOscuro : COLORES.blanco;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.boton,
        { backgroundColor: FONDOS[variante], minHeight: alto, opacity: pressed ? 0.85 : 1 },
        variante === 'contorno' && { borderWidth: 3, borderColor: COLORES.blanco },
        compacto && estilos.compacto,
      ]}
    >
      {icono && <Ionicons name={icono} size={tam + 8} color={color} />}
      <Text style={[estilos.texto, { color, fontSize: tam }]}>{texto}</Text>
    </Pressable>
  );
}

// El botón principal de voz, que aparece en casi todas las pantallas
export function BotonHablar({ onPress, preparando, texto = 'Hablar', alto = 88, tam = 32 }: {
  onPress: () => void;
  preparando: boolean;
  texto?: string;
  alto?: number;
  tam?: number;
}) {
  return (
    <Boton
      texto={preparando ? 'Preparando micrófono...' : texto}
      variante="celeste"
      icono="mic"
      alto={alto}
      tam={tam}
      onPress={onPress}
    />
  );
}

const estilos = StyleSheet.create({
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  compacto: { alignSelf: 'flex-start', paddingHorizontal: 24, borderRadius: 20 },
  texto: { fontFamily: FUENTE.negrita, textAlign: 'center', flexShrink: 1 },
});
