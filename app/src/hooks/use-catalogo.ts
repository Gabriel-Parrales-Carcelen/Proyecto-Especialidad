import { useState } from 'react';

import { obtenerLista } from '@/api';
import type { Destino, Medicamento, Tramite } from '@/tipos';

// Carga las listas de medicamentos y trámites desde el servidor.
export function useCatalogo() {
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [tramites, setTramites] = useState<Tramite[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function cargar(destino: Destino) {
    setCargando(true);
    setError('');
    try {
      if (destino === 'medicamentos') setMedicamentos(await obtenerLista<Medicamento>(destino));
      else setTramites(await obtenerLista<Tramite>(destino));
    } catch {
      setError('No pude conectarme. Revise que tenga internet e intente de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  return { medicamentos, tramites, cargando, error, cargar };
}
