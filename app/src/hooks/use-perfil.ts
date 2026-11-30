import { File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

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

async function leerPerfilGuardado(): Promise<Perfil | null> {
  try {
    let contenido: string | null = null;
    if (Platform.OS === 'web') {
      contenido = typeof window !== 'undefined' ? window.localStorage.getItem(CLAVE_WEB) : null;
    } else {
      const archivo = new File(Paths.document, ARCHIVO_PERFIL);
      if (!archivo.exists) return null;
      contenido = await archivo.text();
    }
    if (!contenido) return null;
    const parseado: unknown = JSON.parse(contenido);
    return esPerfilValido(parseado) ? parseado : null;
  } catch {
    return null;
  }
}

async function escribirPerfil(perfil: Perfil): Promise<void> {
  const contenido = JSON.stringify(perfil);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.setItem(CLAVE_WEB, contenido);
    return;
  }
  const archivo = new File(Paths.document, ARCHIVO_PERFIL);
  await archivo.write(contenido);
}

// Carga y guarda localmente el nombre y edad de la persona (solo en este teléfono).
export function usePerfil() {
  const [datos, setDatos] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    leerPerfilGuardado()
      .then((perfil) => {
        if (activo) setDatos(perfil);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  async function guardar(nuevo: Perfil): Promise<void> {
    await escribirPerfil(nuevo);
    setDatos(nuevo);
  }

  async function actualizar(cambios: Partial<Pick<Perfil, 'nombre' | 'fotoUri'>>): Promise<void> {
    if (!datos) return;
    const actualizado: Perfil = {
      ...datos,
      ...cambios,
      nombre: (cambios.nombre ?? datos.nombre).trim().replace(/\s+/g, ' ').slice(0, LARGO_MAX_NOMBRE),
    };
    await escribirPerfil(actualizado);
    setDatos(actualizado);
  }

  return { datos, cargando, guardar, actualizar };
}
