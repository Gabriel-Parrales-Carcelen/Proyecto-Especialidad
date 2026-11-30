import { ActivityIndicator, Text } from 'react-native';

import { Boton, BotonHablar } from '@/componentes/boton';
import { PantallaConPie } from '@/componentes/marco';
import { FiltroOrdenPrecios, ListaTramites, ordenarMedicamentos, TarjetaMedicamento } from '@/componentes/tarjetas';
import { texto } from '@/estilos';
import { COLORES } from '@/tema';
import type { Destino, Medicamento, OrdenPrecio, Tramite } from '@/tipos';

type Props = {
  destino: Destino;
  medicamentos: Medicamento[];
  tramites: Tramite[];
  orden: OrdenPrecio;
  onCambiarOrden: (orden: OrdenPrecio) => void;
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
  orden,
  onCambiarOrden,
  cargando,
  error,
  onVolver,
  onHablar,
  preparando,
}: Props) {
  const listaOrdenada = destino === 'medicamentos' ? ordenarMedicamentos(medicamentos, orden) : [];

  return (
    <PantallaConPie pie={<BotonHablar onPress={onHablar} preparando={preparando} />}>
      <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
      <Text accessibilityRole="header" style={texto.titulo}>
        {destino === 'medicamentos' ? 'Medicamentos' : 'Trámites'}
      </Text>
      {destino === 'medicamentos' && !cargando && medicamentos.length > 0 && (
        <FiltroOrdenPrecios orden={orden} onCambiar={onCambiarOrden} />
      )}
      {cargando && <ActivityIndicator size="large" color={COLORES.azul} />}
      {error !== '' && <Text style={texto.error}>{error}</Text>}
      {destino === 'medicamentos' && listaOrdenada.map((m) => <TarjetaMedicamento key={m.id} m={m} orden={orden} />)}
      {destino === 'tramites' && <ListaTramites tramites={tramites} />}
    </PantallaConPie>
  );
}
