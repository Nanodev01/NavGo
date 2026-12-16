// pages/Login.tsx
// Formulario para iniciar sesion con email y contraseña.
import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guardarToken, iniciarSesion } from '../api.ts'
import type { Usuario } from '../tipos.ts'
import { mensajeDeError } from '../utilidades.ts'

interface PropsLogin {
  onLogin: (usuario: Usuario) => void
}

function Login({ onLogin }: PropsLogin) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navegar = useNavigate()

  async function enviar(evento: SubmitEvent) {
    evento.preventDefault() // evita que el formulario recargue la pagina
    setError('')
    try {
      const respuesta = await iniciarSesion(email, password)
      guardarToken(respuesta.token)
      onLogin(respuesta.usuario)
      navegar('/comunidad')
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      <h1>Ingresar</h1>

      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>

      <label>
        Contraseña
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>

      {error && <p className="error">{error}</p>}

      <button className="boton" type="submit">Ingresar</button>
      <p>
        ¿No tenés cuenta? <Link to="/registro">Registrate</Link>
      </p>
    </form>
  )
}

export default Login
