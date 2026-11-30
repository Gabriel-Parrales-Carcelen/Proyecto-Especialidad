import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import { decir } from '@/voz/habla';

const ANCHO_PISTA = 96;
const ALTO_PISTA = 54;
const TAM_CIRCULO = 44;
const DESPLAZAMIENTO = ANCHO_PISTA - TAM_CIRCULO - 10;

type Props = {
  permisoConcedido: boolean;
  puedePedirPermiso: boolean;
  activas: boolean;
  sinMovimiento: boolean;
  onHabilitarPermiso: () => Promise<boolean>;
  onCambiarActivas: (activar: boolean) => Promise<void>;
  onVolver: () => void;
};

function InterruptorDeslizante({
  encendido,
  bloqueado,
  sinMovimiento,
  onPress,
}: {
  encendido: boolean;
  bloqueado: boolean;
  sinMovimiento: boolean;
  onPress: () => void;
}) {
  const posicion = useRef(new Animated.Value(encendido ? DESPLAZAMIENTO : 0)).current;

  useEffect(() => {
    Animated.timing(posicion, {
      toValue: encendido ? DESPLAZAMIENTO : 0,
      duration: sinMovimiento ? 0 : 180,
      useNativeDriver: true,
    }).start();
  }, [encendido, sinMovimiento, posicion]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: encendido, disabled: bloqueado }}
      accessibilityLabel={encendido ? 'Notificaciones activadas' : 'Notificaciones desactivadas'}
      disabled={bloqueado}
      onPress={onPress}
      style={[
        estilos.pista,
        { backgroundColor: encendido ? COLORES.naranja : COLORES.borde },
        bloqueado && estilos.pistaBloqueada,
      ]}
    >
      <Animated.View style={[estilos.circulo, { transform: [{ translateX: posicion }] }]} />
    </Pressable>
  );
}

export function PantallaNotificaciones({
  permisoConcedido,
  puedePedirPermiso,
  activas,
  sinMovimiento,
  onHabilitarPermiso,
  onCambiarActivas,
  onVolver,
}: Props) {
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const pedirPermiso = async () => {
    if (ocupado) return;
    setError('');
    setOcupado(true);
    try {
      const ok = await onHabilitarPermiso();
      if (!ok) {
        const msg = 'No se dio permiso todavía. Puede activarlo en los Ajustes del teléfono.';
        setError(msg);
        decir(msg);
      } else {
        decir('Listo, ya puede activar o desactivar las notificaciones.');
      }
    } finally {
      setOcupado(false);
    }
  };

  const alternar = async () => {
    if (!permisoConcedido || ocupado) return;
    setError('');
    setOcupado(true);
    try {
      await onCambiarActivas(!activas);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo cambiar el estado de las notificaciones.';
      setError(msg);
      decir(msg);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido}>
        <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
        <Text accessibilityRole="header" style={texto.titulo}>
          Notificaciones
        </Text>
        <Text style={texto.subtitulo}>Controle los avisos de sus alarmas de medicamentos.</Text>

        {!permisoConcedido && (
          <View style={[base.tarjeta, estilos.tarjetaPermiso]}>
            <View style={estilos.fila}>
              <Ionicons name="lock-closed" size={32} color={COLORES.naranja} />
              <Text style={estilos.tituloPermiso}>Permiso requerido</Text>
            </View>
            <Text style={texto.parrafo}>
              Aún no ha permitido que la aplicación envíe notificaciones en este teléfono. Primero toque el botón de abajo.
            </Text>
            <Boton
              texto="Habilitar notificaciones"
              variante="naranja"
              icono="notifications"
              alto={88}
              tam={28}
              onPress={pedirPermiso}
            />
            {!puedePedirPermiso && (
              <Boton
                texto="Abrir Ajustes del teléfono"
                variante="azul"
                icono="settings"
                alto={76}
                tam={24}
                onPress={() => Linking.openSettings()}
              />
            )}
          </View>
        )}

        <View style={[base.tarjeta, estilos.tarjetaInterruptor, !permisoConcedido && estilos.tarjetaBloqueada]}>
          <View style={estilos.filaInterruptor}>
            <View style={base.llena}>
              <Text style={estilos.tituloInterruptor}>Recibir notificaciones</Text>
              <Text style={texto.parrafo}>
                {!permisoConcedido
                  ? 'Bloqueado hasta habilitar permisos del teléfono.'
                  : activas
                    ? 'Activadas: sus alarmas sonarán normalmente.'
                    : 'Desactivadas: no sonarán avisos hasta activarlas.'}
              </Text>
            </View>
            <InterruptorDeslizante
              encendido={permisoConcedido && activas}
              bloqueado={!permisoConcedido}
              sinMovimiento={sinMovimiento}
              onPress={alternar}
            />
          </View>
        </View>

        {error !== '' && (
          <View style={estilos.avisoError} accessibilityLiveRegion="polite">
            <Ionicons name="alert-circle" size={28} color={COLORES.rojo} />
            <Text style={estilos.textoError}>{error}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tarjetaPermiso: { borderColor: COLORES.naranja, borderWidth: 3, gap: 14 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tituloPermiso: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.naranja },
  tarjetaInterruptor: { gap: 12 },
  tarjetaBloqueada: { opacity: 0.6 },
  filaInterruptor: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tituloInterruptor: { fontFamily: FUENTE.negrita, fontSize: 26, color: COLORES.texto },
  pista: {
    width: ANCHO_PISTA,
    height: ALTO_PISTA,
    borderRadius: ALTO_PISTA / 2,
    padding: 5,
    justifyContent: 'center',
  },
  pistaBloqueada: { opacity: 0.5 },
  circulo: {
    width: TAM_CIRCULO,
    height: TAM_CIRCULO,
    borderRadius: TAM_CIRCULO / 2,
    backgroundColor: COLORES.blanco,
  },
  avisoError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORES.rojoClaro,
    borderWidth: 2,
    borderColor: COLORES.rojo,
    borderRadius: 20,
    padding: 16,
  },
  textoError: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 22, lineHeight: 28, color: COLORES.rojo },
});
