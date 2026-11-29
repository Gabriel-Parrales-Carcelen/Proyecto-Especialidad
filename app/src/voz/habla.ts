import * as Speech from 'expo-speech';

export function decir(texto: string) {
  Speech.stop();
  Speech.speak(texto, { language: 'es-CL', rate: 0.9 });
}

export function callar() {
  Speech.stop();
}
