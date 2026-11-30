import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export async function leerJson<T>(nombreArchivo: string, claveWeb: string, defecto: T): Promise<T> {
  try {
    let contenido: string | null = null;
    if (Platform.OS === 'web') {
      contenido = typeof window !== 'undefined' ? window.localStorage.getItem(claveWeb) : null;
    } else {
      const archivo = new File(Paths.document, nombreArchivo);
      if (!archivo.exists) return defecto;
      contenido = await archivo.text();
    }
    if (!contenido) return defecto;
    return JSON.parse(contenido) as T;
  } catch {
    return defecto;
  }
}

export async function guardarJson(nombreArchivo: string, claveWeb: string, valor: unknown): Promise<void> {
  const contenido = JSON.stringify(valor);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.setItem(claveWeb, contenido);
    return;
  }
  const archivo = new File(Paths.document, nombreArchivo);
  await archivo.write(contenido);
}
