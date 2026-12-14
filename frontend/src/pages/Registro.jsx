// pages/Registro.jsx
// Formulario de registro: nombre, email, contraseña y tipo de embarcacion.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guardarToken, registrarUsuario } from '../api.js'
import SelectorEmbarcacion from '../components/SelectorEmbarcacion.jsx'

function Registro({ onLogin }) {
  // Guardamos todos los campos del formulario en un solo objeto
  const [formulario, setFormulario] = useState({
    nombre: '',
    email: '',
    password: '',
    embarcacion: '',
  })
  const [error, setError] = useState('')
  const navegar = useNavigate()

  // Actualiza un solo campo del formulario
  function cambiarCampo(campo, valor) {
    setFormulario({ ...formulario, [campo]: valor })
  }

  async function enviar(evento) {
    evento.preventDefault()
    setError('')

    if (!formulario.embarcacion) {
      setError('Elegí tu tipo de embarcación')
      return
    }
    if (formulario.password.length < 6) {
      setError('La contraseña tiene que tener al menos 6 caracteres')
      return
    }

    try {
      const respuesta = await registrarUsuario(formulario)
      guardarToken(respuesta.token)
      onLogin(respuesta.usuario)
      navegar('/comunidad')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      <h1>Crear cuenta</h1>

      <label>
        Nombre
        <input value={formulario.nombre} onChange={(e) => cambiarCampo('nombre', e.target.value)} required />
      </label>

      <label>
        Email
        <input
          type="email"
          value={formulario.email}
          onChange={(e) => cambiarCampo('email', e.target.value)}
          required
        />
      </label>

      <label>
        Contraseña
        <input
          type="password"
          value={formulario.password}
          onChange={(e) => cambiarCampo('password', e.target.value)}
          required
        />
      </label>

      <p className="label">¿Qué embarcación tenés?</p>
      <SelectorEmbarcacion valor={formulario.embarcacion} onCambio={(v) => cambiarCampo('embarcacion', v)} />

      {error && <p className="error">{error}</p>}

      <button className="boton" type="submit">Registrarme</button>
      <p>
        ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
      </p>
    </form>
  )
}

export default Registro
