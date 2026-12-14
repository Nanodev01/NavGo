// pages/Perfil.jsx
// Datos del usuario y opcion para cambiar el tipo de embarcacion.
import { useState } from 'react'
import { cambiarEmbarcacion } from '../api.js'
import SelectorEmbarcacion from '../components/SelectorEmbarcacion.jsx'

function Perfil({ usuario, onCambio }) {
  const [mensaje, setMensaje] = useState('')

  async function elegir(embarcacion) {
    setMensaje('')
    try {
      await cambiarEmbarcacion(embarcacion)
      onCambio({ ...usuario, embarcacion }) // actualizamos el usuario en App.jsx
      setMensaje('¡Listo! Se actualizó tu embarcación.')
    } catch (e) {
      setMensaje(e.message)
    }
  }

  return (
    <section className="tarjeta formulario">
      <h1>Mi perfil</h1>
      <p><strong>Nombre:</strong> {usuario.nombre}</p>
      <p><strong>Email:</strong> {usuario.email}</p>

      <p className="label">Mi embarcación</p>
      <SelectorEmbarcacion valor={usuario.embarcacion} onCambio={elegir} />
      {mensaje && <p className="nota">{mensaje}</p>}
    </section>
  )
}

export default Perfil
