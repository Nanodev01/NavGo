// utilidades.js
// Funciones chicas que se usan en varias pantallas.

// Textos para mostrar segun el color del semaforo
export const TEXTO_SEMAFORO = {
  verde: 'Se puede salir',
  amarillo: 'Precaución',
  rojo: 'No salir',
}

// Nombre lindo de cada embarcacion
export const NOMBRE_EMBARCACION = {
  kayak: 'Kayak',
  sup: 'SUP',
  lancha: 'Lancha',
  'kayak y sup': 'Kayak y SUP',
}

// Dado el tipo de embarcacion del usuario, a que semaforo le corresponde
export function semaforoDeEmbarcacion(embarcacion) {
  return embarcacion === 'lancha' ? 'motor' : 'remo'
}

// "2026-12-14T17:00" -> "17:00"
export function soloHora(fechaIso) {
  return fechaIso.slice(11, 16)
}

// "2026-12-20T08:30" -> "sáb 20/12 08:30"
export function fechaLinda(fechaIso) {
  const fecha = new Date(fechaIso)
  return fecha.toLocaleString('es-AR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

// Convierte los grados del viento (0-360) en un punto cardinal
export function direccionViento(grados) {
  const puntos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  return puntos[Math.round(grados / 45) % 8]
}
