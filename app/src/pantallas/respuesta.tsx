import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, BotonHablar } from '@/componentes/boton';
import { PantallaConPie } from '@/componentes/marco';
import {
  BotonFiltros,
  FILTROS_INICIALES,
  filtrarYOrdenarMedicamentos,
  ListaMedicamentos,
  ListaTramites,
} from '@/componentes/tarjetas';
import { base, texto } from '@/estilos';
import { formatearHora, resumirDias } from '@/hooks/use-alarmas';
import { COLORES, FUENTE } from '@/tema';
import type { FiltrosMedicamentos, Medicamento, RespuestaVoz, Tramite } from '@/tipos';

type Props = {
  respuesta: RespuestaVoz;
  filtros: FiltrosMedicamentos;
  onCambiarFiltros: (filtros: FiltrosMedicamentos) => void;
  onVolver: () => void;
  onHablar: () => void;
  onRepetir: () => void;
  onVerAlarmas: () => void;
  onConfirmarEliminar: (id: string) => void;
  onCancelarEliminar: () => void;
  preparando: boolean;
};

// Lo que la persona dijo, la respuesta del asistente y los resultados
export function PantallaRespuesta({
  respuesta,
  filtros,
  onCambiarFiltros,
  onVolver,
  onHablar,
  onRepetir,
  onVerAlarmas,
  onConfirmarEliminar,
  onCancelarEliminar,
  preparando,
}: Props) {
  const alarmaMostrada =
    respuesta.alarmaObjetivo ??
    (respuesta.alarma && respuesta.alarma.hora !== null
      ? {
          nombre: respuesta.alarma.nombre || 'Medicamento',
          hora: respuesta.alarma.hora,
          minuto: respuesta.alarma.minuto ?? 0,
          dias: respuesta.alarma.dias ?? [],
          activa: true,
        }
      : null);

  const esAlarmaGuardada = respuesta.accion === 'crear_alarma' || respuesta.accion === 'editar_alarma';
  const medicamentosFiltrados =
    respuesta.accion === 'buscar_medicamento'
      ? filtrarYOrdenarMedicamentos(respuesta.resultados as Medicamento[], filtros)
      : [];

  return (
    <PantallaConPie pie={<BotonHablar texto="Hablar otra vez" alto={96} onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      {respuesta.transcripcion !== '' && (
        <View style={[base.tarjeta, { paddingVertical: 14 }]}>
          <Text style={texto.parrafo}>Escuché: «{respuesta.transcripcion}»</Text>
        </View>
      )}
      <View style={estilos.mensaje}>
        <Text accessibilityRole="header" style={estilos.mensajeTexto}>
          {respuesta.mensaje}
        </Text>
        <Boton texto="Escuchar de nuevo" variante="blanco" icono="volume-high" alto={72} tam={26} onPress={onRepetir} />
      </View>
      {esAlarmaGuardada && alarmaMostrada && (
        <View style={[base.tarjeta, estilos.tarjetaAlarma]}>
          <View style={estilos.filaAlarma}>
            <Text style={estilos.horaAlarma}>
              {formatearHora(alarmaMostrada.hora, alarmaMostrada.minuto)}
            </Text>
            <View style={estilos.chipAlarma}>
              <Ionicons name={alarmaMostrada.activa ? 'notifications' : 'notifications-off'} size={24} color={COLORES.celeste} />
              <Text style={estilos.chipAlarmaTexto}>{alarmaMostrada.activa ? 'Activa' : 'Pausada'}</Text>
            </View>
          </View>
          <Text style={estilos.nombreAlarma}>{alarmaMostrada.nombre}</Text>
          {alarmaMostrada.dias.length > 0 && <Text style={texto.parrafo}>{resumirDias(alarmaMostrada.dias)}</Text>}
          <Boton texto="Ver mis alarmas" variante="celeste" icono="alarm" alto={80} tam={25} onPress={onVerAlarmas} />
        </View>
      )}
      {respuesta.accion === 'eliminar_alarma' && respuesta.alarmaObjetivo && (
        <View style={[base.tarjeta, estilos.tarjetaAlarma]}>
          <View style={estilos.filaAlarma}>
            <Text style={estilos.horaAlarma}>
              {formatearHora(respuesta.alarmaObjetivo.hora, respuesta.alarmaObjetivo.minuto)}
            </Text>
          </View>
          <Text style={estilos.nombreAlarma}>{respuesta.alarmaObjetivo.nombre}</Text>
          <Text style={texto.parrafo}>{resumirDias(respuesta.alarmaObjetivo.dias)}</Text>
          <Boton
            texto="Sí, borrar alarma"
            variante="celeste"
            icono="trash"
            alto={88}
            tam={25}
            onPress={() => onConfirmarEliminar(respuesta.alarmaObjetivo!.id)}
          />
          <Boton texto="No, mantener" variante="azul" icono="close" alto={76} tam={24} onPress={onCancelarEliminar} />
        </View>
      )}
      {(esAlarmaGuardada || respuesta.accion === 'eliminar_alarma') && !alarmaMostrada && !respuesta.alarmaObjetivo && (
        <Boton texto="Ver mis alarmas" variante="celeste" icono="alarm" alto={80} tam={28} onPress={onVerAlarmas} />
      )}
      {respuesta.accion === 'buscar_medicamento' && respuesta.resultados.length > 0 && (
        <>
          <BotonFiltros filtros={filtros} onCambiar={onCambiarFiltros} />
          {medicamentosFiltrados.length === 0 ? (
            <View style={[base.tarjeta, { gap: 12 }]}>
              <Text style={texto.subtitulo}>No hay resultados con esos filtros.</Text>
              <Boton
                texto="Limpiar filtros"
                variante="celeste"
                icono="refresh"
                alto={68}
                tam={24}
                onPress={() => onCambiarFiltros(FILTROS_INICIALES)}
              />
            </View>
          ) : (
            <ListaMedicamentos
              medicamentos={medicamentosFiltrados}
              orden={filtros.orden}
              farmaciaDestacada={respuesta.farmacia}
            />
          )}
        </>
      )}
      {respuesta.accion === 'ver_tramite' && <ListaTramites tramites={respuesta.resultados as Tramite[]} />}
    </PantallaConPie>
  );
}

const estilos = StyleSheet.create({
  mensaje: { backgroundColor: COLORES.azul, borderRadius: 24, padding: 24, gap: 16 },
  mensajeTexto: { fontFamily: FUENTE.negrita, fontSize: 32, lineHeight: 40, color: COLORES.blanco },
  tarjetaAlarma: { borderColor: COLORES.celeste, borderWidth: 3, gap: 10 },
  filaAlarma: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  horaAlarma: { fontFamily: FUENTE.negrita, fontSize: 38, color: COLORES.celeste },
  chipAlarma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORES.celesteClaro,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipAlarmaTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.celeste },
  nombreAlarma: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: COLORES.texto },
});
