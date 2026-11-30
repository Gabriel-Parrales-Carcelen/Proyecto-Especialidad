import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonHablar } from '@/componentes/boton';
import { TarjetaOpcion } from '@/componentes/tarjetas';
import { base, texto } from '@/estilos';
import { COLORES, FUENTE } from '@/tema';
import type { Destino } from '@/tipos';

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

type Props = { nombre: string; onAbrir: (destino: Destino) => void; onHablar: () => void; preparando: boolean };

export function PantallaInicio({ nombre, onAbrir, onHablar, preparando }: Props) {
  return (
    <SafeAreaView style={base.pantalla}>
      <View style={[base.contenido, base.llena]}>
        <Text style={texto.subtitulo}>
          {saludo()}
          {nombre ? (
            <>
              {', '}
              <Text style={{ fontFamily: FUENTE.negrita, color: COLORES.texto }}>{nombre}</Text>
            </>
          ) : null}
        </Text>
        <Text accessibilityRole="header" style={texto.titulo}>
          ¿Qué necesita hoy?
        </Text>
        <TarjetaOpcion icono="medkit" titulo="Medicamentos" detalle="Busque y revise precios" onPress={() => onAbrir('medicamentos')} />
        <TarjetaOpcion icono="document-text" titulo="Trámites" detalle="Pensión, salud y más" onPress={() => onAbrir('tramites')} />
        <View style={base.espacio} />
        <BotonHablar onPress={onHablar} preparando={preparando} alto={116} tam={38} />
        <Text style={[texto.subtitulo, texto.centrado, { fontSize: 20 }]}>Toque y diga: «quiero comprar losartán»</Text>
      </View>
    </SafeAreaView>
  );
}
