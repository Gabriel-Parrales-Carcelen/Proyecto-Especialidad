import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

// La pantalla de inicio se mantiene hasta que la app termina de cargar (ver index.tsx)
SplashScreen.preventAutoHideAsync();

export default function Layout() {
  return <Slot />;
}
