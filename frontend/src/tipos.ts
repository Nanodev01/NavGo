// tipos.ts
// Tipos de TypeScript que se usan en toda la app.
// Describen los datos que manda y recibe el backend. Si cambia algo en
// schemas.py o en lo que devuelven los routers, hay que actualizarlo aca.

// ---------- Valores fijos ----------

// Las embarcaciones que puede tener un usuario
export type TipoEmbarcacion = 'kayak' | 'sup' | 'lancha'

// Los eventos de grupo son para remo: kayak, sup o los dos
export type EmbarcacionEvento = 'kayak' | 'sup' | 'kayak y sup'

export type ColorSemaforo = 'verde' | 'amarillo' | 'rojo'

// "remo" = kayak y SUP, "motor" = lancha
export type TipoSemaforo = 'remo' | 'motor'

export type Tendencia = 'subiendo' | 'bajando' | 'estable' | 'sin datos'

// ---------- Usuarios ----------

export interface Usuario {
  id: number
  nombre: string
  email: string
  embarcacion: TipoEmbarcacion
}

// Lo que se manda para registrarse
export interface DatosRegistro {
  nombre: string
  email: string
  password: string
  embarcacion: TipoEmbarcacion
}

// Lo que devuelven el registro y el login
export interface RespuestaSesion {
  token: string
  usuario: Usuario
}

// ---------- Condiciones ----------

export interface Clima {
  hora: string
  temperatura: number
  viento: number
  rafagas: number
  direccion_viento: number
  codigo: number
  descripcion: string
  es_de_dia: boolean
  prob_lluvia: number
}

// Una hora del pronostico: los datos del clima (sin direccion del viento)
// mas el color de cada semaforo
export interface HoraPronostico extends Omit<Clima, 'direccion_viento'> {
  remo: ColorSemaforo
  motor: ColorSemaforo
}

export interface Medicion {
  fecha: string
  valor: number
}

// Los campos con "null" vienen vacios cuando el INA no responde
export interface Rio {
  estacion: string
  altura: number | null
  altura_fecha: string | null
  tendencia: Tendencia
  historial_altura: Medicion[]
  caudal: number | null
  caudal_fecha: string | null
  aviso: string | null // si son datos guardados porque el INA no respondio
  error: string | null
}

export interface DatosSemaforo {
  color: ColorSemaforo
  motivos: string[]
}

export interface Condiciones {
  actualizado: string // cuando el backend le pidio los datos a la API del clima
  lugar: string
  clima: Clima
  amanecer: string
  atardecer: string
  rio: Rio
  semaforo: Record<TipoSemaforo, DatosSemaforo>
  pronostico: HoraPronostico[]
  aviso: string
  fuentes: { clima: string; rio: string }
}

export type ListaConsejos = Record<TipoSemaforo, string[]>

// ---------- Eventos ----------

// Lo que se manda para crear un evento
export interface NuevoEvento {
  titulo: string
  descripcion: string
  fecha: string
  punto_encuentro: string
  embarcacion: EmbarcacionEvento
}

// Un evento como lo devuelve el backend: lo anterior mas estos campos
export interface Evento extends NuevoEvento {
  id: number
  grupo_id: number
  creador_id: number
  creado: string
  grupo_nombre: string
  creador_nombre: string
  anotados: number
  me_anote: boolean
}

// ---------- Grupos ----------

// Lo que se manda para crear un grupo
export interface NuevoGrupo {
  nombre: string
  descripcion: string
}

// Un grupo en la lista de la comunidad
export interface GrupoResumen {
  id: number
  nombre: string
  descripcion: string
  miembros: number
  soy_miembro: boolean
}

export interface Miembro {
  id: number
  nombre: string
  embarcacion: TipoEmbarcacion
}

// Lo que devuelve GET /api/grupos/{id}
export interface DetalleGrupo {
  grupo: {
    id: number
    nombre: string
    descripcion: string
    creador_id: number
    creado: string
    creador_nombre: string
  }
  miembros: Miembro[]
  eventos: Evento[]
  soy_miembro: boolean
}

// ---------- Respuestas cortas ----------

export interface RespuestaMensaje {
  mensaje: string
}

// Al crear algo, el backend tambien devuelve el id nuevo
export interface RespuestaCreado extends RespuestaMensaje {
  id: number
}
