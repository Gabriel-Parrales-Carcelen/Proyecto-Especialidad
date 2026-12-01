import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, BotonHablar } from '@/componentes/boton';
import { AvisoError, PantallaConPie } from '@/componentes/marco';
import { LARGO_MAX_NOMBRE } from '@/config';
import { base, formulario, texto } from '@/estilos';
import {
  DIAS_SEMANA,
  diaSemanaHoy,
  fechaHoyTexto,
  formatearHora,
  resumirDias,
} from '@/hooks/use-alarmas';
import { COLORES, FUENTE } from '@/tema';
import type { Alarma } from '@/tipos';
import { callar, decir } from '@/voz/habla';

const HORA_INICIAL = 8;
const MINUTO_INICIAL = 0;
const ALTO_ITEM_RUEDA = 56;
const CORTOS_DIA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'] as const;

type Vista = 'hoy' | 'lista';

type Props = {
  alarmas: Alarma[];
  tomasHoy: Record<string, string>;
  cargando: boolean;
  onCrear: (nombre: string, hora: number, minuto: number, dias: number[]) => Promise<void>;
  onEditar: (id: string, nombre: string, hora: number, minuto: number, dias: number[]) => Promise<void>;
  onAlternar: (id: string) => Promise<void>;
  onEliminar: (id: string) => Promise<void>;
  onMarcarTomada: (id: string) => Promise<void>;
  onDesmarcarTomada: (id: string) => Promise<void>;
  onVolver: () => void;
  onHablar: () => void;
  preparando: boolean;
};

// Rueda deslizable estilo iPhone para elegir hora y minutos.
function RuedaNumero({
  etiqueta,
  valor,
  maximo,
  alCambiar,
}: {
  etiqueta: string;
  valor: number;
  maximo: number;
  alCambiar: (nuevo: number) => void;
}) {
  const refScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const opciones = Array.from({ length: maximo }, (_, i) => i);

  useEffect(() => {
    refScroll.current?.scrollTo({ y: valor * ALTO_ITEM_RUEDA, animated: false });
  }, []);

  const alSoltar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const indice = Math.max(0, Math.min(maximo - 1, Math.round(y / ALTO_ITEM_RUEDA)));
    if (indice !== valor) alCambiar(indice);
  };

  return (
    <View style={estilos.ruedaColumna}>
      <Text style={estilos.ruedaEtiqueta}>{etiqueta}</Text>
      <View style={estilos.ruedaVentana}>
        <View pointerEvents="none" style={estilos.ruedaCentro} />
        <ScrollView
          ref={refScroll}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ALTO_ITEM_RUEDA}
          decelerationRate="fast"
          onMomentumScrollEnd={alSoltar}
          onScrollEndDrag={alSoltar}
          contentContainerStyle={{ paddingVertical: ALTO_ITEM_RUEDA }}
        >
          {opciones.map((num) => {
            const activo = num === valor;
            return (
              <Pressable
                key={num}
                accessibilityRole="button"
                accessibilityLabel={`${etiqueta} ${String(num).padStart(2, '0')}`}
                onPress={() => {
                  alCambiar(num);
                  refScroll.current?.scrollTo({ y: num * ALTO_ITEM_RUEDA, animated: true });
                }}
                style={estilos.ruedaItem}
              >
                <Text style={[estilos.ruedaNumero, activo && estilos.ruedaNumeroActivo]}>
                  {String(num).padStart(2, '0')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

// Gestión de tomas diarias y alarmas de medicamentos.
export function PantallaAlarmas({
  alarmas,
  tomasHoy,
  cargando,
  onCrear,
  onEditar,
  onAlternar,
  onEliminar,
  onMarcarTomada,
  onDesmarcarTomada,
  onVolver,
  onHablar,
  preparando,
}: Props) {
  const [vista, setVista] = useState<Vista>('hoy');
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<Alarma | null>(null);
  const [errorLista, setErrorLista] = useState('');

  const alternarAlarma = async (id: string) => {
    setErrorLista('');
    try {
      await onAlternar(id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No pude actualizar la alarma.';
      setErrorLista(msg);
      decir(msg);
    }
  };

  const confirmarBorrado = (alarma: Alarma) => {
    Alert.alert('¿Eliminar alarma?', `Se borrará «${alarma.nombre}» de las ${formatearHora(alarma.hora, alarma.minuto)}.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          onEliminar(alarma.id).catch(() => {});
        },
      },
    ]);
  };

  if (creando || editando) {
    return (
      <FormularioAlarma
        inicial={editando}
        onCancelar={() => {
          callar();
          setCreando(false);
          setEditando(null);
        }}
        onGuardar={async (nombre, hora, minuto, dias) => {
          if (editando) {
            await onEditar(editando.id, nombre, hora, minuto, dias);
            setEditando(null);
          } else {
            await onCrear(nombre, hora, minuto, dias);
            setCreando(false);
          }
        }}
      />
    );
  }

  const hoyNumero = diaSemanaHoy();
  const deHoy = alarmas
    .filter((a) => a.activa && a.dias.includes(hoyNumero))
    .sort((a, b) => a.hora * 60 + a.minuto - (b.hora * 60 + b.minuto));
  const pendientes = deHoy.filter((a) => !tomasHoy[a.id]);
  const tomadas = deHoy.filter((a) => Boolean(tomasHoy[a.id]));
  const todasTomadas = deHoy.length > 0 && pendientes.length === 0;
  const porcentaje = deHoy.length > 0 ? Math.round((tomadas.length / deHoy.length) * 100) : 0;

  return (
    <PantallaConPie pie={<BotonHablar onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      <Text accessibilityRole="header" style={texto.titulo}>
        Medicamentos y alarmas
      </Text>
      <Text style={texto.subtitulo}>{fechaHoyTexto()}</Text>

      {alarmas.length > 0 && (
        <View style={estilos.pestanas}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: vista === 'hoy' }}
            onPress={() => setVista('hoy')}
            style={[estilos.pestana, vista === 'hoy' && estilos.pestanaActiva]}
          >
            <Text style={[estilos.pestanaTexto, vista === 'hoy' && { color: COLORES.blanco }]}>Hoy</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: vista === 'lista' }}
            onPress={() => setVista('lista')}
            style={[estilos.pestana, vista === 'lista' && estilos.pestanaActiva]}
          >
            <Text style={[estilos.pestanaTexto, vista === 'lista' && { color: COLORES.blanco }]}>Mis alarmas</Text>
          </Pressable>
        </View>
      )}

      <AvisoError mensaje={errorLista} />
      {cargando && <ActivityIndicator size="large" color={COLORES.celeste} />}

      {!cargando && alarmas.length === 0 && (
        <>
          <Boton
            texto="Nueva alarma"
            variante="celeste"
            icono="alarm"
            alto={92}
            tam={28}
            onPress={() => {
              setErrorLista('');
              setCreando(true);
            }}
          />
          <View style={[base.tarjeta, estilos.vacio]}>
            <View style={estilos.circuloCeleste}>
              <Ionicons name="alarm-outline" size={44} color={COLORES.celeste} />
            </View>
            <Text style={[estilos.nombreAlarma, texto.centrado]}>No tiene alarmas guardadas</Text>
            <Text style={[texto.parrafo, texto.centrado]}>Toque «Nueva alarma» para recordar cuándo tomar su medicina.</Text>
          </View>
        </>
      )}

      {!cargando && alarmas.length > 0 && vista === 'hoy' && (
        <>
          <View style={estilos.tarjetaProgreso}>
            <View style={estilos.fila}>
              <Text style={estilos.progresoTitulo}>Progreso de hoy</Text>
              <Ionicons name="checkmark" size={28} color={COLORES.blanco} />
            </View>
            <Text style={estilos.progresoFraccion}>
              {tomadas.length}/{deHoy.length}
            </Text>
            <Text style={estilos.progresoSubtitulo}>
              {todasTomadas ? 'Todas las pastillas tomadas' : 'Medicamentos tomados'}
            </Text>
            <View style={estilos.barraFondo}>
              <View style={[estilos.barraRelleno, { width: `${porcentaje}%` }]} />
            </View>
          </View>

          {pendientes.length > 0 && (
            <View style={{ gap: 12 }}>
              <View style={estilos.filaTituloSeccion}>
                <Ionicons name="alarm" size={26} color={COLORES.celeste} />
                <Text style={estilos.tituloSeccion}>Por tomar hoy</Text>
              </View>
              {pendientes.map((a) => (
                <View key={a.id} style={[base.tarjeta, estilos.tarjetaPendiente]}>
                  <View style={estilos.fila}>
                    <Text style={estilos.nombreAlarma}>{a.nombre}</Text>
                    <Text style={estilos.horaBadge}>{formatearHora(a.hora, a.minuto)}</Text>
                  </View>
                  <Boton
                    texto="Marcar como tomada"
                    variante="celeste"
                    icono="checkmark"
                    alto={68}
                    tam={23}
                    onPress={() => {
                      onMarcarTomada(a.id).catch(() => {});
                    }}
                  />
                </View>
              ))}
            </View>
          )}

          {tomadas.length > 0 && (
            <View style={{ gap: 12 }}>
              <View style={estilos.filaTituloSeccion}>
                <Ionicons name="checkmark" size={26} color={COLORES.verde} />
                <Text style={estilos.tituloSeccion}>Tomadas hoy</Text>
              </View>
              {tomadas.map((a) => (
                <View key={a.id} style={estilos.tarjetaTomada}>
                  <View style={estilos.circuloVerde}>
                    <Ionicons name="checkmark" size={26} color={COLORES.blanco} />
                  </View>
                  <View style={base.llena}>
                    <Text style={estilos.nombreTomada}>{a.nombre}</Text>
                    <Text style={estilos.horaTomada}>Tomada a las {tomasHoy[a.id]}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Desmarcar ${a.nombre}`}
                    onPress={() => {
                      onDesmarcarTomada(a.id).catch(() => {});
                    }}
                    style={estilos.botonDeshacer}
                  >
                    <Text style={estilos.textoDeshacer}>Deshacer</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {(todasTomadas || deHoy.length === 0) && (
            <View style={estilos.tarjetaAlDia}>
              <Ionicons name="checkmark" size={44} color={COLORES.verde} />
              <Text style={estilos.tituloAlDia}>¡Todo al día!</Text>
              <Text style={estilos.textoAlDia}>
                {todasTomadas
                  ? 'Ya tomó todas las pastillas que debía tomar hoy.'
                  : 'No tiene pastillas programadas para el día de hoy.'}
              </Text>
            </View>
          )}
        </>
      )}

      {!cargando && alarmas.length > 0 && vista === 'lista' && (
        <>
          <Boton
            texto="Nueva alarma"
            variante="celeste"
            icono="alarm"
            alto={92}
            tam={28}
            onPress={() => {
              setErrorLista('');
              setCreando(true);
            }}
          />

          {alarmas.map((a) => (
            <View key={a.id} style={[base.tarjeta, estilos.tarjetaAlarma, a.activa && estilos.tarjetaActiva]}>
              <View style={estilos.fila}>
                <Text style={[estilos.horaGrande, !a.activa && { color: COLORES.gris }]}>
                  {formatearHora(a.hora, a.minuto)}
                </Text>
                <View style={[estilos.estadoChip, { backgroundColor: a.activa ? COLORES.celesteClaro : COLORES.fondoIcono }]}>
                  <Ionicons
                    name={a.activa ? 'notifications' : 'notifications-off'}
                    size={24}
                    color={a.activa ? COLORES.celeste : COLORES.gris}
                  />
                  <Text style={[estilos.estadoTexto, { color: a.activa ? COLORES.celeste : COLORES.gris }]}>
                    {a.activa ? 'Activa' : 'Pausada'}
                  </Text>
                </View>
              </View>

              <Text style={estilos.nombreAlarma}>{a.nombre}</Text>
              <Text style={texto.parrafo}>{resumirDias(a.dias)}</Text>

              <View style={estilos.accionesTarjeta}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Editar alarma ${a.nombre}`}
                  onPress={() => {
                    setErrorLista('');
                    setEditando(a);
                  }}
                  style={({ pressed }) => [estilos.botonAccion, estilos.botonEditar, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="create" size={24} color={COLORES.celeste} />
                  <Text style={[estilos.textoAccion, { color: COLORES.celeste }]}>Editar</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={a.activa ? `Pausar alarma ${a.nombre}` : `Activar alarma ${a.nombre}`}
                  onPress={() => alternarAlarma(a.id)}
                  style={({ pressed }) => [
                    estilos.botonAccion,
                    { backgroundColor: a.activa ? COLORES.fondoIcono : COLORES.celeste },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Ionicons
                    name={a.activa ? 'pause' : 'play'}
                    size={24}
                    color={a.activa ? COLORES.azulOscuro : COLORES.blanco}
                  />
                  <Text style={[estilos.textoAccion, { color: a.activa ? COLORES.azulOscuro : COLORES.blanco }]}>
                    {a.activa ? 'Pausar' : 'Activar'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Eliminar alarma ${a.nombre}`}
                  onPress={() => confirmarBorrado(a)}
                  style={({ pressed }) => [estilos.botonAccion, estilos.botonBorrar, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="trash" size={24} color={COLORES.rojo} />
                  <Text style={[estilos.textoAccion, { color: COLORES.rojo }]}>Borrar</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </>
      )}
    </PantallaConPie>
  );
}

function FormularioAlarma({
  inicial,
  onCancelar,
  onGuardar,
}: {
  inicial: Alarma | null;
  onCancelar: () => void;
  onGuardar: (nombre: string, hora: number, minuto: number, dias: number[]) => Promise<void>;
}) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [hora, setHora] = useState(inicial?.hora ?? HORA_INICIAL);
  const [minuto, setMinuto] = useState(inicial?.minuto ?? MINUTO_INICIAL);
  const [dias, setDias] = useState<number[]>(inicial?.dias ?? DIAS_SEMANA.map((d) => d.numero));
  const [enfocado, setEnfocado] = useState(false);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const todosSeleccionados = dias.length === DIAS_SEMANA.length;

  const alternarDia = (numero: number) => {
    setError('');
    setDias((actual) => (actual.includes(numero) ? actual.filter((d) => d !== numero) : [...actual, numero]));
  };

  const alternarTodos = () => {
    setError('');
    setDias(todosSeleccionados ? [] : DIAS_SEMANA.map((d) => d.numero));
  };

  const guardar = async () => {
    if (guardando) return;
    const nombreLimpio = nombre.trim().replace(/\s+/g, ' ');
    if (!nombreLimpio) {
      const msg = 'Por favor, escriba un nombre para la alarma.';
      setError(msg);
      decir(msg);
      return;
    }
    if (dias.length === 0) {
      const msg = 'Por favor, elija al menos un día.';
      setError(msg);
      decir(msg);
      return;
    }

    Keyboard.dismiss();
    callar();
    setGuardando(true);
    try {
      await onGuardar(nombreLimpio, hora, minuto, dias);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar la alarma.';
      setError(msg);
      decir(msg);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={base.pantalla}>
      <KeyboardAvoidingView style={base.llena} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={[base.contenido, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
          <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onCancelar} />
          <Text accessibilityRole="header" style={texto.titulo}>
            {inicial ? 'Editar alarma' : 'Nueva alarma'}
          </Text>

          <View style={formulario.campo}>
            <Text style={formulario.etiqueta}>Nombre de la alarma</Text>
            <TextInput
              value={nombre}
              onChangeText={(valor) => {
                setNombre(valor);
                if (error) setError('');
              }}
              onFocus={() => setEnfocado(true)}
              onBlur={() => setEnfocado(false)}
              placeholder="Ejemplo: Losartán"
              placeholderTextColor={COLORES.gris}
              autoCapitalize="sentences"
              maxLength={LARGO_MAX_NOMBRE}
              accessibilityLabel="Nombre de la alarma"
              style={[formulario.entrada, enfocado && formulario.focoCeleste]}
            />
          </View>

          <View style={formulario.campo}>
            <Text style={formulario.etiqueta}>Horario</Text>
            <View style={[base.tarjeta, estilos.cajaHora]}>
              <Text style={estilos.horaSelector}>{formatearHora(hora, minuto)}</Text>
              <View style={estilos.filaRuedas}>
                <RuedaNumero etiqueta="Hora" valor={hora} maximo={24} alCambiar={setHora} />
                <Text style={estilos.dosPuntos}>:</Text>
                <RuedaNumero etiqueta="Minutos" valor={minuto} maximo={60} alCambiar={setMinuto} />
              </View>
            </View>
          </View>

          <View style={[base.tarjeta, estilos.tarjetaDias]}>
            <View style={estilos.fila}>
              <Text style={estilos.tituloDias}>Días que sonará</Text>
              <Pressable accessibilityRole="button" onPress={alternarTodos} style={estilos.accionTodos}>
                <Text style={estilos.textoTodos}>
                  {todosSeleccionados ? 'Quitar todos' : `${dias.length} ${dias.length === 1 ? 'día' : 'días'} · Todos`}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={COLORES.celeste} />
              </Pressable>
            </View>
            <View style={estilos.filaDiasSobria}>
              {DIAS_SEMANA.map((d, idx) => {
                const activo = dias.includes(d.numero);
                return (
                  <Pressable
                    key={d.numero}
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    accessibilityLabel={d.largo}
                    onPress={() => alternarDia(d.numero)}
                    style={({ pressed }) => [estilos.diaColumna, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={[estilos.diaInicial, activo && { color: COLORES.texto }]}>{CORTOS_DIA[idx]}</Text>
                    <View style={[estilos.diaPunto, activo && estilos.diaPuntoActivo]} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <AvisoError mensaje={error} />

          <View style={base.espacio} />
          <Boton
            texto={guardando ? 'Guardando...' : inicial ? 'Guardar cambios' : 'Guardar alarma'}
            variante="celeste"
            icono="alarm"
            alto={96}
            tam={28}
            onPress={guardar}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pestanas: { flexDirection: 'row', gap: 10 },
  pestana: {
    flex: 1,
    minHeight: 64,
    borderRadius: 18,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  pestanaActiva: { backgroundColor: COLORES.celeste, borderColor: COLORES.celeste },
  pestanaTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  tarjetaProgreso: {
    backgroundColor: COLORES.azul,
    borderRadius: 24,
    padding: 22,
    gap: 10,
  },
  progresoTitulo: { fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.blanco },
  progresoFraccion: { fontFamily: FUENTE.negrita, fontSize: 48, lineHeight: 54, color: COLORES.blanco },
  progresoSubtitulo: { fontFamily: FUENTE.normal, fontSize: 22, color: COLORES.textoSuave },
  barraFondo: {
    height: 12,
    borderRadius: 999,
    backgroundColor: COLORES.azulOscuro,
    overflow: 'hidden',
    marginTop: 4,
  },
  barraRelleno: { height: '100%', borderRadius: 999, backgroundColor: COLORES.blanco },
  filaTituloSeccion: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tituloSeccion: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.texto },
  tarjetaPendiente: { borderColor: COLORES.celeste, borderWidth: 2, gap: 12 },
  horaBadge: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.celeste },
  tarjetaTomada: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORES.verdeClaro,
    borderWidth: 2,
    borderColor: COLORES.verde,
    borderRadius: 22,
    padding: 16,
  },
  circuloVerde: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORES.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreTomada: { fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.texto },
  horaTomada: { fontFamily: FUENTE.normal, fontSize: 20, color: COLORES.verde },
  botonDeshacer: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORES.blanco,
    borderWidth: 1.5,
    borderColor: COLORES.verde,
    justifyContent: 'center',
  },
  textoDeshacer: { fontFamily: FUENTE.negrita, fontSize: 18, color: COLORES.verde },
  tarjetaAlDia: {
    backgroundColor: COLORES.verdeClaro,
    borderWidth: 2,
    borderColor: COLORES.verde,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  tituloAlDia: { fontFamily: FUENTE.negrita, fontSize: 30, color: COLORES.verde, textAlign: 'center' },
  textoAlDia: { fontFamily: FUENTE.normal, fontSize: 22, lineHeight: 30, color: COLORES.verde, textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  circuloCeleste: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORES.celesteClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarjetaAlarma: { gap: 10 },
  tarjetaActiva: { borderColor: COLORES.celeste, borderWidth: 3 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  horaGrande: { fontFamily: FUENTE.negrita, fontSize: 38, color: COLORES.celeste },
  estadoChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  estadoTexto: { fontFamily: FUENTE.negrita, fontSize: 22 },
  nombreAlarma: { fontFamily: FUENTE.negrita, fontSize: 26, lineHeight: 32, color: COLORES.texto, flexShrink: 1 },
  accionesTarjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  botonAccion: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 64,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  botonEditar: { backgroundColor: COLORES.celesteClaro, borderWidth: 2, borderColor: COLORES.celeste },
  botonBorrar: { backgroundColor: COLORES.rojoClaro },
  textoAccion: { fontFamily: FUENTE.negrita, fontSize: 22, flexShrink: 1 },
  cajaHora: { borderColor: COLORES.borde, alignItems: 'center', gap: 12 },
  horaSelector: { fontFamily: FUENTE.negrita, fontSize: 42, color: COLORES.celeste },
  filaRuedas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', gap: 12 },
  dosPuntos: { fontFamily: FUENTE.negrita, fontSize: 38, color: COLORES.celeste, marginTop: 28 },
  ruedaColumna: { flex: 1, alignItems: 'center', gap: 6 },
  ruedaEtiqueta: { fontFamily: FUENTE.negrita, fontSize: 20, color: COLORES.gris },
  ruedaVentana: {
    width: '100%',
    height: ALTO_ITEM_RUEDA * 3,
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: COLORES.crema,
    borderWidth: 1.5,
    borderColor: COLORES.borde,
  },
  ruedaCentro: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: ALTO_ITEM_RUEDA,
    height: ALTO_ITEM_RUEDA,
    borderRadius: 14,
    backgroundColor: COLORES.celesteClaro,
    borderWidth: 2,
    borderColor: COLORES.celeste,
  },
  ruedaItem: { height: ALTO_ITEM_RUEDA, alignItems: 'center', justifyContent: 'center' },
  ruedaNumero: { fontFamily: FUENTE.normal, fontSize: 28, color: COLORES.gris },
  ruedaNumeroActivo: { fontFamily: FUENTE.negrita, fontSize: 34, color: COLORES.celeste },
  tarjetaDias: { gap: 16, paddingVertical: 18 },
  tituloDias: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  accionTodos: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  textoTodos: { fontFamily: FUENTE.negrita, fontSize: 20, color: COLORES.celeste },
  filaDiasSobria: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  diaColumna: { flex: 1, minHeight: 68, alignItems: 'center', justifyContent: 'center', gap: 10 },
  diaInicial: { fontFamily: FUENTE.negrita, fontSize: 20, color: COLORES.gris },
  diaPunto: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORES.crema,
    borderWidth: 2,
    borderColor: COLORES.borde,
  },
  diaPuntoActivo: { backgroundColor: COLORES.celeste, borderColor: COLORES.celeste },
});
