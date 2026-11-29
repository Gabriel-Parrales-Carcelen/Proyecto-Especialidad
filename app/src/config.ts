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
