import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  useFonts,
} from '@expo-google-fonts/atkinson-hyperlegible';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { despertarServidor } from '@/api';
import { useAlarmas } from '@/hooks/use-alarmas';
import { useCatalogo } from '@/hooks/use-catalogo';
import { usePerfil } from '@/hooks/use-perfil';
import { useReducirMovimiento } from '@/hooks/use-reducir-movimiento';
import { useVoz } from '@/hooks/use-voz';
import { PantallaAlarmas } from '@/pantallas/alarmas';
import { PantallaCatalogo } from '@/pantallas/catalogo';
import { PantallaError } from '@/pantallas/error';
import { PantallaEscuchando } from '@/pantallas/escuchando';
import { PantallaInicio } from '@/pantallas/inicio';
import { PantallaRegistro } from '@/pantallas/registro';
import { PantallaRespuesta } from '@/pantallas/respuesta';
import type { Destino, Pantalla, RespuestaVoz } from '@/tipos';
import { callar, decir } from '@/voz/habla';

// Pantalla principal: decide qué pantalla mostrar. La lógica vive en los hooks.
export default function Principal() {
  const [fuentesListas, errorFuentes] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [respuesta, setRespuesta] = useState<RespuestaVoz | null>(null);
  const [fallo, setFallo] = useState({ mensaje: '', detalle: '' });
  const perfil = usePerfil();
  const alarmas = useAlarmas();
  const catalogo = useCatalogo();
  const sinMovimiento = useReducirMovimiento();

  const voz = useVoz({
    alResponder: async (r) => {
      if (r.accion === 'crear_alarma' && r.alarma) {
        try {
          await alarmas.crear(r.alarma.nombre, r.alarma.hora, r.alarma.minuto, r.alarma.dias);
        } catch (e) {
          const msg = e instanceof Error ? e.message : 'No pude guardar la alarma.';
          setFallo({ mensaje: msg, detalle: '' });
          setPantalla('error');
          decir(msg);
          return;
        }
      }
      setRespuesta(r);
      setPantalla('asistente');
      decir(r.mensaje);
    },
    alFallar: (mensaje, detalle) => {
      setFallo({ mensaje, detalle });
      setPantalla('error');
      decir(mensaje);
    },
  });

  useEffect(despertarServidor, []);

  useEffect(() => {
    if ((fuentesListas || errorFuentes) && !perfil.cargando) SplashScreen.hideAsync();
  }, [fuentesListas, errorFuentes, perfil.cargando]);

  if ((!fuentesListas && !errorFuentes) || perfil.cargando) return null; // espera la tipografía y el perfil local

  if (!perfil.datos) {
    return <PantallaRegistro onGuardar={perfil.guardar} />;
  }

  const preparando = voz.estado === 'preparando';
  const irAInicio = () => {
    callar();
    setPantalla('inicio');
  };
  const abrir = (destino: Destino) => {
    callar();
    setPantalla(destino);
    catalogo.cargar(destino);
  };

  if (voz.estado === 'escuchando' || voz.estado === 'procesando') {
    return (
      <PantallaEscuchando
        procesando={voz.estado === 'procesando'}
        lento={voz.lento}
        sinMovimiento={sinMovimiento}
        onTerminar={voz.terminar}
        onCancelar={voz.cancelar}
      />
    );
  }

  switch (pantalla) {
    case 'alarmas':
      return (
        <PantallaAlarmas
          alarmas={alarmas.alarmas}
          cargando={alarmas.cargando}
          onCrear={alarmas.crear}
          onEditar={alarmas.editar}
          onAlternar={alarmas.alternar}
          onEliminar={alarmas.eliminar}
          onVolver={irAInicio}
          onHablar={voz.empezar}
          preparando={preparando}
        />
      );
    case 'medicamentos':
    case 'tramites':
      return (
        <PantallaCatalogo
          destino={pantalla}
          medicamentos={catalogo.medicamentos}
          tramites={catalogo.tramites}
          cargando={catalogo.cargando}
          error={catalogo.error}
          onVolver={irAInicio}
          onHablar={voz.empezar}
          preparando={preparando}
        />
      );
    case 'asistente':
      return respuesta ? (
        <PantallaRespuesta
          respuesta={respuesta}
          onVolver={irAInicio}
          onHablar={voz.empezar}
          onRepetir={() => decir(respuesta.mensaje)}
          onVerAlarmas={() => {
            callar();
            setPantalla('alarmas');
          }}
          preparando={preparando}
        />
      ) : null;
    case 'error':
      return (
        <PantallaError
          mensaje={fallo.mensaje}
          detalle={fallo.detalle}
          onReintentar={voz.empezar}
          onVolver={irAInicio}
          preparando={preparando}
        />
      );
    default:
      return (
        <PantallaInicio
          nombre={perfil.datos.nombre}
          onAbrir={abrir}
          onAbrirAlarmas={() => {
            callar();
            setPantalla('alarmas');
          }}
          onHablar={voz.empezar}
          preparando={preparando}
        />
      );
  }
}
