import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonHablar } from '@/componentes/boton';
import { MenuEsquina } from '@/componentes/menu';
import { TarjetaOpcion } from '@/componentes/tarjetas';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Destino, OpcionMenu } from '@/tipos';

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

type Props = {
  nombre: string;
  fotoUri?: string;
  sinMovimiento: boolean;
  onElegirMenu: (opcion: OpcionMenu) => void;
  onAbrir: (destino: Destino) => void;
  onAbrirAlarmas: () => void;
  onHablar: () => void;
  preparando: boolean;
};

export function PantallaInicio({
  nombre,
  fotoUri,
  sinMovimiento,
  onElegirMenu,
  onAbrir,
  onAbrirAlarmas,
  onHablar,
  preparando,
}: Props) {
  return (
    <SafeAreaView style={base.pantalla}>
      <ScrollView contentContainerStyle={base.contenido} style={base.llena}>
        <View style={estilos.cabecera}>
          <Text style={[texto.subtitulo, base.llena]}>
            {saludo()}
            {nombre ? (
              <>
                {', '}
                <Text style={{ fontFamily: FUENTE.negrita, color: COLORES.texto }}>{nombre}</Text>
              </>
            ) : null}
          </Text>
          <MenuEsquina fotoUri={fotoUri} sinMovimiento={sinMovimiento} onElegir={onElegirMenu} />
        </View>
        <Text accessibilityRole="header" style={texto.titulo}>
          ¿Qué necesita hoy?
        </Text>
        <TarjetaOpcion icono="medkit" titulo="Medicamentos" detalle="Busque y revise precios" onPress={() => onAbrir('medicamentos')} />
        <TarjetaOpcion icono="document-text" titulo="Trámites" detalle="Pensión, salud y más" onPress={() => onAbrir('tramites')} />
        <TarjetaOpcion
          icono="alarm"
          titulo="Alarmas"
          detalle="Recordatorios de medicinas"
          tono="celeste"
          onPress={onAbrirAlarmas}
        />
      </ScrollView>
      <View style={[base.pie, { gap: 10 }]}>
        <BotonHablar onPress={onHablar} preparando={preparando} alto={116} tam={38} />
        <Text style={[texto.subtitulo, texto.centrado, { fontSize: 20 }]}>Toque y diga: «quiero comprar losartán»</Text>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
