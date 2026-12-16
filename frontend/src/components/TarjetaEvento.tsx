// components/TarjetaEvento.tsx
// Muestra un evento (travesia) con boton para anotarse o desanotarse.
// Props:
//   evento:       datos del evento que manda el backend
//   onActualizar: funcion que se llama despues de anotarse, para recargar la lista
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { anotarseAEvento, desanotarseDeEvento } from '../api.ts'
import type { Evento } from '../tipos.ts'
import { NOMBRE_EMBARCACION, fechaLinda, mensajeDeError } from '../utilidades.ts'

interface PropsTarjetaEvento {
  evento: Evento
  onActualizar: () => void
  mostrarGrupo?: boolean
}

function TarjetaEvento({ evento, onActualizar, mostrarGrupo = true }: PropsTarjetaEvento) {
  const [enviando, setEnviando] = useState(false)

  async function cambiarAnotacion() {
    setEnviando(true)
    try {
      if (evento.me_anote) {
        await desanotarseDeEvento(evento.id)
      } else {
        await anotarseAEvento(evento.id)
      }
      onActualizar()
    } catch (error) {
      alert(mensajeDeError(error))
    }
    setEnviando(false)
  }

  return (
    <article className="tarjeta evento">
      <div className="evento-encabezado">
        <span className="etiqueta">{NOMBRE_EMBARCACION[evento.embarcacion]}</span>
        <span className="evento-fecha">{fechaLinda(evento.fecha)}</span>
      </div>
      <h3>{evento.titulo}</h3>
      {mostrarGrupo && (
        <p className="evento-grupo">
          por <Link to={'/grupos/' + evento.grupo_id}>{evento.grupo_nombre}</Link>
        </p>
      )}
      {evento.descripcion && <p>{evento.descripcion}</p>}
      <p className="evento-dato">📍 {evento.punto_encuentro}</p>
      <div className="evento-pie">
        <span>{evento.anotados} anotado{evento.anotados === 1 ? '' : 's'}</span>
        <button
          className={evento.me_anote ? 'boton boton-secundario' : 'boton'}
          onClick={cambiarAnotacion}
          disabled={enviando}
        >
          {evento.me_anote ? 'Ya no voy' : 'Me anoto'}
        </button>
      </div>
    </article>
  )
}

export default TarjetaEvento
