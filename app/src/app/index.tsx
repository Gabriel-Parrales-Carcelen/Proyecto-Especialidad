import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  useFonts,
} from '@expo-google-fonts/atkinson-hyperlegible';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { despertarServidor } from '@/api';
import { FILTROS_INICIALES } from '@/componentes/tarjetas';
import { buscarAlarma, DIAS_SEMANA, formatearHora, useAlarmas } from '@/hooks/use-alarmas';
import { useCatalogo } from '@/hooks/use-catalogo';
import { usePerfil } from '@/hooks/use-perfil';
import { useReducirMovimiento } from '@/hooks/use-reducir-movimiento';
import { useVoz } from '@/hooks/use-voz';
import { PantallaAlarmas } from '@/pantallas/alarmas';
import { PantallaAyuda } from '@/pantallas/ayuda';
import { PantallaCatalogo } from '@/pantallas/catalogo';
import { PantallaError } from '@/pantallas/error';
import { PantallaEscuchando } from '@/pantallas/escuchando';
import { PantallaInfo } from '@/pantallas/info';
import { PantallaInicio } from '@/pantallas/inicio';
import { PantallaNotificaciones } from '@/pantallas/notificaciones';
import { PantallaPerfil } from '@/pantallas/perfil';
import { PantallaRegistro } from '@/pantallas/registro';
import { PantallaRespuesta } from '@/pantallas/respuesta';
import type { Destino, FiltrosMedicamentos, OpcionMenu, Pantalla, RespuestaVoz } from '@/tipos';
import { callar, decir } from '@/voz/habla';

// Pantalla principal: decide qué pantalla mostrar. La lógica vive en los hooks.
export default function Principal() {
  const [fuentesListas, errorFuentes] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [enfoquePerfil, setEnfoquePerfil] = useState<'nombre' | 'foto' | null>(null);
  const [filtros, setFiltros] = useState<FiltrosMedicamentos>(FILTROS_INICIALES);
  const [respuesta, setRespuesta] = useState<RespuestaVoz | null>(null);
  const [fallo, setFallo] = useState({ mensaje: '', detalle: '' });
  const perfil = usePerfil();
  const alarmas = useAlarmas();
  const catalogo = useCatalogo();
  const sinMovimiento = useReducirMovimiento();

  const voz = useVoz({
    alResponder: async (r) => {
      let respuestaFinal = r;
      try {
        if (r.accion === 'crear_alarma' && r.alarma && r.alarma.hora !== null) {
          const dias = r.alarma.dias?.length ? r.alarma.dias : DIAS_SEMANA.map((d) => d.numero);
          await alarmas.crear(r.alarma.nombre || 'Medicamento', r.alarma.hora, r.alarma.minuto ?? 0, dias);
          respuestaFinal = { ...r, alarma: { ...r.alarma, dias } };
        } else if (r.accion === 'editar_alarma' && r.alarma && r.alarma.hora !== null) {
          const objetivo = buscarAlarma(alarmas.alarmas, r.alarma.nombre);
          if (!objetivo) {
            const msg =
              alarmas.alarmas.length === 0
                ? 'No tiene alarmas guardadas todavía.'
                : 'No encontré esa alarma. Puede revisarla y editarla en Mis alarmas.';
            respuestaFinal = { ...r, mensaje: msg, alarma: null, alarmaObjetivo: null };
          } else {
            const minuto = r.alarma.minuto ?? 0;
            const dias = r.alarma.dias?.length ? r.alarma.dias : objetivo.dias;
            await alarmas.editar(objetivo.id, objetivo.nombre, r.alarma.hora, minuto, dias);
            respuestaFinal = {
              ...r,
              mensaje: `Listo, cambié la alarma de ${objetivo.nombre} a las ${formatearHora(r.alarma.hora, minuto)}.`,
              alarmaObjetivo: { ...objetivo, hora: r.alarma.hora, minuto, dias },
            };
          }
        } else if (r.accion === 'eliminar_alarma') {
          const objetivo = buscarAlarma(alarmas.alarmas, r.alarma?.nombre, r.alarma?.hora, r.alarma?.minuto);
          if (!objetivo) {
            const msg =
              alarmas.alarmas.length === 0
                ? 'No tiene alarmas guardadas para borrar.'
                : 'No encontré esa alarma. Puede revisarla en Mis alarmas.';
            respuestaFinal = { ...r, mensaje: msg, alarmaObjetivo: null };
          } else {
            respuestaFinal = {
              ...r,
              mensaje: `¿Quiere borrar la alarma de ${objetivo.nombre} de las ${formatearHora(objetivo.hora, objetivo.minuto)}?`,
              alarmaObjetivo: objetivo,
            };
          }
        } else if (r.accion === 'ayuda') {
          setEnfoquePerfil(null);
          setPantalla('ayuda');
          decir('Aquí tiene la sección de ayuda. Toque una pregunta para ver cómo funciona paso a paso.');
          return;
        } else if (r.accion === 'editar_perfil' && r.perfil) {
          if (r.perfil.campo === 'nombre' && r.perfil.nuevoNombre) {
            await perfil.actualizar({ nombre: r.perfil.nuevoNombre });
            setEnfoquePerfil(null);
            setPantalla('perfil');
            decir(`Listo, cambié su nombre a ${r.perfil.nuevoNombre}.`);
            return;
          }
          setEnfoquePerfil(r.perfil.campo);
          setPantalla('perfil');
          decir(r.mensaje);
          return;
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'No pude actualizar la alarma.';
        setFallo({ mensaje: msg, detalle: '' });
        setPantalla('error');
        decir(msg);
        return;
      }

      if (r.orden === 'precio_asc' || r.orden === 'precio_desc') {
        const nuevaOrden = r.orden;
        setFiltros((actual) => ({ ...actual, orden: nuevaOrden }));
      }
      if (r.accion === 'ordenar_medicamentos') {
        if (pantalla === 'medicamentos') {
          decir(r.mensaje);
          return;
        }
        if (pantalla === 'asistente' && respuesta?.accion === 'buscar_medicamento') {
          setRespuesta({ ...respuesta, mensaje: r.mensaje });
          decir(r.mensaje);
          return;
        }
        setPantalla('medicamentos');
        catalogo.cargar('medicamentos');
        decir(r.mensaje);
        return;
      }

      setRespuesta(respuestaFinal);
      setPantalla('asistente');
      decir(respuestaFinal.mensaje);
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
    setEnfoquePerfil(null);
    setPantalla('inicio');
  };
  const abrirMenu = (opcion: OpcionMenu) => {
    callar();
    setEnfoquePerfil(null);
    setPantalla(opcion);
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
    case 'perfil':
      return (
        <PantallaPerfil
          perfil={perfil.datos}
          enfoqueInicial={enfoquePerfil}
          onActualizar={perfil.actualizar}
          onVolver={irAInicio}
        />
      );
    case 'notificaciones':
      return (
        <PantallaNotificaciones
          permisoConcedido={alarmas.permisoConcedido}
          puedePedirPermiso={alarmas.puedePedirPermiso}
          activas={alarmas.notificacionesActivas}
          sinMovimiento={sinMovimiento}
          onHabilitarPermiso={alarmas.habilitarPermiso}
          onCambiarActivas={alarmas.cambiarNotificaciones}
          onVolver={irAInicio}
        />
      );
    case 'ayuda':
      return <PantallaAyuda onVolver={irAInicio} />;
    case 'soporte':
    case 'terminos':
      return <PantallaInfo tipo={pantalla} onVolver={irAInicio} />;
    case 'alarmas':
      return (
        <PantallaAlarmas
          alarmas={alarmas.alarmas}
          tomasHoy={alarmas.tomasHoy}
          cargando={alarmas.cargando}
          onCrear={alarmas.crear}
          onEditar={alarmas.editar}
          onAlternar={alarmas.alternar}
          onEliminar={alarmas.eliminar}
          onMarcarTomada={alarmas.marcarTomada}
          onDesmarcarTomada={alarmas.desmarcarTomada}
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
          filtros={filtros}
          onCambiarFiltros={setFiltros}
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
          filtros={filtros}
          onCambiarFiltros={setFiltros}
          onVolver={irAInicio}
          onHablar={voz.empezar}
          onRepetir={() => decir(respuesta.mensaje)}
          onVerAlarmas={() => {
            callar();
            setPantalla('alarmas');
          }}
          onConfirmarEliminar={async (id) => {
            await alarmas.eliminar(id);
            decir('Listo, borré la alarma.');
            setPantalla('alarmas');
          }}
          onCancelarEliminar={() => {
            decir('De acuerdo, mantengo la alarma.');
            setPantalla('inicio');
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
          fotoUri={perfil.datos.fotoUri}
          sinMovimiento={sinMovimiento}
          onElegirMenu={abrirMenu}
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
