import { useEffect, useState } from 'react';

import { guardarJson, leerJson } from '@/almacenamiento';
import { EDAD_MAXIMA, EDAD_MINIMA, LARGO_MAX_NOMBRE } from '@/config';
import type { Perfil } from '@/tipos';

const ARCHIVO_PERFIL = 'perfil.json';
const CLAVE_WEB = 'asistente_mayores_perfil';

function esPerfilValido(dato: unknown): dato is Perfil {
  if (!dato || typeof dato !== 'object') return false;
  const { nombre, edad, fotoUri } = dato as Record<string, unknown>;
  return (
    typeof nombre === 'string' &&
    nombre.trim().length > 0 &&
    nombre.trim().length <= LARGO_MAX_NOMBRE &&
    typeof edad === 'number' &&
    Number.isInteger(edad) &&
    edad >= EDAD_MINIMA &&
    edad <= EDAD_MAXIMA &&
    (fotoUri === undefined || typeof fotoUri === 'string')
  );
}

// Carga y guarda localmente el perfil de la persona (solo en este teléfono).
export function usePerfil() {
  const [datos, setDatos] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    leerJson<unknown>(ARCHIVO_PERFIL, CLAVE_WEB, null)
      .then((leido) => {
        if (activo) setDatos(esPerfilValido(leido) ? leido : null);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  async function guardar(nuevo: Perfil): Promise<void> {
    await guardarJson(ARCHIVO_PERFIL, CLAVE_WEB, nuevo);
    setDatos(nuevo);
  }

  async function actualizar(cambios: Partial<Pick<Perfil, 'nombre' | 'fotoUri'>>): Promise<void> {
    if (!datos) return;
    const actualizado: Perfil = {
      ...datos,
      ...cambios,
      nombre: (cambios.nombre ?? datos.nombre).trim().replace(/\s+/g, ' ').slice(0, LARGO_MAX_NOMBRE),
    };
    await guardarJson(ARCHIVO_PERFIL, CLAVE_WEB, actualizado);
    setDatos(actualizado);
  }

  return { datos, cargando, guardar, actualizar };
}
