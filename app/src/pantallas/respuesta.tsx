import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, BotonHablar } from '@/componentes/boton';
import { PantallaConPie } from '@/componentes/marco';
import { ListaTramites, TarjetaMedicamento } from '@/componentes/tarjetas';
import { base, texto } from '@/estilos';
import { formatearHora, resumirDias } from '@/hooks/use-alarmas';
import { COLORES, FUENTE } from '@/tema';
import type { Medicamento, RespuestaVoz, Tramite } from '@/tipos';

type Props = {
  respuesta: RespuestaVoz;
  onVolver: () => void;
  onHablar: () => void;
  onRepetir: () => void;
  onVerAlarmas: () => void;
  preparando: boolean;
};

// Lo que la persona dijo, la respuesta del asistente y los resultados
export function PantallaRespuesta({ respuesta, onVolver, onHablar, onRepetir, onVerAlarmas, preparando }: Props) {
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
      {respuesta.accion === 'crear_alarma' && respuesta.alarma && (
        <View style={[base.tarjeta, estilos.tarjetaAlarma]}>
          <View style={estilos.filaAlarma}>
            <Text style={estilos.horaAlarma}>
              {formatearHora(respuesta.alarma.hora, respuesta.alarma.minuto)}
            </Text>
            <View style={estilos.chipAlarma}>
              <Ionicons name="notifications" size={24} color={COLORES.naranja} />
              <Text style={estilos.chipAlarmaTexto}>Activa</Text>
            </View>
          </View>
          <Text style={estilos.nombreAlarma}>{respuesta.alarma.nombre}</Text>
          <Text style={texto.parrafo}>{resumirDias(respuesta.alarma.dias)}</Text>
          <Boton texto="Ver mis alarmas" variante="naranja" icono="alarm" alto={80} tam={28} onPress={onVerAlarmas} />
        </View>
      )}
      {respuesta.accion === 'buscar_medicamento' &&
        (respuesta.resultados as Medicamento[]).map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
      {respuesta.accion === 'ver_tramite' && <ListaTramites tramites={respuesta.resultados as Tramite[]} />}
    </PantallaConPie>
  );
}

const estilos = StyleSheet.create({
  mensaje: { backgroundColor: COLORES.azul, borderRadius: 24, padding: 24, gap: 16 },
  mensajeTexto: { fontFamily: FUENTE.negrita, fontSize: 32, lineHeight: 40, color: COLORES.blanco },
  tarjetaAlarma: { borderColor: COLORES.naranja, borderWidth: 3, gap: 10 },
  filaAlarma: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  horaAlarma: { fontFamily: FUENTE.negrita, fontSize: 38, color: COLORES.naranja },
  chipAlarma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORES.naranjaClaro,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipAlarmaTexto: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.naranja },
  nombreAlarma: { fontFamily: FUENTE.negrita, fontSize: 28, lineHeight: 34, color: COLORES.texto },
});
