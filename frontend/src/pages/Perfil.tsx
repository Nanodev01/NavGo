// pages/Perfil.tsx
// Datos del usuario y opcion para cambiar el tipo de embarcacion.
import { useState } from 'react'
import { cambiarEmbarcacion } from '../api.ts'
import SelectorEmbarcacion from '../components/SelectorEmbarcacion.tsx'
import type { TipoEmbarcacion, Usuario } from '../tipos.ts'
import { mensajeDeError } from '../utilidades.ts'

interface PropsPerfil {
  usuario: Usuario
  onCambio: (usuario: Usuario) => void
}

function Perfil({ usuario, onCambio }: PropsPerfil) {
  const [mensaje, setMensaje] = useState('')

  async function elegir(embarcacion: TipoEmbarcacion) {
    setMensaje('')
    try {
      await cambiarEmbarcacion(embarcacion)
      onCambio({ ...usuario, embarcacion }) // actualizamos el usuario en App.tsx
      setMensaje('¡Listo! Se actualizó tu embarcación.')
    } catch (e) {
      setMensaje(mensajeDeError(e))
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
