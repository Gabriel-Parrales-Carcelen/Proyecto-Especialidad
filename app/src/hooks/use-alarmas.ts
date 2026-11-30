import { File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { Alarma } from '@/tipos';

const ARCHIVO_ALARMAS = 'alarmas.json';
const CLAVE_WEB = 'asistente_mayores_alarmas';
const CANAL_ALARMAS = 'alarmas-medicamentos';

export const DIAS_SEMANA = [
  { numero: 2, corto: 'Lun', largo: 'lunes' },
  { numero: 3, corto: 'Mar', largo: 'martes' },
  { numero: 4, corto: 'Mié', largo: 'miércoles' },
  { numero: 5, corto: 'Jue', largo: 'jueves' },
  { numero: 6, corto: 'Vie', largo: 'viernes' },
  { numero: 7, corto: 'Sáb', largo: 'sábado' },
  { numero: 1, corto: 'Dom', largo: 'domingo' },
] as const;

export function formatearHora(hora: number, minuto: number): string {
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
}

export function resumirDias(dias: number[]): string {
  if (dias.length === DIAS_SEMANA.length) return 'Todos los días';
  return DIAS_SEMANA.filter((d) => dias.includes(d.numero))
    .map((d) => d.corto)
    .join(', ');
}

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buscarAlarma(
  alarmas: Alarma[],
  nombre?: string,
  hora?: number | null,
  minuto?: number | null
): Alarma | null {
  if (alarmas.length === 0) return null;
  const nombreNorm = nombre ? normalizarTexto(nombre) : '';
  let candidatas = alarmas;

  if (nombreNorm) {
    const porNombre = candidatas.filter((a) => {
      const actual = normalizarTexto(a.nombre);
      return actual.includes(nombreNorm) || nombreNorm.includes(actual);
    });
    if (porNombre.length > 0) candidatas = porNombre;
    else if (hora === null || hora === undefined) return null;
  }

  if (hora !== null && hora !== undefined) {
    const porHora = candidatas.filter((a) => a.hora === hora);
    if (porHora.length === 0) return null;
    if (minuto !== null && minuto !== undefined) {
      const exacta = porHora.find((a) => a.minuto === minuto);
      if (exacta) return exacta;
    }
    return porHora[0];
  }

  if (!nombreNorm && alarmas.length > 1) return null;
  return candidatas[0] ?? null;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function prepararNotificaciones(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL_ALARMAS, {
      name: 'Alarmas de medicamentos',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
    });
  }
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

async function programarNotificaciones(nombre: string, hora: number, minuto: number, dias: number[]): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  const horaTexto = formatearHora(hora, minuto);
  const cuerpo = `Son las ${horaTexto}, debe tomar su medicamento`;
  const ids: string[] = [];

  for (const weekday of dias) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Alarma: ${nombre}`,
        body: cuerpo,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        interruptionLevel: 'timeSensitive',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: Platform.OS === 'android' ? CANAL_ALARMAS : undefined,
        weekday,
        hour: hora,
        minute: minuto,
        delivery: Platform.OS === 'android' ? 'alarmClock' : undefined,
      },
    });
    ids.push(id);
  }
  return ids;
}

async function cancelarNotificaciones(ids: string[]): Promise<void> {
  if (Platform.OS === 'web') return;
  for (const id of ids) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  }
}

async function leerAlarmas(): Promise<Alarma[]> {
  try {
    let contenido: string | null = null;
    if (Platform.OS === 'web') {
      contenido = typeof window !== 'undefined' ? window.localStorage.getItem(CLAVE_WEB) : null;
    } else {
      const archivo = new File(Paths.document, ARCHIVO_ALARMAS);
      if (!archivo.exists) return [];
      contenido = await archivo.text();
    }
    if (!contenido) return [];
    const parseado: unknown = JSON.parse(contenido);
    return Array.isArray(parseado) ? (parseado as Alarma[]) : [];
  } catch {
    return [];
  }
}

async function guardarAlarmas(alarmas: Alarma[]): Promise<void> {
  const contenido = JSON.stringify(alarmas);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.setItem(CLAVE_WEB, contenido);
    return;
  }
  const archivo = new File(Paths.document, ARCHIVO_ALARMAS);
  await archivo.write(contenido);
}

// Administra las alarmas de medicamentos (almacenamiento local y notificaciones programadas).
export function useAlarmas() {
  const [alarmas, setAlarmas] = useState<Alarma[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    leerAlarmas()
      .then((lista) => {
        if (activo) setAlarmas(lista);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  async function persistir(siguiente: Alarma[]) {
    await guardarAlarmas(siguiente);
    setAlarmas(siguiente);
  }

  async function crear(nombre: string, hora: number, minuto: number, dias: number[]): Promise<void> {
    const permitido = await prepararNotificaciones();
    if (!permitido) {
      throw new Error('Necesito permiso para mostrar notificaciones. Puede activarlo en los Ajustes del teléfono.');
    }
    const notificacionIds = await programarNotificaciones(nombre, hora, minuto, dias);
    const nueva: Alarma = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nombre,
      hora,
      minuto,
      dias,
      activa: true,
      notificacionIds,
    };
    await persistir([nueva, ...alarmas]);
  }

  async function alternar(id: string): Promise<void> {
    const objetivo = alarmas.find((a) => a.id === id);
    if (!objetivo) return;

    if (objetivo.activa) {
      await cancelarNotificaciones(objetivo.notificacionIds);
      await persistir(
        alarmas.map((a) => (a.id === id ? { ...a, activa: false, notificacionIds: [] } : a))
      );
      return;
    }

    const permitido = await prepararNotificaciones();
    if (!permitido) {
      throw new Error('Necesito permiso para mostrar notificaciones. Puede activarlo en los Ajustes del teléfono.');
    }
    const notificacionIds = await programarNotificaciones(objetivo.nombre, objetivo.hora, objetivo.minuto, objetivo.dias);
    await persistir(
      alarmas.map((a) => (a.id === id ? { ...a, activa: true, notificacionIds } : a))
    );
  }

  async function editar(id: string, nombre: string, hora: number, minuto: number, dias: number[]): Promise<void> {
    const objetivo = alarmas.find((a) => a.id === id);
    if (!objetivo) return;

    await cancelarNotificaciones(objetivo.notificacionIds);
    let notificacionIds: string[] = [];
    if (objetivo.activa) {
      const permitido = await prepararNotificaciones();
      if (!permitido) {
        throw new Error('Necesito permiso para mostrar notificaciones. Puede activarlo en los Ajustes del teléfono.');
      }
      notificacionIds = await programarNotificaciones(nombre, hora, minuto, dias);
    }

    await persistir(
      alarmas.map((a) => (a.id === id ? { ...a, nombre, hora, minuto, dias, notificacionIds } : a))
    );
  }

  async function eliminar(id: string): Promise<void> {
    const objetivo = alarmas.find((a) => a.id === id);
    if (objetivo) await cancelarNotificaciones(objetivo.notificacionIds);
    await persistir(alarmas.filter((a) => a.id !== id));
  }

  return { alarmas, cargando, crear, editar, alternar, eliminar };
}
