import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/componentes/boton';
import { AvisoError } from '@/componentes/marco';
import { LARGO_MAX_NOMBRE } from '@/config';
import { base, formulario, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Perfil } from '@/tipos';
import { callar, decir } from '@/voz/habla';

type Props = {
  perfil: Perfil;
  enfoqueInicial?: 'nombre' | 'foto' | null;
  onActualizar: (cambios: Partial<Pick<Perfil, 'nombre' | 'fotoUri'>>) => Promise<void>;
  onVolver: () => void;
};

async function copiarFotoLocal(uriOrigen: string): Promise<string> {
  if (Platform.OS === 'web') return uriOrigen;
  try {
    const destino = new File(Paths.document, `foto-perfil-${Date.now()}.jpg`);
    await new File(uriOrigen).copy(destino);
    return destino.uri;
  } catch {
    return uriOrigen;
  }
}

export function PantallaPerfil({ perfil, enfoqueInicial = null, onActualizar, onVolver }: Props) {
  const [nombre, setNombre] = useState(perfil.nombre);
  const [enfocado, setEnfocado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const refNombre = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    setNombre(perfil.nombre);
  }, [perfil.nombre]);

  useEffect(() => {
    if (enfoqueInicial === 'nombre') {
      const t = setTimeout(() => refNombre.current?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [enfoqueInicial]);

  const seleccionarFoto = async (desdeCamara: boolean) => {
    setError('');
    setAviso('');
    try {
      const permiso = desdeCamara
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permiso.granted) {
        const msg = desdeCamara
          ? 'Necesito permiso para usar la cámara. Puede activarlo en los Ajustes del teléfono.'
          : 'Necesito permiso para ver sus fotos. Puede activarlo en los Ajustes del teléfono.';
        setError(msg);
        decir(msg);
        return;
      }

      const opciones: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      };
      const res = desdeCamara
        ? await ImagePicker.launchCameraAsync(opciones)
        : await ImagePicker.launchImageLibraryAsync(opciones);
      if (res.canceled || !res.assets?.[0]?.uri) return;

      const uriLocal = await copiarFotoLocal(res.assets[0].uri);
      await onActualizar({ fotoUri: uriLocal });
      const ok = 'Foto de perfil guardada.';
      setAviso(ok);
      decir(ok);
    } catch {
      const msg = desdeCamara ? 'No pude usar la cámara. Intente de nuevo.' : 'No pude guardar la foto. Intente de nuevo.';
      setError(msg);
      decir(msg);
    }
  };

  const guardarNombre = async () => {
    if (guardando) return;
    setError('');
    setAviso('');
    const limpio = nombre.trim().replace(/\s+/g, ' ');
    if (!limpio) {
      const msg = 'Por favor, escriba su nombre.';
      setError(msg);
      decir(msg);
      refNombre.current?.focus();
      return;
    }
    Keyboard.dismiss();
    callar();
    setGuardando(true);
    try {
      await onActualizar({ nombre: limpio });
      const ok = `Listo, su nombre quedó guardado como ${limpio}.`;
      setAviso(ok);
      decir(ok);
    } catch {
      const msg = 'No pude guardar su nombre. Intente de nuevo.';
      setError(msg);
      decir(msg);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={base.pantalla}>
      <KeyboardAvoidingView style={base.llena} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={[base.contenido, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
          <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
          <Text accessibilityRole="header" style={texto.titulo}>
            Mi perfil
          </Text>

          <View style={[base.tarjeta, estilos.cajaFoto]}>
            {perfil.fotoUri ? (
              <Image source={{ uri: perfil.fotoUri }} style={estilos.foto} />
            ) : (
              <View style={estilos.sinFoto}>
                <Ionicons name="person" size={56} color={COLORES.azul} />
              </View>
            )}
            <Text style={texto.parrafo}>
              Edad registrada: {perfil.edad} {perfil.edad === 1 ? 'año' : 'años'}
            </Text>
            <View style={base.acciones}>
              <Boton texto="Elegir foto de galería" variante="azul" icono="images" alto={72} tam={23} onPress={() => seleccionarFoto(false)} />
              <Boton texto="Tomar foto con cámara" variante="celeste" icono="camera" alto={72} tam={23} onPress={() => seleccionarFoto(true)} />
            </View>
          </View>

          <View style={formulario.campo}>
            <Text style={formulario.etiqueta}>Su nombre</Text>
            <TextInput
              ref={refNombre}
              value={nombre}
              onChangeText={(valor) => {
                setNombre(valor);
                if (error) setError('');
                if (aviso) setAviso('');
              }}
              onFocus={() => setEnfocado(true)}
              onBlur={() => setEnfocado(false)}
              placeholder="Escriba su nombre"
              placeholderTextColor={COLORES.gris}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={LARGO_MAX_NOMBRE}
              accessibilityLabel="Su nombre"
              style={[formulario.entrada, enfocado && formulario.focoAzul]}
            />
          </View>

          <AvisoError mensaje={error} />

          {aviso !== '' && (
            <View style={estilos.avisoOk} accessibilityLiveRegion="polite">
              <Ionicons name="checkmark-circle" size={28} color={COLORES.verde} />
              <Text style={estilos.textoOk}>{aviso}</Text>
            </View>
          )}

          <Boton
            texto={guardando ? 'Guardando...' : 'Guardar nombre'}
            variante="azul"
            icono="checkmark"
            alto={88}
            tam={26}
            onPress={guardarNombre}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  cajaFoto: { alignItems: 'center', gap: 14 },
  foto: { width: 128, height: 128, borderRadius: 64, borderWidth: 3, borderColor: COLORES.azul },
  sinFoto: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: COLORES.fondoIcono,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avisoOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORES.verdeClaro,
    borderWidth: 2,
    borderColor: COLORES.verde,
    borderRadius: 20,
    padding: 16,
  },
  textoOk: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 22, lineHeight: 28, color: COLORES.verde },
});
