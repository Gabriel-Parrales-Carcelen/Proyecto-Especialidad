import { ActivityIndicator, Text, View } from 'react-native';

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
import { COLORES } from '@/tema';
import type { Destino, FiltrosMedicamentos, Medicamento, Tramite } from '@/tipos';

type Props = {
  destino: Destino;
  medicamentos: Medicamento[];
  tramites: Tramite[];
  filtros: FiltrosMedicamentos;
  onCambiarFiltros: (filtros: FiltrosMedicamentos) => void;
  cargando: boolean;
  error: string;
  onVolver: () => void;
  onHablar: () => void;
  preparando: boolean;
};

// Lista de medicamentos o de trámites
export function PantallaCatalogo({
  destino,
  medicamentos,
  tramites,
  filtros,
  onCambiarFiltros,
  cargando,
  error,
  onVolver,
  onHablar,
  preparando,
}: Props) {
  const listaFiltrada = destino === 'medicamentos' ? filtrarYOrdenarMedicamentos(medicamentos, filtros) : [];

  return (
    <PantallaConPie pie={<BotonHablar onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      <Text accessibilityRole="header" style={texto.titulo}>
        {destino === 'medicamentos' ? 'Medicamentos' : 'Trámites'}
      </Text>
      {destino === 'medicamentos' && !cargando && medicamentos.length > 0 && (
        <BotonFiltros filtros={filtros} onCambiar={onCambiarFiltros} />
      )}
      {cargando && <ActivityIndicator size="large" color={COLORES.azul} />}
      {error !== '' && <Text style={texto.error}>{error}</Text>}
      {destino === 'medicamentos' && !cargando && medicamentos.length > 0 && listaFiltrada.length === 0 && (
        <View style={[base.tarjeta, { gap: 12 }]}>
          <Text style={texto.subtitulo}>No hay medicamentos con esos filtros.</Text>
          <Boton
            texto="Limpiar filtros"
            variante="celeste"
            icono="refresh"
            alto={68}
            tam={24}
            onPress={() => onCambiarFiltros(FILTROS_INICIALES)}
          />
        </View>
      )}
      {destino === 'medicamentos' && listaFiltrada.length > 0 && (
        <ListaMedicamentos medicamentos={listaFiltrada} orden={filtros.orden} />
      )}
      {destino === 'tramites' && <ListaTramites tramites={tramites} />}
    </PantallaConPie>
  );
}
