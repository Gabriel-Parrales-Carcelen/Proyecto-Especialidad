import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { NombreIcono } from '@/componentes/boton';
import { texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Medicamento, Tramite } from '@/tipos';

const tarjeta = {
  backgroundColor: COLORES.blanco,
  borderWidth: 2,
  borderColor: COLORES.borde,
  borderRadius: 24,
  padding: 20,
} as const;

export function TarjetaOpcion({ icono, titulo, detalle, onPress }: {
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => [estilos.opcion, pressed && { opacity: 0.85 }]}
    >
      <View style={estilos.opcionIcono}>
        <Ionicons name={icono} size={38} color={COLORES.azul} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={estilos.opcionTitulo}>{titulo}</Text>
        <Text style={estilos.opcionDetalle}>{detalle}</Text>
      </View>
    </Pressable>
  );
}

export function TarjetaMedicamento({ m }: { m: Medicamento }) {
  const color = m.disponible ? COLORES.verde : COLORES.rojo;
  return (
    <View style={[tarjeta, { gap: 6 }]}>
      <Text style={estilos.nombre}>{m.nombre}</Text>
      <Text style={texto.parrafo}>{m.presentacion}</Text>
      <View style={estilos.fila}>
        <Text style={estilos.precio}>${m.precio.toLocaleString('es-CL')}</Text>
        <View style={[estilos.chip, { backgroundColor: m.disponible ? COLORES.verdeClaro : COLORES.rojoClaro }]}>
          <Ionicons name={m.disponible ? 'checkmark' : 'close'} size={26} color={color} />
          <Text style={[estilos.chipTexto, { color }]}>{m.disponible ? 'Disponible' : 'No disponible'}</Text>
        </View>
      </View>
    </View>
  );
}

// Lista de trámites donde se abre uno a la vez (el primero viene abierto)
export function ListaTramites({ tramites }: { tramites: Tramite[] }) {
  const [abierto, setAbierto] = useState<number | null>(0);
  return (
    <>
      {tramites.map((t, i) => {
        const visible = abierto === i;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityState={{ expanded: visible }}
            onPress={() => setAbierto(visible ? null : i)}
            style={[tarjeta, { gap: 10 }, visible && { borderColor: COLORES.azul, borderWidth: 3 }]}
          >
            <View style={estilos.fila}>
              <Text style={[estilos.nombre, { flex: 1 }]}>{t.nombre}</Text>
              <Ionicons name={visible ? 'chevron-up' : 'chevron-down'} size={30} color={COLORES.azul} />
            </View>
            {visible && (
              <>
                <Text style={texto.parrafo}>{t.descripcion}</Text>
                {t.pasos.map((paso, n) => (
                  <Text key={n} style={texto.parrafo}>
                    <Text style={{ fontFamily: FUENTE.negrita, color: COLORES.azul }}>{n + 1}. </Text>
                    {paso}
                  </Text>
                ))}
              </>
            )}
          </Pressable>
        );
      })}
    </>
  );
}

const estilos = StyleSheet.create({
  opcion: { ...tarjeta, flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 132 },
  opcionIcono: { width: 76, height: 76, borderRadius: 38, backgroundColor: COLORES.fondoIcono, alignItems: 'center', justifyContent: 'center' },
  opcionTitulo: { fontFamily: FUENTE.negrita, fontSize: 30, color: COLORES.texto },
  opcionDetalle: { fontFamily: FUENTE.normal, fontSize: 21, color: COLORES.gris },
  nombre: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: COLORES.texto },
  precio: { fontFamily: FUENTE.negrita, fontSize: 34, color: COLORES.texto },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  chipTexto: { fontFamily: FUENTE.negrita, fontSize: 22 },
});
