import { StyleSheet } from 'react-native';

import { COLORES, FUENTE } from '@/tema';

// Estilos que comparten varias pantallas
export const base = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: COLORES.crema },
  contenido: { padding: 24, gap: 16 },
  pie: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  tarjeta: { backgroundColor: COLORES.blanco, borderWidth: 2, borderColor: COLORES.borde, borderRadius: 24, padding: 20 },
  llena: { flex: 1 },
  llenaCentrada: { flex: 1, alignItems: 'center' },
  espacio: { flex: 1 }, // empuja lo que sigue hacia abajo
  acciones: { width: '100%', gap: 14 },
});

export const texto = StyleSheet.create({
  titulo: { fontFamily: FUENTE.negrita, fontSize: 40, lineHeight: 46, color: COLORES.texto },
  subtitulo: { fontFamily: FUENTE.normal, fontSize: 24, lineHeight: 33, color: COLORES.gris },
  parrafo: { fontFamily: FUENTE.normal, fontSize: 22, lineHeight: 30, color: COLORES.gris },
  error: { fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.rojo },
  centrado: { textAlign: 'center' },
});

export const formulario = StyleSheet.create({
  campo: { gap: 8 },
  etiqueta: { fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.texto },
  entrada: {
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    borderRadius: 20,
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 14,
    fontFamily: FUENTE.normal,
    fontSize: 26,
    color: COLORES.texto,
  },
  focoAzul: { borderColor: COLORES.azul, borderWidth: 3 },
  focoCeleste: { borderColor: COLORES.celeste, borderWidth: 3 },
});
