// api.js
// Funciones para hablar con el backend.
// Todas las llamadas pasan por pedirApi(), que:
//   1. agrega el token de sesion (si hay) en el header Authorization
//   2. convierte la respuesta a JSON
//   3. si el backend responde con error, lanza un Error con el mensaje

// ---------- Manejo del token en el navegador ----------
// localStorage guarda datos en el navegador aunque se cierre la pestaña.

export function guardarToken(token) {
  localStorage.setItem('token', token)
}

export function leerToken() {
  return localStorage.getItem('token')
}

export function borrarToken() {
  localStorage.removeItem('token')
}

// ---------- Funcion base ----------

async function pedirApi(url, metodo = 'GET', cuerpo = null) {
  const opciones = { method: metodo, headers: {} }

  const token = leerToken()
  if (token) {
    opciones.headers['Authorization'] = 'Bearer ' + token
  }

  if (cuerpo) {
    opciones.headers['Content-Type'] = 'application/json'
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
  return pedirApi('/api/condiciones')
}

export function obtenerConsejos() {
  return pedirApi('/api/consejos')
}

// ---------- Usuarios ----------

export function registrarUsuario(datos) {
  return pedirApi('/api/auth/registro', 'POST', datos)
}

export function iniciarSesion(email, password) {
  return pedirApi('/api/auth/login', 'POST', { email, password })
}

export function obtenerUsuarioActual() {
  return pedirApi('/api/auth/yo')
}

export function cambiarEmbarcacion(embarcacion) {
  return pedirApi('/api/auth/embarcacion', 'PUT', { embarcacion })
}

export function cerrarSesion() {
  return pedirApi('/api/auth/logout', 'POST')
}

// ---------- Grupos ----------

export function obtenerGrupos() {
  return pedirApi('/api/grupos')
}

export function crearGrupo(datos) {
  return pedirApi('/api/grupos', 'POST', datos)
}

export function obtenerGrupo(id) {
  return pedirApi('/api/grupos/' + id)
}

export function unirseAGrupo(id) {
  return pedirApi('/api/grupos/' + id + '/unirme', 'POST')
}

export function salirDeGrupo(id) {
  return pedirApi('/api/grupos/' + id + '/unirme', 'DELETE')
}

// ---------- Eventos ----------

export function obtenerEventos() {
  return pedirApi('/api/eventos')
}

export function crearEvento(grupoId, datos) {
  return pedirApi('/api/grupos/' + grupoId + '/eventos', 'POST', datos)
}

export function anotarseAEvento(id) {
  return pedirApi('/api/eventos/' + id + '/anotarme', 'POST')
}

export function desanotarseDeEvento(id) {
  return pedirApi('/api/eventos/' + id + '/anotarme', 'DELETE')
}
