import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { NombreIcono } from '@/componentes/boton';
import { COLORES, FUENTE } from '@/tema';
import type { OpcionMenu } from '@/tipos';

const OPCIONES: { id: OpcionMenu; titulo: string; icono: NombreIcono }[] = [
  { id: 'perfil', titulo: 'Perfil', icono: 'person-circle' },
  { id: 'notificaciones', titulo: 'Notificaciones', icono: 'notifications' },
  { id: 'ayuda', titulo: 'Ayuda', icono: 'help-circle' },
  { id: 'soporte', titulo: 'Soporte', icono: 'headset' },
  { id: 'terminos', titulo: 'Términos y condiciones', icono: 'document-text' },
];

type Props = {
  fotoUri?: string;
  sinMovimiento: boolean;
  onElegir: (opcion: OpcionMenu) => void;
};

// Botón en la esquina superior derecha que despliega el menú de la aplicación.
export function MenuEsquina({ fotoUri, sinMovimiento, onElegir }: Props) {
  const [abierto, setAbierto] = useState(false);

  const seleccionar = (opcion: OpcionMenu) => {
    setAbierto(false);
    onElegir(opcion);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
        onPress={() => setAbierto(true)}
        style={({ pressed }) => [estilos.disparador, pressed && { opacity: 0.85 }]}
      >
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={estilos.avatarMini} />
        ) : (
          <Ionicons name="menu" size={32} color={COLORES.azul} />
        )}
      </Pressable>

      <Modal
        transparent
        visible={abierto}
        animationType={sinMovimiento ? 'none' : 'fade'}
        onRequestClose={() => setAbierto(false)}
      >
        <Pressable style={estilos.fondo} onPress={() => setAbierto(false)}>
          <SafeAreaView style={estilos.ancla} pointerEvents="box-none">
            <View style={estilos.panel}>
              <View style={estilos.cabeceraPanel}>
                <Text style={estilos.tituloPanel}>Menú</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar menú"
                  onPress={() => setAbierto(false)}
                  style={estilos.botonCerrar}
                >
                  <Ionicons name="close" size={30} color={COLORES.texto} />
                </Pressable>
              </View>

              {OPCIONES.map((op) => (
                <Pressable
                  key={op.id}
                  accessibilityRole="button"
                  accessibilityLabel={op.titulo}
                  onPress={() => seleccionar(op.id)}
                  style={({ pressed }) => [estilos.fila, pressed && { backgroundColor: COLORES.fondoIcono }]}
                >
                  <View style={estilos.iconoCaja}>
                    <Ionicons name={op.icono} size={28} color={COLORES.azul} />
                  </View>
                  <Text style={estilos.filaTexto}>{op.titulo}</Text>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  disparador: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarMini: { width: 64, height: 64, borderRadius: 20 },
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(20, 33, 61, 0.35)',
  },
  ancla: {
    flex: 1,
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  panel: {
    width: '90%',
    maxWidth: 360,
    backgroundColor: COLORES.blanco,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORES.borde,
    padding: 16,
    gap: 8,
  },
  cabeceraPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
  tituloPanel: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.texto },
  botonCerrar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORES.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
  },
  iconoCaja: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORES.fondoIcono,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filaTexto: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
});
