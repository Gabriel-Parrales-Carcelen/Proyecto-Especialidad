import { API_URL, LIMITES_MS } from '@/config';
import { TIPO_AUDIO } from '@/voz/grabacion';
import type { Destino, RespuestaVoz } from '@/tipos';

// Si un paso se queda esperando más de la cuenta, falla con un mensaje que dice cuál fue
export function conLimite<T>(promesa: Promise<T>, ms: number, paso: string): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<T>((_, rechazar) =>
      setTimeout(() => rechazar(new Error(`Se quedó esperando en: ${paso}`)), ms)
    ),
  ]);
}

// El servidor gratuito se duerme si nadie lo usa: este aviso lo despierta.
export function despertarServidor() {
  fetch(`${API_URL}/salud`).catch(() => {});
}

export async function obtenerLista<T>(destino: Destino): Promise<T[]> {
  const respuesta = await conLimite(fetch(`${API_URL}/${destino}`), LIMITES_MS.servidor, 'respuesta del servidor');
  if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}`);
  return respuesta.json();
}

export async function enviarAudio(uri: string): Promise<RespuestaVoz> {
  const archivo = await conLimite(fetch(uri), LIMITES_MS.pasoDeAudio, 'leer el archivo grabado');
  const audio = await archivo.blob();
  const respuesta = await conLimite(
    fetch(`${API_URL}/voz/audio`, { method: 'POST', headers: { 'Content-Type': TIPO_AUDIO }, body: audio }),
    LIMITES_MS.servidor,
    'respuesta del servidor'
  );
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos?.error || `El servidor respondió ${respuesta.status}`);
  return datos as RespuestaVoz;
}
