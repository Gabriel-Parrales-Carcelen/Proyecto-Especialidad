import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { NombreIcono } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Medicamento, OrdenPrecio, Tramite } from '@/tipos';

export function TarjetaOpcion({ icono, titulo, detalle, onPress, tono = 'azul' }: {
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  onPress: () => void;
  tono?: 'azul' | 'naranja';
}) {
  const esNaranja = tono === 'naranja';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => [
        base.tarjeta,
        estilos.opcion,
        esNaranja && { borderColor: COLORES.naranja },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[estilos.opcionIcono, esNaranja && { backgroundColor: COLORES.naranjaClaro }]}>
        <Ionicons name={icono} size={38} color={esNaranja ? COLORES.naranja : COLORES.azul} />
      </View>
      <View style={base.llena}>
        <Text style={estilos.opcionTitulo}>{titulo}</Text>
        <Text style={estilos.opcionDetalle}>{detalle}</Text>
      </View>
    </Pressable>
  );
}

export function FiltroOrdenPrecios({
  orden,
  onCambiar,
}: {
  orden: OrdenPrecio;
  onCambiar: (orden: OrdenPrecio) => void;
}) {
  const opciones: { valor: OrdenPrecio; etiqueta: string }[] = [
    { valor: 'precio_asc', etiqueta: 'Más baratas primero' },
    { valor: 'precio_desc', etiqueta: 'Más caras primero' },
  ];

  return (
    <View style={estilos.filtro}>
      {opciones.map((op) => {
        const activo = orden === op.valor;
        return (
          <Pressable
            key={op.valor}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            onPress={() => onCambiar(op.valor)}
            style={({ pressed }) => [
              estilos.filtroBoton,
              activo && estilos.filtroActivo,
              pressed && { opacity: 0.85 },
            ]}
          >
            {activo && <Ionicons name="checkmark" size={24} color={COLORES.blanco} />}
            <Text style={[estilos.filtroTexto, activo && { color: COLORES.blanco }]}>{op.etiqueta}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ordenarMedicamentos(lista: Medicamento[], orden: OrdenPrecio): Medicamento[] {
  const precioDe = (m: Medicamento) => {
    const farmacias = m.farmacias ?? [];
    if (farmacias.length === 0) return m.precio;
    const precios = farmacias.map((f) => f.precio);
    return orden === 'precio_desc' ? Math.max(...precios) : Math.min(...precios);
  };
  return [...lista].sort((a, b) => (orden === 'precio_desc' ? precioDe(b) - precioDe(a) : precioDe(a) - precioDe(b)));
}

export function TarjetaMedicamento({
  m,
  orden = 'precio_asc',
  farmaciaDestacada = '',
}: {
  m: Medicamento;
  orden?: OrdenPrecio;
  farmaciaDestacada?: string;
}) {
  const farmaciasOrdenadas = [...(m.farmacias ?? [])].sort((a, b) =>
    orden === 'precio_desc' ? b.precio - a.precio : a.precio - b.precio
  );

  if (farmaciasOrdenadas.length === 0) {
    const color = m.disponible ? COLORES.verde : COLORES.rojo;
    return (
      <View style={[base.tarjeta, { gap: 6 }]}>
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

  return (
    <View style={[base.tarjeta, { gap: 12 }]}>
      <View style={{ gap: 4 }}>
        <Text style={estilos.nombre}>{m.nombre}</Text>
        <Text style={texto.parrafo}>{m.presentacion}</Text>
      </View>
      <View style={{ gap: 10 }}>
        {farmaciasOrdenadas.map((f) => {
          const color = f.disponible ? COLORES.verde : COLORES.rojo;
          const destacada = farmaciaDestacada !== '' && f.nombre.toLowerCase() === farmaciaDestacada.toLowerCase();
          return (
            <View
              key={f.id}
              style={[estilos.filaFarmacia, destacada && { borderColor: COLORES.azul, borderWidth: 3 }]}
            >
              <View style={estilos.fila}>
                <Text style={estilos.farmaciaNombre}>{f.nombre}</Text>
                <Text style={estilos.farmaciaPrecio}>${f.precio.toLocaleString('es-CL')}</Text>
              </View>
              <View style={[estilos.chip, { alignSelf: 'flex-start', backgroundColor: f.disponible ? COLORES.verdeClaro : COLORES.rojoClaro }]}>
                <Ionicons name={f.disponible ? 'checkmark' : 'close'} size={24} color={color} />
                <Text style={[estilos.chipTexto, { color }]}>{f.disponible ? 'Disponible' : 'Agotado'}</Text>
              </View>
            </View>
          );
        })}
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
            style={[base.tarjeta, { gap: 10 }, visible && { borderColor: COLORES.azul, borderWidth: 3 }]}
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
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 132 },
  opcionIcono: { width: 76, height: 76, borderRadius: 38, backgroundColor: COLORES.fondoIcono, alignItems: 'center', justifyContent: 'center' },
  opcionTitulo: { fontFamily: FUENTE.negrita, fontSize: 30, color: COLORES.texto },
  opcionDetalle: { fontFamily: FUENTE.normal, fontSize: 21, color: COLORES.gris },
  nombre: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: COLORES.texto },
  precio: { fontFamily: FUENTE.negrita, fontSize: 34, color: COLORES.texto },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  chipTexto: { fontFamily: FUENTE.negrita, fontSize: 22, flexShrink: 1 },
  filtro: { flexDirection: 'row', gap: 10 },
  filtroBoton: {
    flex: 1,
    minHeight: 64,
    borderRadius: 18,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  filtroActivo: { backgroundColor: COLORES.azul, borderColor: COLORES.azul },
  filtroTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto, textAlign: 'center', flexShrink: 1 },
  filaFarmacia: {
    backgroundColor: COLORES.crema,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORES.borde,
    padding: 14,
    gap: 8,
  },
  farmaciaNombre: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  farmaciaPrecio: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.azul },
});
