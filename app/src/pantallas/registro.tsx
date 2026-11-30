import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/componentes/boton';
import { EDAD_MAXIMA, EDAD_MINIMA, LARGO_MAX_NOMBRE } from '@/config';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Perfil } from '@/tipos';
import { callar, decir } from '@/voz/habla';

type Campo = 'nombre' | 'edad' | null;

type Props = {
  onGuardar: (perfil: Perfil) => Promise<void>;
};

// Pantalla inicial de bienvenida: se muestra una sola vez para pedir nombre y edad.
export function PantallaRegistro({ onGuardar }: Props) {
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [enfocado, setEnfocado] = useState<Campo>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const refNombre = useRef<ComponentRef<typeof TextInput>>(null);
  const refEdad = useRef<ComponentRef<typeof TextInput>>(null);

  const alCambiarNombre = (valor: string) => {
    setNombre(valor);
    if (error) setError('');
  };

  const alCambiarEdad = (valor: string) => {
    setEdad(valor.replace(/[^0-9]/g, ''));
    if (error) setError('');
  };

  const mostrarError = (mensaje: string, campo?: ComponentRef<typeof TextInput> | null) => {
    setError(mensaje);
    decir(mensaje);
    campo?.focus();
  };

  const confirmar = async () => {
    if (guardando) return;
    const nombreLimpio = nombre.trim().replace(/\s+/g, ' ');
    if (!nombreLimpio) {
      mostrarError('Por favor, escriba su nombre.', refNombre.current);
      return;
    }

    const edadNumero = Number.parseInt(edad, 10);
    if (!edad || Number.isNaN(edadNumero) || edadNumero < EDAD_MINIMA || edadNumero > EDAD_MAXIMA) {
      mostrarError('Por favor, escriba una edad válida.', refEdad.current);
      return;
    }

    Keyboard.dismiss();
    callar();
    setGuardando(true);
    try {
      await onGuardar({ nombre: nombreLimpio, edad: edadNumero });
    } catch {
      mostrarError('No se pudieron guardar sus datos. Intente de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={base.pantalla}>
      <KeyboardAvoidingView style={base.llena} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={[base.contenido, estilos.contenedor]} keyboardShouldPersistTaps="handled">
          <View style={estilos.insignia}>
            <Ionicons name="person" size={38} color={COLORES.azul} />
          </View>

          <Text accessibilityRole="header" style={texto.titulo}>
            ¡Bienvenido!
          </Text>
          <Text style={texto.subtitulo}>Escriba su nombre y su edad para saludarle cada día.</Text>

          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Su nombre</Text>
            <TextInput
              ref={refNombre}
              value={nombre}
              onChangeText={alCambiarNombre}
              onFocus={() => setEnfocado('nombre')}
              onBlur={() => setEnfocado(null)}
              onSubmitEditing={() => refEdad.current?.focus()}
              placeholder="Ejemplo: María"
              placeholderTextColor={COLORES.gris}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
              maxLength={LARGO_MAX_NOMBRE}
              accessibilityLabel="Escriba su nombre"
              style={[estilos.entrada, enfocado === 'nombre' && estilos.entradaEnfocada]}
            />
          </View>

          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Su edad</Text>
            <TextInput
              ref={refEdad}
              value={edad}
              onChangeText={alCambiarEdad}
              onFocus={() => setEnfocado('edad')}
              onBlur={() => setEnfocado(null)}
              onSubmitEditing={confirmar}
              placeholder="Ejemplo: 82"
              placeholderTextColor={COLORES.gris}
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={3}
              accessibilityLabel="Escriba su edad en años"
              style={[estilos.entrada, enfocado === 'edad' && estilos.entradaEnfocada]}
            />
          </View>

          {error !== '' && (
            <View style={estilos.avisoError} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={28} color={COLORES.rojo} />
              <Text style={estilos.textoError}>{error}</Text>
            </View>
          )}

          <View style={base.espacio} />

          <Boton
            texto={guardando ? 'Guardando...' : 'Continuar'}
            variante="azul"
            icono="checkmark"
            alto={96}
            tam={32}
            onPress={confirmar}
          />
          <Text style={[texto.parrafo, texto.centrado]}>Sus datos se guardan solo en este teléfono.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1 },
  insignia: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORES.fondoIcono,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campo: { gap: 8 },
  etiqueta: { fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.texto },
  entrada: {
    backgroundColor: COLORES.blanco,
    borderWidth: 2,
    borderColor: COLORES.borde,
    borderRadius: 20,
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 14,
    fontFamily: FUENTE.normal,
    fontSize: 26,
    color: COLORES.texto,
  },
  entradaEnfocada: { borderColor: COLORES.azul, borderWidth: 3 },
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
