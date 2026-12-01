import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { guardarJson, leerJson } from '@/almacenamiento';
import type { Alarma } from '@/tipos';

const ARCHIVO_ALARMAS = 'alarmas.json';
const ARCHIVO_PREF = 'notificaciones_pref.json';
const ARCHIVO_TOMAS = 'tomas_hoy.json';
const CLAVE_WEB = 'asistente_mayores_alarmas';
const CLAVE_PREF_WEB = 'asistente_mayores_notif';
const CLAVE_TOMAS_WEB = 'asistente_mayores_tomas';
const CANAL_ALARMAS = 'alarmas-medicamentos';

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function fechaHoyClave(fecha = new Date()): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fechaHoyTexto(fecha = new Date()): string {
  return `Hoy es ${DIAS_LARGOS[fecha.getDay()]}, ${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
}

export function diaSemanaHoy(fecha = new Date()): number {
  return fecha.getDay() + 1; // 1 = Domingo .. 7 = Sábado
}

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
  const leido = await leerJson<unknown>(ARCHIVO_ALARMAS, CLAVE_WEB, []);
  return Array.isArray(leido) ? (leido as Alarma[]) : [];
}

async function leerNotificacionesActivas(): Promise<boolean> {
  const leido = await leerJson<{ activas?: unknown }>(ARCHIVO_PREF, CLAVE_PREF_WEB, {});
  return typeof leido?.activas === 'boolean' ? leido.activas : true;
}

type RegistroTomas = { fecha: string; tomas: Record<string, string> };

async function leerTomasHoy(): Promise<Record<string, string>> {
  const hoy = fechaHoyClave();
  const leido = await leerJson<Partial<RegistroTomas>>(ARCHIVO_TOMAS, CLAVE_TOMAS_WEB, {});
  if (leido?.fecha !== hoy || !leido.tomas || typeof leido.tomas !== 'object') return {};
  return leido.tomas;
}

async function guardarTomasHoy(tomas: Record<string, string>): Promise<void> {
  await guardarJson(ARCHIVO_TOMAS, CLAVE_TOMAS_WEB, { fecha: fechaHoyClave(), tomas });
}

async function verificarPermisoDispositivo(): Promise<{ granted: boolean; canAskAgain: boolean }> {
  if (Platform.OS === 'web') return { granted: true, canAskAgain: true };
  const res = await Notifications.getPermissionsAsync();
  return { granted: res.granted, canAskAgain: res.canAskAgain };
}

// Administra las alarmas de medicamentos (almacenamiento local y notificaciones programadas).
export function useAlarmas() {
  const [alarmas, setAlarmas] = useState<Alarma[]>([]);
  const [tomasHoy, setTomasHoy] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [notificacionesActivas, setNotificacionesActivas] = useState(true);
  const [permisoConcedido, setPermisoConcedido] = useState(false);
  const [puedePedirPermiso, setPuedePedirPermiso] = useState(true);

  const refrescarPermiso = async () => {
    const estado = await verificarPermisoDispositivo().catch(() => ({ granted: false, canAskAgain: true }));
    setPermisoConcedido(estado.granted);
    setPuedePedirPermiso(estado.canAskAgain);
    return estado.granted;
  };

  useEffect(() => {
    let activo = true;
    Promise.all([
      leerAlarmas(),
      leerTomasHoy(),
      leerNotificacionesActivas(),
      verificarPermisoDispositivo().catch(() => ({ granted: false, canAskAgain: true })),
    ])
      .then(([lista, tomas, activas, permiso]) => {
        if (!activo) return;
        setAlarmas(lista);
        setTomasHoy(tomas);
        setNotificacionesActivas(activas);
        setPermisoConcedido(permiso.granted);
        setPuedePedirPermiso(permiso.canAskAgain);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        refrescarPermiso();
        leerTomasHoy().then(setTomasHoy).catch(() => {});
      }
    });
    return () => {
      activo = false;
      sub.remove();
    };
  }, []);

  async function persistir(siguiente: Alarma[]) {
    await guardarJson(ARCHIVO_ALARMAS, CLAVE_WEB, siguiente);
    setAlarmas(siguiente);
  }

  async function habilitarPermiso(): Promise<boolean> {
    if (Platform.OS === 'web') {
      setPermisoConcedido(true);
      return true;
    }
    const res = await Notifications.requestPermissionsAsync();
    setPermisoConcedido(res.granted);
    setPuedePedirPermiso(res.canAskAgain);
    return res.granted;
  }

  async function cambiarNotificaciones(activar: boolean): Promise<void> {
    if (activar) {
      const permitido = await prepararNotificaciones();
      setPermisoConcedido(permitido);
      if (!permitido) {
        throw new Error('Primero debe habilitar los permisos de notificación en su teléfono.');
      }
      const actualizadas: Alarma[] = [];
      for (const a of alarmas) {
        if (a.activa) {
          await cancelarNotificaciones(a.notificacionIds);
          const ids = await programarNotificaciones(a.nombre, a.hora, a.minuto, a.dias);
          actualizadas.push({ ...a, notificacionIds: ids });
        } else {
          actualizadas.push(a);
        }
      }
      await persistir(actualizadas);
      await guardarJson(ARCHIVO_PREF, CLAVE_PREF_WEB, { activas: true });
      setNotificacionesActivas(true);
      return;
    }

    const pausadas: Alarma[] = [];
    for (const a of alarmas) {
      await cancelarNotificaciones(a.notificacionIds);
      pausadas.push({ ...a, notificacionIds: [] });
    }
    await persistir(pausadas);
    await guardarJson(ARCHIVO_PREF, CLAVE_PREF_WEB, { activas: false });
    setNotificacionesActivas(false);
  }

  async function crear(nombre: string, hora: number, minuto: number, dias: number[]): Promise<void> {
    let notificacionIds: string[] = [];
    if (notificacionesActivas) {
      const permitido = await prepararNotificaciones();
      setPermisoConcedido(permitido);
      if (!permitido) {
        throw new Error('Necesito permiso para mostrar notificaciones. Puede activarlo en los Ajustes del teléfono.');
      }
      notificacionIds = await programarNotificaciones(nombre, hora, minuto, dias);
    }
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

    let notificacionIds: string[] = [];
    if (notificacionesActivas) {
      const permitido = await prepararNotificaciones();
      setPermisoConcedido(permitido);
      if (!permitido) {
        throw new Error('Necesito permiso para mostrar notificaciones. Puede activarlo en los Ajustes del teléfono.');
      }
      notificacionIds = await programarNotificaciones(objetivo.nombre, objetivo.hora, objetivo.minuto, objetivo.dias);
    }
    await persistir(
      alarmas.map((a) => (a.id === id ? { ...a, activa: true, notificacionIds } : a))
    );
  }

  async function editar(id: string, nombre: string, hora: number, minuto: number, dias: number[]): Promise<void> {
    const objetivo = alarmas.find((a) => a.id === id);
    if (!objetivo) return;

    await cancelarNotificaciones(objetivo.notificacionIds);
    let notificacionIds: string[] = [];
    if (objetivo.activa && notificacionesActivas) {
      const permitido = await prepararNotificaciones();
      setPermisoConcedido(permitido);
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

  async function marcarTomada(id: string): Promise<void> {
    const ahora = new Date();
    const siguiente = { ...tomasHoy, [id]: formatearHora(ahora.getHours(), ahora.getMinutes()) };
    await guardarTomasHoy(siguiente);
    setTomasHoy(siguiente);
  }

  async function desmarcarTomada(id: string): Promise<void> {
    const siguiente = { ...tomasHoy };
    delete siguiente[id];
    await guardarTomasHoy(siguiente);
    setTomasHoy(siguiente);
  }

  return {
    alarmas,
    tomasHoy,
    cargando,
    notificacionesActivas,
    permisoConcedido,
    puedePedirPermiso,
    habilitarPermiso,
    cambiarNotificaciones,
    crear,
    editar,
    alternar,
    eliminar,
    marcarTomada,
    desmarcarTomada,
  };
}
