import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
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
import { PantallaConPie } from '@/componentes/marco';
import { LARGO_MAX_NOMBRE } from '@/config';
import { base, texto } from '@/estilos';
import { DIAS_SEMANA, formatearHora, resumirDias } from '@/hooks/use-alarmas';
import { COLORES, FUENTE } from '@/tema';
import type { Alarma } from '@/tipos';
import { callar, decir } from '@/voz/habla';

const HORA_INICIAL = 8;
const MINUTO_INICIAL = 0;

type Props = {
  alarmas: Alarma[];
  cargando: boolean;
  onCrear: (nombre: string, hora: number, minuto: number, dias: number[]) => Promise<void>;
  onEditar: (id: string, nombre: string, hora: number, minuto: number, dias: number[]) => Promise<void>;
  onAlternar: (id: string) => Promise<void>;
  onEliminar: (id: string) => Promise<void>;
  onVolver: () => void;
  onHablar: () => void;
  preparando: boolean;
};

function ajustar(valor: number, delta: number, maximo: number): number {
  return (valor + delta + maximo) % maximo;
}

// Gestión de alarmas de medicamentos (lista, creación y edición), con acento naranjo.
export function PantallaAlarmas({
  alarmas,
  cargando,
  onCrear,
  onEditar,
  onAlternar,
  onEliminar,
  onVolver,
  onHablar,
  preparando,
}: Props) {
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

  return (
    <PantallaConPie pie={<BotonHablar onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      <Text accessibilityRole="header" style={texto.titulo}>
        Mis alarmas
      </Text>

      <Boton
        texto="Nueva alarma"
        variante="naranja"
        icono="alarm"
        alto={92}
        tam={30}
        onPress={() => {
          setErrorLista('');
          setCreando(true);
        }}
      />

      {errorLista !== '' && (
        <View style={estilos.avisoError} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={28} color={COLORES.rojo} />
          <Text style={estilos.textoError}>{errorLista}</Text>
        </View>
      )}

      {cargando && <ActivityIndicator size="large" color={COLORES.naranja} />}

      {!cargando && alarmas.length === 0 && (
        <View style={[base.tarjeta, estilos.vacio]}>
          <View style={estilos.circuloNaranja}>
            <Ionicons name="alarm-outline" size={44} color={COLORES.naranja} />
          </View>
          <Text style={[estilos.nombreAlarma, texto.centrado]}>No tiene alarmas guardadas</Text>
          <Text style={[texto.parrafo, texto.centrado]}>Toque «Nueva alarma» para recordar cuándo tomar su medicina.</Text>
        </View>
      )}

      {alarmas.map((a) => (
        <View key={a.id} style={[base.tarjeta, estilos.tarjetaAlarma, a.activa && estilos.tarjetaActiva]}>
          <View style={estilos.fila}>
            <Text style={[estilos.horaGrande, !a.activa && { color: COLORES.gris }]}>
              {formatearHora(a.hora, a.minuto)}
            </Text>
            <View style={[estilos.estadoChip, { backgroundColor: a.activa ? COLORES.naranjaClaro : COLORES.fondoIcono }]}>
              <Ionicons
                name={a.activa ? 'notifications' : 'notifications-off'}
                size={24}
                color={a.activa ? COLORES.naranja : COLORES.gris}
              />
              <Text style={[estilos.estadoTexto, { color: a.activa ? COLORES.naranja : COLORES.gris }]}>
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
              <Ionicons name="create" size={24} color={COLORES.naranja} />
              <Text style={[estilos.textoAccion, { color: COLORES.naranja }]}>Editar</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={a.activa ? `Pausar alarma ${a.nombre}` : `Activar alarma ${a.nombre}`}
              onPress={() => alternarAlarma(a.id)}
              style={({ pressed }) => [
                estilos.botonAccion,
                { backgroundColor: a.activa ? COLORES.fondoIcono : COLORES.naranja },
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

          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Nombre de la alarma</Text>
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
              style={[estilos.entrada, enfocado && estilos.entradaNaranja]}
            />
          </View>

          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Horario</Text>
            <View style={[base.tarjeta, estilos.cajaHora]}>
              <Text style={estilos.horaSelector}>{formatearHora(hora, minuto)}</Text>
              <View style={estilos.filaControles}>
                <SelectorUnidad
                  etiqueta="Hora"
                  alRestar={() => setHora((h) => ajustar(h, -1, 24))}
                  alSumar={() => setHora((h) => ajustar(h, 1, 24))}
                />
                <SelectorUnidad
                  etiqueta="Minutos"
                  alRestar={() => setMinuto((m) => ajustar(m, -1, 60))}
                  alSumar={() => setMinuto((m) => ajustar(m, 1, 60))}
                />
              </View>
            </View>
          </View>

          <View style={estilos.campo}>
            <View style={estilos.fila}>
              <Text style={estilos.etiqueta}>Días que sonará</Text>
              <Pressable
                accessibilityRole="button"
                onPress={alternarTodos}
                style={({ pressed }) => [
                  estilos.botonTodos,
                  todosSeleccionados && { backgroundColor: COLORES.naranjaClaro, borderColor: COLORES.naranja },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[estilos.textoTodos, todosSeleccionados && { color: COLORES.naranja }]}>
                  {todosSeleccionados ? 'Quitar todos' : 'Todos'}
                </Text>
              </Pressable>
            </View>
            <View style={estilos.rejillaDias}>
              {DIAS_SEMANA.map((d) => {
                const activo = dias.includes(d.numero);
                return (
                  <Pressable
                    key={d.numero}
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    accessibilityLabel={d.largo}
                    onPress={() => alternarDia(d.numero)}
                    style={({ pressed }) => [
                      estilos.dia,
                      activo && estilos.diaActivo,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text style={[estilos.diaTexto, activo && { color: COLORES.blanco }]}>{d.corto}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {error !== '' && (
            <View style={estilos.avisoError} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={28} color={COLORES.rojo} />
              <Text style={estilos.textoError}>{error}</Text>
            </View>
          )}

          <View style={base.espacio} />
          <Boton
            texto={guardando ? 'Guardando...' : inicial ? 'Guardar cambios' : 'Guardar alarma'}
            variante="naranja"
            icono="alarm"
            alto={96}
            tam={30}
            onPress={guardar}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SelectorUnidad({
  etiqueta,
  alRestar,
  alSumar,
}: {
  etiqueta: string;
  alRestar: () => void;
  alSumar: () => void;
}) {
  return (
    <View style={estilos.unidad}>
      <Text style={estilos.unidadEtiqueta}>{etiqueta}</Text>
      <View style={estilos.unidadBotones}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Disminuir ${etiqueta}`}
          onPress={alRestar}
          style={({ pressed }) => [estilos.botonPaso, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="remove" size={32} color={COLORES.naranja} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${etiqueta}`}
          onPress={alSumar}
          style={({ pressed }) => [estilos.botonPaso, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="add" size={32} color={COLORES.naranja} />
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  circuloNaranja: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORES.naranjaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarjetaAlarma: { gap: 10 },
  tarjetaActiva: { borderColor: COLORES.naranja, borderWidth: 3 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  horaGrande: { fontFamily: FUENTE.negrita, fontSize: 38, color: COLORES.naranja },
  estadoChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  estadoTexto: { fontFamily: FUENTE.negrita, fontSize: 22 },
  nombreAlarma: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: COLORES.texto },
  accionesTarjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  botonAccion: {
    flex: 1,
    minWidth: '28%',
    minHeight: 64,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  botonEditar: { backgroundColor: COLORES.naranjaClaro, borderWidth: 2, borderColor: COLORES.naranja },
  botonBorrar: { backgroundColor: COLORES.rojoClaro },
  textoAccion: { fontFamily: FUENTE.negrita, fontSize: 22 },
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
  entradaNaranja: { borderColor: COLORES.naranja, borderWidth: 3 },
  cajaHora: { borderColor: COLORES.naranja, alignItems: 'center', gap: 16 },
  horaSelector: { fontFamily: FUENTE.negrita, fontSize: 48, color: COLORES.naranja },
  filaControles: { flexDirection: 'row', width: '100%', gap: 16 },
  unidad: { flex: 1, alignItems: 'center', gap: 8 },
  unidadEtiqueta: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  unidadBotones: { flexDirection: 'row', gap: 10 },
  botonPaso: {
    minWidth: 68,
    minHeight: 64,
    borderRadius: 18,
    backgroundColor: COLORES.naranjaClaro,
    borderWidth: 2,
    borderColor: COLORES.naranja,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonTodos: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    justifyContent: 'center',
  },
  textoTodos: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
  rejillaDias: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  dia: {
    minWidth: 72,
    minHeight: 64,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaActivo: { backgroundColor: COLORES.naranja, borderColor: COLORES.naranja },
  diaTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.texto },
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
