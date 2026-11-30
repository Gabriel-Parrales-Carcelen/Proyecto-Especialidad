import Constants from 'expo-constants';

// Servidor que está en internet (Render): permite usar la app en cualquier celular.
const SERVIDOR_EN_INTERNET = 'https://proyecto-especialidad-hjpd.onrender.com';

// Poner en true SOLO al desarrollar con Expo Go y el backend corriendo en tu computador.
const USAR_SERVIDOR_LOCAL = false;
const IP_RESPALDO = '192.168.100.12'; // se usa si no se detecta sola la IP del computador

function obtenerApiUrl(): string {
  if (!USAR_SERVIDOR_LOCAL) return SERVIDOR_EN_INTERNET;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  const esIp = !!host && /^\d{1,3}(\.\d{1,3}){3}$/.test(host); // con --tunnel el host no es una IP
  return `http://${esIp ? host : IP_RESPALDO}:3000`;
}

export const API_URL = obtenerApiUrl();
export const SEGUNDOS_MAXIMOS_GRABACION = 10;
export const LARGO_MAX_NOMBRE = 40;
export const EDAD_MINIMA = 1;
export const EDAD_MAXIMA = 120;

// Tiempos máximos de espera, en milisegundos
export const LIMITES_MS = {
  permisoMicrofono: 60000, // la persona puede tardar en responder al aviso del teléfono
  pasoDeAudio: 8000, // preparar, detener o leer la grabación
  servidor: 60000, // el servidor gratuito puede tardar en despertar
};
export const AVISO_LENTO_MS = 8000; // después de este tiempo se avisa que el servidor está tardando
