// pages/Grupo.tsx
// Detalle de un grupo: descripcion, miembros, eventos y
// formulario para crear una travesia (solo si sos miembro).
import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { crearEvento, obtenerGrupo, salirDeGrupo, unirseAGrupo } from '../api.ts'
import TarjetaEvento from '../components/TarjetaEvento.tsx'
import type { DetalleGrupo, EmbarcacionEvento, NuevoEvento } from '../tipos.ts'
import { NOMBRE_EMBARCACION, mensajeDeError } from '../utilidades.ts'

// Valores iniciales del formulario de evento
const EVENTO_VACIO: NuevoEvento = {
  titulo: '',
  descripcion: '',
  fecha: '',
  punto_encuentro: '',
  embarcacion: 'kayak y sup',
}

function Grupo() {
  // El id que viene en la URL: /grupos/3. La ruta siempre lo trae, pero para
  // TypeScript podria faltar, por eso le damos un valor por defecto.
  const { id = '' } = useParams()
  const [datos, setDatos] = useState<DetalleGrupo | null>(null)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [nuevoEvento, setNuevoEvento] = useState(EVENTO_VACIO)

  function cargar() {
    obtenerGrupo(id).then(setDatos).catch((e) => setError(mensajeDeError(e)))
  }

  // Se vuelve a ejecutar si cambia el id de la URL
  useEffect(() => {
    cargar()
  }, [id])

  async function unirmeOSalir() {
    if (!datos) return // todavia no cargo el grupo
    try {
      if (datos.soy_miembro) {
        await salirDeGrupo(id)
      } else {
        await unirseAGrupo(id)
      }
      cargar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  // <C ...> hace que el valor tenga que ser del tipo de ese campo
  function cambiarCampo<C extends keyof NuevoEvento>(campo: C, valor: NuevoEvento[C]) {
    setNuevoEvento({ ...nuevoEvento, [campo]: valor })
  }

  async function enviarEvento(evento: SubmitEvent) {
    evento.preventDefault()
    setError('')
    try {
      await crearEvento(id, nuevoEvento)
      setNuevoEvento(EVENTO_VACIO)
      setMostrarFormulario(false)
      cargar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  if (error && !datos) return <p className="error">{error}</p>
  if (!datos) return <p className="cargando">Cargando grupo...</p>

  const { grupo, miembros, eventos, soy_miembro } = datos

  // La fecha minima del evento es "ahora" (formato que entiende datetime-local)
  const ahora = new Date()
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset())
  const fechaMinima = ahora.toISOString().slice(0, 16)

  return (
    <>
      <Link to="/comunidad" className="volver">← Comunidad</Link>

      <section className="tarjeta cabecera-grupo">
        <h1>{grupo.nombre}</h1>
        {grupo.descripcion && <p>{grupo.descripcion}</p>}
        <p className="nota">Creado por {grupo.creador_nombre}</p>
        <button className={soy_miembro ? 'boton boton-secundario' : 'boton'} onClick={unirmeOSalir}>
          {soy_miembro ? 'Salir del grupo' : 'Unirme al grupo'}
        </button>
      </section>

      {error && <p className="error">{error}</p>}

      <div className="titulo-con-boton">
        <h2 className="titulo-seccion">Travesías</h2>
        {soy_miembro && (
          <button className="boton boton-chico" onClick={() => setMostrarFormulario(!mostrarFormulario)}>
            {mostrarFormulario ? 'Cancelar' : '+ Nueva travesía'}
          </button>
        )}
      </div>

      {mostrarFormulario && (
        <form className="tarjeta formulario" onSubmit={enviarEvento}>
          <label>
            Título
            <input
              value={nuevoEvento.titulo}
              onChange={(e) => cambiarCampo('titulo', e.target.value)}
              placeholder="Ej: Travesía en SUP a la isla"
              required
              minLength={3}
            />
          </label>
          <label>
            Fecha y hora
            <input
              type="datetime-local"
              value={nuevoEvento.fecha}
              min={fechaMinima}
              onChange={(e) => cambiarCampo('fecha', e.target.value)}
              required
            />
          </label>
          <label>
            Punto de encuentro
            <input
              value={nuevoEvento.punto_encuentro}
              onChange={(e) => cambiarCampo('punto_encuentro', e.target.value)}
              placeholder="Ej: Bajada del Rowing"
              required
              minLength={3}
            />
          </label>
          <label>
            Embarcación
            <select value={nuevoEvento.embarcacion} onChange={(e) => cambiarCampo('embarcacion', e.target.value as EmbarcacionEvento)}>
              <option value="kayak y sup">Kayak y SUP</option>
              <option value="kayak">Solo kayak</option>
              <option value="sup">Solo SUP</option>
            </select>
          </label>
          <label>
            Descripción
            <textarea
              value={nuevoEvento.descripcion}
              onChange={(e) => cambiarCampo('descripcion', e.target.value)}
              placeholder="Recorrido, nivel, qué llevar..."
              rows={3}
            />
          </label>
          <p className="nota">Recordá: solo de día y por el canal designado por Prefectura.</p>
          <button className="boton" type="submit">Crear travesía</button>
        </form>
      )}

      {eventos.length === 0 && <p className="tarjeta vacio">Este grupo no tiene travesías próximas.</p>}
      {eventos.map((ev) => (
        <TarjetaEvento key={ev.id} evento={ev} onActualizar={cargar} mostrarGrupo={false} />
      ))}

      <section className="tarjeta">
        <h3>Miembros ({miembros.length})</h3>
        <ul className="lista-miembros">
          {miembros.map((m) => (
            <li key={m.id}>
              {m.nombre} <span className="etiqueta">{NOMBRE_EMBARCACION[m.embarcacion]}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default Grupo
