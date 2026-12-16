// pages/Inicio.tsx
// Pantalla principal (publica). Muestra:
//   - clima actual
//   - semaforo para Kayak/SUP y para Lancha
//   - pronostico de las proximas horas
//   - estado del rio (altura y caudal)
//   - consejos
// Para no hacer esperar, primero muestra los ultimos datos guardados en el backend
// y los reemplaza cuando llegan los nuevos. Siempre se ve la hora de los datos.
// Si el usuario esta logueado, su semaforo aparece primero y resaltado.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerCondiciones, obtenerUltimasCondiciones } from '../api.ts'
import Semaforo from '../components/Semaforo.tsx'
import Pronostico from '../components/Pronostico.tsx'
import EstadoRio from '../components/EstadoRio.tsx'
import Consejos from '../components/Consejos.tsx'
import type { Condiciones, TipoSemaforo, Usuario } from '../tipos.ts'
import { direccionViento, horaOFecha, mensajeDeError, semaforoDeEmbarcacion, soloHora } from '../utilidades.ts'

interface PropsInicio {
  usuario: Usuario | null
}

function Inicio({ usuario }: PropsInicio) {
  const [condiciones, setCondiciones] = useState<Condiciones | null>(null)
  // true cuando lo que se ve es lo recien pedido (y no lo guardado)
  const [alDia, setAlDia] = useState(false)
  const [error, setError] = useState('')

  function cargar() {
    setError('')
    obtenerCondiciones()
      .then((nuevas) => {
        setCondiciones(nuevas)
        setAlDia(true)
      })
      .catch((e) => setError(mensajeDeError(e)))
  }

  // Se ejecuta una sola vez, cuando se abre la pagina
  useEffect(() => {
    // Si los datos nuevos llegaron antes (actuales no es null), no los pisamos con los guardados
    obtenerUltimasCondiciones()
      .then((guardadas) => setCondiciones((actuales) => actuales ?? guardadas))
      .catch(() => {}) // no importa si falla: igual estamos pidiendo los nuevos
    cargar()
  }, [])

  // Solo mostramos el error en toda la pantalla si no hay ningun dato para mostrar
  if (error && !condiciones) {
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
  const hora = horaOFecha(condiciones.actualizado)

  // Armamos la lista de semaforos. Si hay usuario, ponemos primero el suyo.
  let semaforos: { clave: TipoSemaforo; titulo: string }[] = [
    { clave: 'remo', titulo: 'Kayak / SUP' },
    { clave: 'motor', titulo: 'Lancha (motor)' },
  ]
  const delUsuario = usuario ? semaforoDeEmbarcacion(usuario.embarcacion) : null
  if (delUsuario === 'motor') {
    semaforos = semaforos.reverse()
  }

  return (
    <>
      <div className={'actualizacion' + (error ? ' fallo' : '')} role="status">
        {alDia && <p>✓ Datos actualizados: {hora}</p>}
        {!alDia && !error && <p>Datos guardados: {hora}. Buscando los nuevos...</p>}
        {!alDia && error && (
          <>
            <p>⚠ No se pudo actualizar. Estos datos son de: {hora}. No los uses para decidir si salir.</p>
            <button className="boton boton-chico" onClick={cargar}>Reintentar</button>
          </>
        )}
      </div>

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

      <h2 className="titulo-seccion">{alDia ? '¿Se puede salir ahora?' : 'Así estaba (' + hora + ')'}</h2>
      <div className={'grilla-semaforos' + (alDia ? '' : ' desactualizado')}>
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
