import { StyleSheet, Text, View } from 'react-native';

import { Boton, BotonHablar } from '@/componentes/boton';
import { PantallaConPie } from '@/componentes/marco';
import { ListaTramites, TarjetaMedicamento } from '@/componentes/tarjetas';
import { texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Medicamento, RespuestaVoz, Tramite } from '@/tipos';

type Props = {
  respuesta: RespuestaVoz;
  onVolver: () => void;
  onHablar: () => void;
  onRepetir: () => void;
  preparando: boolean;
};

// Lo que la persona dijo, la respuesta del asistente y los resultados
export function PantallaRespuesta({ respuesta, onVolver, onHablar, onRepetir, preparando }: Props) {
  return (
    <PantallaConPie pie={<BotonHablar texto="Hablar otra vez" alto={96} onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      {respuesta.transcripcion !== '' && (
        <View style={estilos.escuche}>
          <Text style={texto.parrafo}>Escuché: «{respuesta.transcripcion}»</Text>
        </View>
      )}
      <View style={estilos.mensaje}>
        <Text accessibilityRole="header" style={estilos.mensajeTexto}>
          {respuesta.mensaje}
        </Text>
        <Boton texto="Escuchar de nuevo" variante="blanco" icono="volume-high" alto={72} tam={26} onPress={onRepetir} />
      </View>
      {respuesta.accion === 'buscar_medicamento' &&
        (respuesta.resultados as Medicamento[]).map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
      {respuesta.accion === 'ver_tramite' && <ListaTramites tramites={respuesta.resultados as Tramite[]} />}
    </PantallaConPie>
  );
}

const estilos = StyleSheet.create({
  escuche: { backgroundColor: COLORES.blanco, borderWidth: 2, borderColor: COLORES.borde, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 20 },
  mensaje: { backgroundColor: COLORES.azul, borderRadius: 24, padding: 24, gap: 16 },
  mensajeTexto: { fontFamily: FUENTE.negrita, fontSize: 32, lineHeight: 40, color: COLORES.blanco },
});
