import { useState } from 'react';
import { AudioModule, setAudioModeAsync, useAudioRecorder } from 'expo-audio';

import { conLimite, enviarAudio } from '@/api';
import { AVISO_LENTO_MS, LIMITES_MS, SEGUNDOS_MAXIMOS_GRABACION } from '@/config';
import type { EstadoVoz, RespuestaVoz } from '@/tipos';
import { OPCIONES_GRABACION } from '@/voz/grabacion';
import { callar } from '@/voz/habla';

type Props = {
  alResponder: (respuesta: RespuestaVoz) => void;
  alFallar: (mensaje: string, detalle: string) => void;
};

const MODO_GRABANDO = { allowsRecording: true, playsInSilentMode: true };
const MODO_REPRODUCIENDO = { allowsRecording: false, playsInSilentMode: true };

const detalleDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Maneja todo el ciclo de voz: empezar a grabar, terminar (enviar al servidor) o cancelar.
export function useVoz({ alResponder, alFallar }: Props) {
  const grabador = useAudioRecorder(OPCIONES_GRABACION);
  const [estado, setEstado] = useState<EstadoVoz>('quieto');
  const [lento, setLento] = useState(false); // true si el servidor tarda en responder

  async function empezar() {
    if (estado !== 'quieto') return;
    try {
      setEstado('preparando');
      callar();
      const permiso = await conLimite(AudioModule.requestRecordingPermissionsAsync(), LIMITES_MS.permisoMicrofono, 'permiso del micrófono');
      if (!permiso.granted) {
        setEstado('quieto');
        alFallar('Necesito permiso para usar el micrófono. Puede activarlo en los Ajustes del teléfono.', '');
        return;
      }
      await conLimite(setAudioModeAsync(MODO_GRABANDO), LIMITES_MS.pasoDeAudio, 'configurar el audio');
      await conLimite(grabador.prepareToRecordAsync(), LIMITES_MS.pasoDeAudio, 'preparar el grabador');
      grabador.record({ forDuration: SEGUNDOS_MAXIMOS_GRABACION });
      setEstado('escuchando');
    } catch (e) {
      console.warn('[voz] no se pudo empezar a grabar', e);
      setEstado('quieto');
      alFallar('No pude usar el micrófono. Intente de nuevo.', detalleDe(e));
    }
  }

  async function cancelar() {
    try {
      await grabador.stop();
    } catch {}
    setAudioModeAsync(MODO_REPRODUCIENDO).catch(() => {});
    setEstado('quieto');
  }

  async function terminar() {
    if (estado !== 'escuchando') return;
    setEstado('procesando');
    setLento(false);
    const aviso = setTimeout(() => setLento(true), AVISO_LENTO_MS);
    try {
      await conLimite(grabador.stop(), LIMITES_MS.pasoDeAudio, 'detener la grabación');
      await conLimite(setAudioModeAsync(MODO_REPRODUCIENDO), LIMITES_MS.pasoDeAudio, 'restablecer el audio');
      if (!grabador.uri) throw new Error('La grabación no generó ningún archivo');
      const respuesta = await enviarAudio(grabador.uri);
      setEstado('quieto');
      alResponder(respuesta);
    } catch (e) {
      console.warn('[voz] no se pudo procesar el audio', e);
      setEstado('quieto');
      alFallar('No pude escuchar bien. Revise que tenga internet e intente de nuevo.', detalleDe(e));
    } finally {
      clearTimeout(aviso);
      setLento(false);
    }
  }

  return { estado, lento, empezar, terminar, cancelar };
}
