import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/componentes/boton';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';

type Pregunta = {
  titulo: string;
  pasos: string[];
  ejemplos: string[];
};

const PREGUNTAS: Pregunta[] = [
  {
    titulo: '¿Cómo hablo con el asistente?',
    pasos: [
      'Toque el botón grande naranjo «Hablar» que está abajo en la pantalla.',
      'Diga su consulta con calma.',
      'Cuando termine de hablar, toque «Terminar».',
    ],
    ejemplos: ['«Quiero comprar losartán»', '«¿Qué trámites puedo hacer?»'],
  },
  {
    titulo: '¿Cómo busco un medicamento y comparo farmacias?',
    pasos: [
      'Puede tocar «Medicamentos» en el inicio o pedirlo por voz.',
      'Verá los precios en Doctora Sima, Farmacia CruzRoja y Farmacias Ahumados.',
      'Use los botones «Más baratas primero» o «Más caras primero» para ordenar.',
    ],
    ejemplos: [
      '«Dime si Doctora Sima tiene paracetamol»',
      '«Pon las más caras primero»',
      '«Ordénalas de la más barata a la más cara»',
    ],
  },
  {
    titulo: '¿Cómo creo, cambio o borro una alarma?',
    pasos: [
      'Puede entrar a «Alarmas» en el inicio para crear, editar, pausar o borrar.',
      'También puede crearla o cambiarle la hora hablando con el asistente.',
      'Si pide borrarla por voz, le pediremos confirmar en pantalla antes de eliminarla.',
    ],
    ejemplos: [
      '«Pon una alarma de Paracetamol a las cuatro y media de la tarde, solo los días lunes y miércoles»',
      '«Cambia la alarma de Paracetamol a las cinco de la tarde»',
      '«Borra la alarma de Paracetamol»',
    ],
  },
  {
    titulo: '¿Cómo reviso trámites de pensión o salud?',
    pasos: [
      'Toque «Trámites» en la pantalla principal o pregúntelo por voz.',
      'Toque el trámite que le interese para ver sus pasos.',
    ],
    ejemplos: ['«Quiero revisar mi pensión»', '«Buscar una farmacia de turno»'],
  },
  {
    titulo: '¿Cómo cambio mi nombre o foto de perfil?',
    pasos: [
      'Toque el botón de menú en la esquina superior derecha y elija «Perfil».',
      'También puede pedirlo directamente con su voz.',
    ],
    ejemplos: ['«Quiero cambiar mi nombre»', '«Quiero cambiar mi foto de perfil»'],
  },
];

export function PantallaAyuda({ onVolver }: { onVolver: () => void }) {
  const [abierta, setAbierta] = useState<number | null>(0);

  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido}>
        <Boton texto="Volver" icono="chevron-back" compacto alto={64} tam={26} onPress={onVolver} />
        <Text accessibilityRole="header" style={texto.titulo}>
          Ayuda
        </Text>
        <Text style={texto.subtitulo}>Toque una pregunta para ver cómo funciona paso a paso.</Text>

        {PREGUNTAS.map((item, idx) => {
          const visible = abierta === idx;
          return (
            <Pressable
              key={item.titulo}
              accessibilityRole="button"
              accessibilityState={{ expanded: visible }}
              onPress={() => setAbierta(visible ? null : idx)}
              style={[base.tarjeta, estilos.tarjeta, visible && estilos.tarjetaAbierta]}
            >
              <View style={estilos.fila}>
                <Text style={[estilos.pregunta, { flex: 1 }]}>{item.titulo}</Text>
                <Ionicons name={visible ? 'chevron-up' : 'chevron-down'} size={30} color={COLORES.azul} />
              </View>

              {visible && (
                <View style={estilos.cuerpo}>
                  {item.pasos.map((paso, n) => (
                    <Text key={paso} style={texto.parrafo}>
                      <Text style={estilos.numero}>{n + 1}. </Text>
                      {paso}
                    </Text>
                  ))}

                  <View style={estilos.cajaEjemplos}>
                    <Text style={estilos.tituloEjemplos}>Ejemplos que puede decir:</Text>
                    {item.ejemplos.map((ej) => (
                      <Text key={ej} style={estilos.ejemplo}>
                        • {ej}
                      </Text>
                    ))}
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: 12 },
  tarjetaAbierta: { borderColor: COLORES.azul, borderWidth: 3 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  pregunta: { fontFamily: FUENTE.negrita, fontSize: 26, lineHeight: 32, color: COLORES.texto },
  cuerpo: { gap: 10 },
  numero: { fontFamily: FUENTE.negrita, color: COLORES.azul },
  cajaEjemplos: {
    backgroundColor: COLORES.fondoIcono,
    borderRadius: 16,
    padding: 14,
    gap: 6,
    marginTop: 4,
  },
  tituloEjemplos: { fontFamily: FUENTE.negrita, fontSize: 22, color: COLORES.azul },
  ejemplo: { fontFamily: FUENTE.normal, fontSize: 22, lineHeight: 28, color: COLORES.texto },
});
