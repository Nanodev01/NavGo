// api.ts
// Funciones para hablar con el backend.
// Todas las llamadas pasan por pedirApi(), que:
//   1. agrega el token de sesion (si hay) en el header Authorization
//   2. convierte la respuesta a JSON
//   3. si el backend responde con error, lanza un Error con el mensaje
import type {
  Condiciones,
  DatosRegistro,
  DetalleGrupo,
  Evento,
  GrupoResumen,
  ListaConsejos,
  NuevoEvento,
  NuevoGrupo,
  RespuestaCreado,
  RespuestaMensaje,
  RespuestaSesion,
  TipoEmbarcacion,
  Usuario,
} from './tipos.ts'

// ---------- Manejo del token en el navegador ----------
// localStorage guarda datos en el navegador aunque se cierre la pestaña.

export function guardarToken(token: string) {
  localStorage.setItem('token', token)
}

export function leerToken() {
  return localStorage.getItem('token')
}

export function borrarToken() {
  localStorage.removeItem('token')
}

// ---------- Funcion base ----------

type Metodo = 'GET' | 'POST' | 'PUT' | 'DELETE'

// <T> es el tipo de dato que devuelve cada endpoint. Cada funcion de abajo lo indica,
// por ejemplo: pedirApi<Usuario>(...) devuelve un Usuario.
async function pedirApi<T>(url: string, metodo: Metodo = 'GET', cuerpo: object | null = null): Promise<T> {
  const headers: Record<string, string> = {}
  const opciones: RequestInit = { method: metodo, headers }

  const token = leerToken()
  if (token) {
    headers['Authorization'] = 'Bearer ' + token
  }

  if (cuerpo) {
    headers['Content-Type'] = 'application/json'
    opciones.body = JSON.stringify(cuerpo)
  }

  const respuesta = await fetch(url, opciones)
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    // FastAPI manda el error en "detail". Si es un error de validacion (422)
    // "detail" es una lista, entonces mostramos un mensaje generico.
    let mensaje = 'Ocurrio un error'
    if (typeof datos.detail === 'string') {
      mensaje = datos.detail
    } else if (Array.isArray(datos.detail)) {
      mensaje = 'Revisá los datos del formulario'
    }
    throw new Error(mensaje)
  }

  return datos
}

// ---------- Condiciones (publico) ----------

export function obtenerCondiciones() {
  return pedirApi<Condiciones>('/api/condiciones')
}

// Los ultimos datos guardados en el backend (null si no hay). Responde al instante.
export function obtenerUltimasCondiciones() {
  return pedirApi<Condiciones | null>('/api/condiciones/ultimas')
}

export function obtenerConsejos() {
  return pedirApi<ListaConsejos>('/api/consejos')
}

// ---------- Usuarios ----------

export function registrarUsuario(datos: DatosRegistro) {
  return pedirApi<RespuestaSesion>('/api/auth/registro', 'POST', datos)
}

export function iniciarSesion(email: string, password: string) {
  return pedirApi<RespuestaSesion>('/api/auth/login', 'POST', { email, password })
}

export function obtenerUsuarioActual() {
  return pedirApi<Usuario>('/api/auth/yo')
}

export function cambiarEmbarcacion(embarcacion: TipoEmbarcacion) {
  return pedirApi<RespuestaMensaje>('/api/auth/embarcacion', 'PUT', { embarcacion })
}

export function cerrarSesion() {
  return pedirApi<RespuestaMensaje>('/api/auth/logout', 'POST')
}

// ---------- Grupos ----------

export function obtenerGrupos() {
  return pedirApi<GrupoResumen[]>('/api/grupos')
}

export function crearGrupo(datos: NuevoGrupo) {
  return pedirApi<RespuestaCreado>('/api/grupos', 'POST', datos)
}

export function obtenerGrupo(id: string) {
  return pedirApi<DetalleGrupo>('/api/grupos/' + id)
}

export function unirseAGrupo(id: string) {
  return pedirApi<RespuestaMensaje>('/api/grupos/' + id + '/unirme', 'POST')
}

export function salirDeGrupo(id: string) {
  return pedirApi<RespuestaMensaje>('/api/grupos/' + id + '/unirme', 'DELETE')
}

// ---------- Eventos ----------

export function obtenerEventos() {
  return pedirApi<Evento[]>('/api/eventos')
}

export function crearEvento(grupoId: string, datos: NuevoEvento) {
  return pedirApi<RespuestaCreado>('/api/grupos/' + grupoId + '/eventos', 'POST', datos)
}

export function anotarseAEvento(id: number) {
  return pedirApi<RespuestaMensaje>('/api/eventos/' + id + '/anotarme', 'POST')
}

export function desanotarseDeEvento(id: number) {
  return pedirApi<RespuestaMensaje>('/api/eventos/' + id + '/anotarme', 'DELETE')
}
