import { Ionicons } from '@expo/vector-icons';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';

type TipoInfo = 'soporte' | 'terminos';

const CONTENIDO: Record<TipoInfo, { titulo: string; subtitulo: string; bloques: { titulo: string; detalle: string }[] }> = {
  soporte: {
    titulo: 'Soporte',
    subtitulo: 'Soluciones rápidas y contacto directo si necesita ayuda.',
    bloques: [
      {
        titulo: 'El asistente no me escucha',
        detalle: 'Revise que su teléfono tenga conexión a internet y que el micrófono esté permitido en los Ajustes.',
      },
      {
        titulo: 'Las alarmas no suenan',
        detalle: 'Entre a Menú → Notificaciones y revise que los permisos del teléfono y el interruptor estén activados.',
      },
    ],
  },
  terminos: {
    titulo: 'Términos y condiciones',
    subtitulo: 'Información clara sobre el uso de esta aplicación.',
    bloques: [
      {
        titulo: 'Datos simulados',
        detalle: 'Los precios, el stock y las farmacias mostradas (Farmacias Ahumados, Farmacia CruzRoja y Doctora Sima) son datos simulados para demostración.',
      },
      {
        titulo: 'Sin consejos médicos',
        detalle: 'Esta aplicación no entrega diagnósticos, dosis ni recomendaciones médicas. Consulte siempre con un profesional de la salud.',
      },
      {
        titulo: 'Privacidad de sus datos',
        detalle: 'Su nombre, edad, foto de perfil y alarmas se guardan únicamente en su teléfono, bajo el marco de la Ley 19.628 (modificada por la Ley 21.719).',
      },
    ],
  },
};

export function PantallaInfo({ tipo, onVolver }: { tipo: TipoInfo; onVolver: () => void }) {
  const info = CONTENIDO[tipo];
  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido}>
        <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
        <Text accessibilityRole="header" style={texto.titulo}>
          {info.titulo}
        </Text>
        <Text style={texto.subtitulo}>{info.subtitulo}</Text>

        {info.bloques.map((b) => (
          <View key={b.titulo} style={[base.tarjeta, estilos.bloque]}>
            <View style={estilos.fila}>
              <Ionicons name={tipo === 'soporte' ? 'information-circle' : 'shield-checkmark'} size={28} color={COLORES.azul} />
              <Text style={estilos.bloqueTitulo}>{b.titulo}</Text>
            </View>
            <Text style={texto.parrafo}>{b.detalle}</Text>
          </View>
        ))}

        {tipo === 'soporte' && (
          <View style={[base.tarjeta, estilos.contacto]}>
            <View style={estilos.fila}>
              <Ionicons name="headset" size={28} color={COLORES.azul} />
              <Text style={estilos.bloqueTitulo}>Contacto de soporte</Text>
            </View>
            <Text style={texto.parrafo}>Correo: gfpc.pc@gmail.com</Text>
            <Text style={texto.parrafo}>Teléfono: 984571581</Text>
            <Boton
              texto="Enviar correo"
              variante="azul"
              icono="mail"
              alto={76}
              tam={26}
              onPress={() => Linking.openURL('mailto:gfpc.pc@gmail.com').catch(() => {})}
            />
            <Boton
              texto="Llamar al 984571581"
              variante="naranja"
              icono="call"
              alto={76}
              tam={26}
              onPress={() => Linking.openURL('tel:984571581').catch(() => {})}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 8 },
  contacto: { gap: 12, borderColor: COLORES.azul, borderWidth: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bloqueTitulo: { flex: 1, fontFamily: FUENTE.negrita, fontSize: 24, color: COLORES.texto },
});
