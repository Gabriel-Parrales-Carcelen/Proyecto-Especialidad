import { AudioQuality, IOSOutputFormat } from 'expo-audio';
import type { RecordingOptions } from 'expo-audio';
import { Platform } from 'react-native';

// iPhone graba WAV y Android graba AAC: los dos formatos los entiende el servidor.
const COMUN = { sampleRate: 16000, numberOfChannels: 1 };
const ANDROID_AAC = { extension: '.aac', outputFormat: 'aac_adts', audioEncoder: 'aac' } as const;

const OPCIONES_IOS: RecordingOptions = {
  ...COMUN,
  extension: '.wav',
  bitRate: 256000,
  android: ANDROID_AAC,
  ios: {
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {},
};

const OPCIONES_ANDROID: RecordingOptions = {
  ...COMUN,
  extension: '.aac',
  bitRate: 64000,
  android: ANDROID_AAC,
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.MEDIUM },
  web: {},
};

const ES_IOS = Platform.OS === 'ios';
export const OPCIONES_GRABACION = ES_IOS ? OPCIONES_IOS : OPCIONES_ANDROID;
export const TIPO_AUDIO = ES_IOS ? 'audio/wav' : 'audio/aac';
