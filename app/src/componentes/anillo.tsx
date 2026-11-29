import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import { COLORES } from '@/tema';

// Círculo que late mientras se escucha. Si "quieto" es true, se queda fijo y tenue.
export function Anillo({ tam, retraso, quieto }: { tam: number; retraso: number; quieto: boolean }) {
  const progreso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (quieto) return;
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.delay(retraso),
        Animated.timing(progreso, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(progreso, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    animacion.start();
    return () => animacion.stop();
  }, [quieto, retraso, progreso]);

  const opacidad = quieto ? 0.15 : progreso.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });
  const escala = quieto ? 1 : progreso.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: tam,
        height: tam,
        borderRadius: tam / 2,
        backgroundColor: COLORES.blanco,
        opacity: opacidad,
        transform: [{ scale: escala }],
      }}
    />
  );
}
