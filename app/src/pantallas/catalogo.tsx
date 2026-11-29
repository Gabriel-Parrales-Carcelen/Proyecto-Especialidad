import { ActivityIndicator, Text } from 'react-native';

import { Boton, BotonHablar } from '@/componentes/boton';
import { PantallaConPie } from '@/componentes/marco';
import { ListaTramites, TarjetaMedicamento } from '@/componentes/tarjetas';
import { texto } from '@/estilos';
import { COLORES } from '@/tema';
import type { Medicamento, Tramite } from '@/tipos';

type Props = {
  destino: 'medicamentos' | 'tramites';
  medicamentos: Medicamento[];
  tramites: Tramite[];
  cargando: boolean;
  error: string;
  onVolver: () => void;
  onHablar: () => void;
  preparando: boolean;
};

// Lista de medicamentos o de trámites
export function PantallaCatalogo({ destino, medicamentos, tramites, cargando, error, onVolver, onHablar, preparando }: Props) {
  return (
    <PantallaConPie pie={<BotonHablar onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      <Text accessibilityRole="header" style={texto.titulo}>
        {destino === 'medicamentos' ? 'Medicamentos' : 'Trámites'}
      </Text>
      {cargando && <ActivityIndicator size="large" color={COLORES.azul} />}
      {error !== '' && <Text style={texto.error}>{error}</Text>}
      {destino === 'medicamentos' && medicamentos.map((m) => <TarjetaMedicamento key={m.id} m={m} />)}
      {destino === 'tramites' && <ListaTramites tramites={tramites} />}
    </PantallaConPie>
  );
}
