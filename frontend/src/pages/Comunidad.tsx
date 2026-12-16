// pages/Comunidad.tsx
// Panel del usuario logueado (la parte "red social").
//   - Proximas travesias de todos los grupos (el "muro")
//   - Lista de grupos para entrar
//   - Formulario para crear un grupo nuevo
import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearGrupo, obtenerEventos, obtenerGrupos } from '../api.ts'
import TarjetaEvento from '../components/TarjetaEvento.tsx'
import type { Evento, GrupoResumen, Usuario } from '../tipos.ts'
import { NOMBRE_EMBARCACION, mensajeDeError } from '../utilidades.ts'

interface PropsComunidad {
  usuario: Usuario
}

function Comunidad({ usuario }: PropsComunidad) {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [grupos, setGrupos] = useState<GrupoResumen[]>([])
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [nombreGrupo, setNombreGrupo] = useState('')
  const [descripcionGrupo, setDescripcionGrupo] = useState('')
  const [error, setError] = useState('')
  const navegar = useNavigate()

  function cargarDatos() {
    obtenerEventos().then(setEventos).catch((e) => setError(mensajeDeError(e)))
    obtenerGrupos().then(setGrupos).catch((e) => setError(mensajeDeError(e)))
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  async function enviarGrupo(evento: SubmitEvent) {
    evento.preventDefault()
    setError('')
    try {
      const respuesta = await crearGrupo({ nombre: nombreGrupo, descripcion: descripcionGrupo })
      navegar('/grupos/' + respuesta.id) // vamos directo al grupo nuevo
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  const misGrupos = grupos.filter((g) => g.soy_miembro)
  const otrosGrupos = grupos.filter((g) => !g.soy_miembro)

  return (
    <>
      <section className="saludo">
        <h1>Hola, {usuario.nombre} 👋</h1>
        <p>
          Navegás en <strong>{NOMBRE_EMBARCACION[usuario.embarcacion]}</strong>.{' '}
          <Link to="/">Ver si hoy se puede salir →</Link>
        </p>
      </section>

      {error && <p className="error">{error}</p>}

      <h2 className="titulo-seccion">Próximas travesías</h2>
      {eventos.length === 0 && (
        <p className="tarjeta vacio">Todavía no hay travesías. Entrá a un grupo y creá la primera.</p>
      )}
      {eventos.map((ev) => (
        <TarjetaEvento key={ev.id} evento={ev} onActualizar={cargarDatos} />
      ))}

      <div className="titulo-con-boton">
        <h2 className="titulo-seccion">Grupos</h2>
        <button className="boton boton-chico" onClick={() => setMostrarFormulario(!mostrarFormulario)}>
          {mostrarFormulario ? 'Cancelar' : '+ Nuevo grupo'}
        </button>
      </div>

      {mostrarFormulario && (
        <form className="tarjeta formulario" onSubmit={enviarGrupo}>
          <label>
            Nombre del grupo
            <input
              value={nombreGrupo}
              onChange={(e) => setNombreGrupo(e.target.value)}
              placeholder="Ej: Amigos del río"
              required
              minLength={3}
            />
          </label>
          <label>
            Descripción
            <textarea
              value={descripcionGrupo}
              onChange={(e) => setDescripcionGrupo(e.target.value)}
              placeholder="¿Qué hacen? ¿Cuándo salen?"
              rows={3}
            />
          </label>
          <button className="boton" type="submit">Crear grupo</button>
        </form>
      )}

      <ListaGrupos titulo="Mis grupos" grupos={misGrupos} vacio="Todavía no estás en ningún grupo." />
      <ListaGrupos titulo="Otros grupos" grupos={otrosGrupos} vacio="No hay otros grupos por ahora." />
    </>
  )
}

interface PropsListaGrupos {
  titulo: string
  grupos: GrupoResumen[]
  vacio: string
}

// Componente chico que solo se usa en esta pagina, por eso esta en el mismo archivo
function ListaGrupos({ titulo, grupos, vacio }: PropsListaGrupos) {
  return (
    <section className="tarjeta">
      <h3>{titulo}</h3>
      {grupos.length === 0 && <p className="vacio">{vacio}</p>}
      <ul className="lista-grupos">
        {grupos.map((g) => (
          <li key={g.id}>
            <Link to={'/grupos/' + g.id}>
              <strong>{g.nombre}</strong>
              <span>{g.miembros} miembro{g.miembros === 1 ? '' : 's'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Comunidad
