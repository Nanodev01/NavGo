// utilidades.ts
// Funciones chicas que se usan en varias pantallas.
import type { ColorSemaforo, EmbarcacionEvento, TipoEmbarcacion, TipoSemaforo } from './tipos.ts'

// Textos para mostrar segun el color del semaforo
export const TEXTO_SEMAFORO: Record<ColorSemaforo, string> = {
  verde: 'Se puede salir',
  amarillo: 'Precaución',
  rojo: 'No salir',
}

// Nombre lindo de cada embarcacion
export const NOMBRE_EMBARCACION: Record<TipoEmbarcacion | EmbarcacionEvento, string> = {
  kayak: 'Kayak',
  sup: 'SUP',
  lancha: 'Lancha',
  'kayak y sup': 'Kayak y SUP',
}

// Dado el tipo de embarcacion del usuario, a que semaforo le corresponde
export function semaforoDeEmbarcacion(embarcacion: TipoEmbarcacion): TipoSemaforo {
  return embarcacion === 'lancha' ? 'motor' : 'remo'
}

// "2026-12-14T17:00" -> "17:00"
export function soloHora(fechaIso: string): string {
  return fechaIso.slice(11, 16)
}

// "2026-12-20T08:30" -> "sáb 20/12 08:30"
export function fechaLinda(fechaIso: string): string {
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

// Si la fecha es de hoy muestra solo la hora ("20:05"), si no tambien el dia
export function horaOFecha(fechaIso: string): string {
  const esHoy = new Date(fechaIso).toDateString() === new Date().toDateString()
  return esHoy ? soloHora(fechaIso) : fechaLinda(fechaIso)
}

// Convierte los grados del viento (0-360) en un punto cardinal
export function direccionViento(grados: number): string {
  const puntos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  return puntos[Math.round(grados / 45) % 8]
}

// Saca el texto de un error atrapado con catch. TypeScript no sabe que tipo de
// dato llega a un catch (es "unknown"), por eso primero revisamos que sea un Error.
export function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrio un error'
}
