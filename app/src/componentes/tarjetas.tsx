import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, type NombreIcono } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type {
  FarmaciaPrecio,
  FiltroDisponibilidad,
  FiltrosMedicamentos,
  Medicamento,
  OrdenPrecio,
  RangoPrecio,
  Tramite,
} from '@/tipos';

export const FARMACIAS_DISPONIBLES = ['Doctora Sima', 'Farmacia CruzRoja', 'Farmacias Ahumados'] as const;

export const FILTROS_INICIALES: FiltrosMedicamentos = {
  orden: 'precio_asc',
  disponibilidad: 'todas',
  farmacias: [],
  rangoPrecio: 'todos',
};

export function contarFiltrosActivos(f: FiltrosMedicamentos): number {
  let total = 0;
  if (f.orden !== 'precio_asc') total += 1;
  if (f.disponibilidad !== 'todas') total += 1;
  if (f.farmacias.length > 0) total += 1;
  if (f.rangoPrecio !== 'todos') total += 1;
  return total;
}

function cumpleRango(precio: number, rango: RangoPrecio): boolean {
  if (rango === 'hasta_2000') return precio <= 2000;
  if (rango === 'entre_2000_4000') return precio >= 2000 && precio <= 4000;
  if (rango === 'mas_4000') return precio > 4000;
  return true;
}

export function filtrarYOrdenarMedicamentos(lista: Medicamento[], filtros: FiltrosMedicamentos): Medicamento[] {
  const resultado: Medicamento[] = [];

  for (const m of lista) {
    const baseFarmacias: FarmaciaPrecio[] = m.farmacias ?? [];
    if (baseFarmacias.length === 0) {
      if (filtros.disponibilidad === 'disponibles' && !m.disponible) continue;
      if (!cumpleRango(m.precio, filtros.rangoPrecio)) continue;
      resultado.push(m);
      continue;
    }

    const filtradas = baseFarmacias
      .filter((f) => {
        if (filtros.farmacias.length > 0 && !filtros.farmacias.includes(f.nombre)) return false;
        if (filtros.disponibilidad === 'disponibles' && !f.disponible) return false;
        if (!cumpleRango(f.precio, filtros.rangoPrecio)) return false;
        return true;
      })
      .sort((a, b) => (filtros.orden === 'precio_desc' ? b.precio - a.precio : a.precio - b.precio));

    if (filtradas.length === 0) continue;

    const disponibles = filtradas.filter((f) => f.disponible);
    const ref = disponibles.length > 0 ? disponibles : filtradas;
    resultado.push({
      ...m,
      precio: ref[0].precio,
      disponible: disponibles.length > 0,
      farmacias: filtradas,
    });
  }

  return resultado.sort((a, b) =>
    filtros.orden === 'precio_desc' ? b.precio - a.precio : a.precio - b.precio
  );
}

export function TarjetaOpcion({ icono, titulo, detalle, onPress, tono = 'azul' }: {
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  onPress: () => void;
  tono?: 'azul' | 'celeste';
}) {
  const esCeleste = tono === 'celeste';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => [
        base.tarjeta,
        estilos.opcion,
        esCeleste && { borderColor: COLORES.celeste },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[estilos.opcionIcono, esCeleste && { backgroundColor: COLORES.celesteClaro }]}>
        <Ionicons name={icono} size={38} color={esCeleste ? COLORES.celeste : COLORES.azul} />
      </View>
      <View style={base.llena}>
        <Text style={estilos.opcionTitulo}>{titulo}</Text>
        <Text style={estilos.opcionDetalle}>{detalle}</Text>
      </View>
    </Pressable>
  );
}

export function BotonFiltros({
  filtros,
  onCambiar,
}: {
  filtros: FiltrosMedicamentos;
  onCambiar: (nuevos: FiltrosMedicamentos) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [seccion, setSeccion] = useState<'orden' | 'disp' | 'farm' | 'rango' | null>('orden');
  const activos = contarFiltrosActivos(filtros);

  const alternarFarmacia = (nombre: string) => {
    const existe = filtros.farmacias.includes(nombre);
    onCambiar({
      ...filtros,
      farmacias: existe ? filtros.farmacias.filter((f) => f !== nombre) : [...filtros.farmacias, nombre],
    });
  };

  const toggleSeccion = (id: 'orden' | 'disp' | 'farm' | 'rango') => {
    setSeccion((actual) => (actual === id ? null : id));
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir filtros de medicamentos"
        onPress={() => setAbierto(true)}
        style={({ pressed }) => [
          estilos.botonFiltros,
          activos > 0 && { borderColor: COLORES.celeste, backgroundColor: COLORES.celesteClaro },
          pressed && { opacity: 0.85 },
        ]}
      >
        <Ionicons name="options" size={28} color={activos > 0 ? COLORES.celeste : COLORES.azul} />
        <Text style={[estilos.botonFiltrosTexto, activos > 0 && { color: COLORES.celeste }]}>
          {activos > 0 ? `Filtros (${activos})` : 'Filtros'}
        </Text>
      </Pressable>

      <Modal transparent visible={abierto} animationType="fade" onRequestClose={() => setAbierto(false)}>
        <View style={estilos.modalFondo}>
          <SafeAreaView style={estilos.modalContenedor}>
            <View style={estilos.modalPanel}>
              <View style={estilos.fila}>
                <Text style={estilos.modalTitulo}>Filtros</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar filtros"
                  onPress={() => setAbierto(false)}
                  style={estilos.botonCerrar}
                >
                  <Ionicons name="close" size={28} color={COLORES.celeste} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
                <SeccionFiltro
                  titulo="Orden por precio"
                  abierta={seccion === 'orden'}
                  onToggle={() => toggleSeccion('orden')}
                >
                  {(
                    [
                      { valor: 'precio_asc', etiqueta: 'Más baratas primero' },
                      { valor: 'precio_desc', etiqueta: 'Más caras primero' },
                    ] as { valor: OrdenPrecio; etiqueta: string }[]
                  ).map((op) => (
                    <CasillaFiltro
                      key={op.valor}
                      etiqueta={op.etiqueta}
                      marcada={filtros.orden === op.valor}
                      onPress={() => onCambiar({ ...filtros, orden: op.valor })}
                    />
                  ))}
                </SeccionFiltro>

                <SeccionFiltro
                  titulo="Disponibilidad"
                  abierta={seccion === 'disp'}
                  onToggle={() => toggleSeccion('disp')}
                >
                  {(
                    [
                      { valor: 'todas', etiqueta: 'Todas' },
                      { valor: 'disponibles', etiqueta: 'Solo disponibles' },
                    ] as { valor: FiltroDisponibilidad; etiqueta: string }[]
                  ).map((op) => (
                    <CasillaFiltro
                      key={op.valor}
                      etiqueta={op.etiqueta}
                      marcada={filtros.disponibilidad === op.valor}
                      onPress={() => onCambiar({ ...filtros, disponibilidad: op.valor })}
                    />
                  ))}
                </SeccionFiltro>

                <SeccionFiltro
                  titulo="Farmacias"
                  abierta={seccion === 'farm'}
                  onToggle={() => toggleSeccion('farm')}
                >
                  {FARMACIAS_DISPONIBLES.map((nombre) => (
                    <CasillaFiltro
                      key={nombre}
                      etiqueta={nombre}
                      marcada={filtros.farmacias.includes(nombre)}
                      onPress={() => alternarFarmacia(nombre)}
                    />
                  ))}
                </SeccionFiltro>

                <SeccionFiltro
                  titulo="Rango de precios"
                  abierta={seccion === 'rango'}
                  onToggle={() => toggleSeccion('rango')}
                >
                  {(
                    [
                      { valor: 'todos', etiqueta: 'Todos los precios' },
                      { valor: 'hasta_2000', etiqueta: 'Hasta $2.000' },
                      { valor: 'entre_2000_4000', etiqueta: '$2.000 a $4.000' },
                      { valor: 'mas_4000', etiqueta: 'Más de $4.000' },
                    ] as { valor: RangoPrecio; etiqueta: string }[]
                  ).map((op) => (
                    <CasillaFiltro
                      key={op.valor}
                      etiqueta={op.etiqueta}
                      marcada={filtros.rangoPrecio === op.valor}
                      onPress={() => onCambiar({ ...filtros, rangoPrecio: op.valor })}
                    />
                  ))}
                </SeccionFiltro>
              </ScrollView>

              <View style={{ gap: 10, paddingTop: 8 }}>
                <Boton texto="Aplicar filtros" variante="azul" icono="checkmark" alto={72} tam={24} onPress={() => setAbierto(false)} />
                {activos > 0 && (
                  <Boton
                    texto="Limpiar filtros"
                    variante="celeste"
                    icono="refresh"
                    alto={64}
                    tam={22}
                    onPress={() => onCambiar(FILTROS_INICIALES)}
                  />
                )}
              </View>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}

function SeccionFiltro({
  titulo,
  abierta,
  onToggle,
  children,
}: {
  titulo: string;
  abierta: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={estilos.seccionFiltro}>
      <Pressable accessibilityRole="button" onPress={onToggle} style={estilos.fila}>
        <Text style={estilos.seccionTitulo}>{titulo}</Text>
        <Ionicons name={abierta ? 'chevron-up' : 'chevron-down'} size={26} color={COLORES.celeste} />
      </Pressable>
      {abierta && <View style={{ gap: 8, paddingTop: 6 }}>{children}</View>}
    </View>
  );
}

function CasillaFiltro({
  etiqueta,
  marcada,
  onPress,
}: {
  etiqueta: string;
  marcada: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcada }}
      onPress={onPress}
      style={estilos.casillaFila}
    >
      <View style={[estilos.casilla, marcada && estilos.casillaMarcada]}>
        {marcada && <Ionicons name="checkmark" size={20} color={COLORES.blanco} />}
      </View>
      <Text style={estilos.casillaTexto}>{etiqueta}</Text>
    </Pressable>
  );
}

export function ListaMedicamentos({
  medicamentos,
  orden = 'precio_asc',
  farmaciaDestacada = '',
}: {
  medicamentos: Medicamento[];
  orden?: OrdenPrecio;
  farmaciaDestacada?: string;
}) {
  const [abierto, setAbierto] = useState<number | null>(medicamentos.length === 1 ? 0 : null);

  return (
    <View style={{ gap: 12 }}>
      <Text style={texto.parrafo}>
        {medicamentos.length} {medicamentos.length === 1 ? 'medicamento' : 'medicamentos'}
      </Text>
      {medicamentos.map((m, i) => {
        const farmacias = m.farmacias ?? [];
        const expandida = abierto === i || medicamentos.length === 1;
        const colorEstado = m.disponible ? COLORES.verde : COLORES.rojo;
        const fondoEstado = m.disponible ? COLORES.verdeClaro : COLORES.rojoClaro;
        const precioTexto =
          orden === 'precio_desc'
            ? `Hasta $${m.precio.toLocaleString('es-CL')}`
            : `Desde $${m.precio.toLocaleString('es-CL')}`;

        return (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityState={{ expanded: expandida }}
            onPress={() => setAbierto(expandida && medicamentos.length > 1 ? null : i)}
            style={[base.tarjeta, estilos.tarjetaMed, expandida && { borderColor: COLORES.celeste, borderWidth: 2.5 }]}
          >
            <View style={estilos.filaMed}>
              <View style={[estilos.iconoMed, { backgroundColor: m.disponible ? COLORES.celesteClaro : COLORES.rojoClaro }]}>
                <Ionicons name="medkit" size={30} color={m.disponible ? COLORES.celeste : COLORES.rojo} />
              </View>

              <View style={base.llena}>
                <Text style={estilos.nombre}>{m.nombre}</Text>
                <View style={[estilos.chipMini, { backgroundColor: fondoEstado }]}>
                  <Ionicons name={m.disponible ? 'checkmark' : 'close'} size={20} color={colorEstado} />
                  <Text style={[estilos.chipMiniTexto, { color: colorEstado }]}>
                    {m.disponible ? 'Disponible' : 'No disponible'}
                  </Text>
                </View>
                <Text style={estilos.detalleMed}>
                  {m.presentacion} · {precioTexto}
                </Text>
              </View>

              {medicamentos.length > 1 && (
                <Ionicons name={expandida ? 'chevron-up' : 'chevron-down'} size={26} color={COLORES.gris} />
              )}
            </View>

            {expandida && farmacias.length > 0 && (
              <View style={estilos.listaFarmacias}>
                {farmacias.map((f) => {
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
                        <Ionicons name={f.disponible ? 'checkmark' : 'close'} size={22} color={color} />
                        <Text style={[estilos.chipTexto, { color }]}>{f.disponible ? 'Disponible' : 'Agotado'}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </Pressable>
        );
      })}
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
  nombre: { fontFamily: FUENTE.negrita, fontSize: 24, lineHeight: 30, color: COLORES.texto, flexShrink: 1 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 },
  chipTexto: { fontFamily: FUENTE.negrita, fontSize: 20, flexShrink: 1 },
  botonFiltros: {
    alignSelf: 'flex-start',
    minHeight: 64,
    borderRadius: 18,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  botonFiltrosTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.azul },
  modalFondo: { flex: 1, backgroundColor: 'rgba(20, 33, 61, 0.45)', justifyContent: 'center', padding: 18 },
  modalContenedor: { maxHeight: '88%', width: '100%' },
  modalPanel: {
    backgroundColor: COLORES.blanco,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORES.borde,
    padding: 20,
    gap: 14,
  },
  modalTitulo: { fontFamily: FUENTE.negrita, fontSize: 28, color: COLORES.texto },
  botonCerrar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORES.celesteClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seccionFiltro: { borderBottomWidth: 1, borderBottomColor: COLORES.borde, paddingBottom: 12 },
  seccionTitulo: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  casillaFila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 4 },
  casilla: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORES.gris,
    backgroundColor: COLORES.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaMarcada: { backgroundColor: COLORES.celeste, borderColor: COLORES.celeste },
  casillaTexto: { fontFamily: FUENTE.normal, fontSize: 22, color: COLORES.texto, flex: 1 },
  tarjetaMed: { padding: 16, gap: 12 },
  filaMed: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconoMed: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chipMini: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginVertical: 2,
  },
  chipMiniTexto: { fontFamily: FUENTE.negrita, fontSize: 18 },
  detalleMed: { fontFamily: FUENTE.normal, fontSize: 20, color: COLORES.gris },
  listaFarmacias: { borderTopWidth: 1, borderTopColor: COLORES.borde, paddingTop: 12, gap: 10 },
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
