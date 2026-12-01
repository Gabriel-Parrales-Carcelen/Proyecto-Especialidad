export type OrdenPrecio = 'precio_asc' | 'precio_desc';
export type FiltroDisponibilidad = 'todas' | 'disponibles';
export type RangoPrecio = 'todos' | 'hasta_2000' | 'entre_2000_4000' | 'mas_4000';

export type FiltrosMedicamentos = {
  orden: OrdenPrecio;
  disponibilidad: FiltroDisponibilidad;
  farmacias: string[];
  rangoPrecio: RangoPrecio;
};

export type FarmaciaPrecio = {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  disponible: boolean;
};

export type Medicamento = {
  id: number;
  nombre: string;
  presentacion: string;
  precio: number;
  disponible: boolean;
  farmacias?: FarmaciaPrecio[];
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
  fotoUri?: string;
};

export type Alarma = {
  id: string;
  nombre: string;
  hora: number;
  minuto: number;
  dias: number[]; // 1 = Domingo .. 7 = Sábado (formato de expo-notifications)
  activa: boolean;
  notificacionIds: string[];
};

export type Pantalla =
  | 'inicio'
  | 'medicamentos'
  | 'tramites'
  | 'alarmas'
  | 'perfil'
  | 'notificaciones'
  | 'ayuda'
  | 'soporte'
  | 'terminos'
  | 'asistente'
  | 'error';
export type Destino = 'medicamentos' | 'tramites';
export type OpcionMenu = 'perfil' | 'notificaciones' | 'ayuda' | 'soporte' | 'terminos';
export type EstadoVoz = 'quieto' | 'preparando' | 'escuchando' | 'procesando';

export type AlarmaVoz = {
  nombre: string;
  hora: number | null;
  minuto: number | null;
  dias?: number[] | null;
};

export type PerfilVoz = {
  campo: 'nombre' | 'foto';
  nuevoNombre: string;
};

export type RespuestaVoz = {
  transcripcion: string;
  accion: string;
  mensaje: string;
  resultados: (Medicamento | Tramite)[];
  orden?: OrdenPrecio;
  farmacia?: string;
  alarma?: AlarmaVoz | null;
  alarmaObjetivo?: Alarma | null;
  perfil?: PerfilVoz | null;
};
