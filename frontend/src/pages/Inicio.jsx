// pages/Inicio.jsx
// Pantalla principal (publica). Muestra:
//   - clima actual
//   - semaforo para Kayak/SUP y para Lancha
//   - pronostico de las proximas horas
//   - estado del rio (altura y caudal)
//   - consejos
// Si el usuario esta logueado, su semaforo aparece primero y resaltado.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerCondiciones } from '../api.js'
import Semaforo from '../components/Semaforo.jsx'
import Pronostico from '../components/Pronostico.jsx'
import EstadoRio from '../components/EstadoRio.jsx'
import Consejos from '../components/Consejos.jsx'
import { direccionViento, semaforoDeEmbarcacion, soloHora } from '../utilidades.js'

function Inicio({ usuario }) {
  const [condiciones, setCondiciones] = useState(null)
  const [error, setError] = useState('')

  function cargar() {
    setError('')
    obtenerCondiciones()
      .then(setCondiciones)
      .catch((e) => setError(e.message))
  }

  // Se ejecuta una sola vez, cuando se abre la pagina
  useEffect(() => {
    cargar()
  }, [])

  if (error) {
    return (
      <div className="tarjeta">
        <p className="error">{error}</p>
        <button className="boton" onClick={cargar}>Reintentar</button>
      </div>
    )
  }

  if (!condiciones) {
    return <p className="cargando">Consultando el clima y el río...</p>
  }

  const { clima, semaforo } = condiciones

  // Armamos la lista de semaforos. Si hay usuario, ponemos primero el suyo.
  let semaforos = [
    { clave: 'remo', titulo: 'Kayak / SUP' },
    { clave: 'motor', titulo: 'Lancha (motor)' },
  ]
  const delUsuario = usuario ? semaforoDeEmbarcacion(usuario.embarcacion) : null
  if (delUsuario === 'motor') {
    semaforos = semaforos.reverse()
  }

  return (
    <>
      <section className="clima-actual">
        <p className="lugar">{condiciones.lugar}</p>
        <p className="temperatura">{Math.round(clima.temperatura)}°</p>
        <p>{clima.descripcion}</p>
        <p className="clima-detalle">
          Viento {Math.round(clima.viento)} km/h {direccionViento(clima.direccion_viento)} · Ráfagas{' '}
          {Math.round(clima.rafagas)} km/h
        </p>
        <p className="clima-detalle">
          ☀ {soloHora(condiciones.amanecer)} — 🌙 {soloHora(condiciones.atardecer)}
        </p>
      </section>

      <h2 className="titulo-seccion">¿Se puede salir ahora?</h2>
      <div className="grilla-semaforos">
        {semaforos.map((s) => (
          <Semaforo
            key={s.clave}
            titulo={s.titulo}
            datos={semaforo[s.clave]}
            destacado={delUsuario === s.clave}
          />
        ))}
      </div>

      <p className="aviso">⚠ {condiciones.aviso}</p>

      <Pronostico horas={condiciones.pronostico} />
      <EstadoRio rio={condiciones.rio} />
      <Consejos inicial={delUsuario || 'remo'} />

      {!usuario && (
        <section className="tarjeta invitacion">
          <h2>¿Remás con amigos?</h2>
          <p>Registrate para crear grupos y organizar travesías en kayak o SUP.</p>
          <Link to="/registro" className="boton">Crear cuenta</Link>
        </section>
      )}

      <p className="nota fuentes">
        Datos: {condiciones.fuentes.clima} y {condiciones.fuentes.rio}. El semáforo es orientativo: la decisión
        final es tuya y siempre manda lo que indique Prefectura.
      </p>
    </>
  )
}

export default Inicio
