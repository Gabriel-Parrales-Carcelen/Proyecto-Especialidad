import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// true si la persona activó "reducir movimiento" en su teléfono
export function useReducirMovimiento(): boolean {
  const [reducir, setReducir] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReducir).catch(() => {});
  }, []);
  return reducir;
}
