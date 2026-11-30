export type Medicamento = {
  id: number;
  nombre: string;
  presentacion: string;
  precio: number;
  disponible: boolean;
};

export type Tramite = {
  id: number;
  nombre: string;
  descripcion: string;
  pasos: string[];
};

export type Perfil = {
  nombre: string;
  edad: number;
};

export type Pantalla = 'inicio' | 'medicamentos' | 'tramites' | 'asistente' | 'error';
export type Destino = 'medicamentos' | 'tramites';
export type EstadoVoz = 'quieto' | 'preparando' | 'escuchando' | 'procesando';

export type RespuestaVoz = {
  transcripcion: string;
  accion: string;
  mensaje: string;
  resultados: (Medicamento | Tramite)[];
};
