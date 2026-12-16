// pages/Registro.tsx
// Formulario de registro: nombre, email, contraseña y tipo de embarcacion.
import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guardarToken, registrarUsuario } from '../api.ts'
import SelectorEmbarcacion from '../components/SelectorEmbarcacion.tsx'
import type { DatosRegistro, TipoEmbarcacion, Usuario } from '../tipos.ts'
import { mensajeDeError } from '../utilidades.ts'

// Igual que DatosRegistro, pero la embarcacion empieza vacia hasta que el usuario elige
type FormularioRegistro = Omit<DatosRegistro, 'embarcacion'> & { embarcacion: TipoEmbarcacion | '' }

interface PropsRegistro {
  onLogin: (usuario: Usuario) => void
}

function Registro({ onLogin }: PropsRegistro) {
  // Guardamos todos los campos del formulario en un solo objeto
  const [formulario, setFormulario] = useState<FormularioRegistro>({
    nombre: '',
    email: '',
    password: '',
    embarcacion: '',
  })
  const [error, setError] = useState('')
  const navegar = useNavigate()

  // Actualiza un solo campo del formulario.
  // <C ...> hace que el valor tenga que ser del tipo de ese campo
  function cambiarCampo<C extends keyof FormularioRegistro>(campo: C, valor: FormularioRegistro[C]) {
    setFormulario({ ...formulario, [campo]: valor })
  }

  async function enviar(evento: SubmitEvent) {
    evento.preventDefault()
    setError('')

    const { embarcacion } = formulario
    if (!embarcacion) {
      setError('Elegí tu tipo de embarcación')
      return
    }
    if (formulario.password.length < 6) {
      setError('La contraseña tiene que tener al menos 6 caracteres')
      return
    }

    try {
      const respuesta = await registrarUsuario({ ...formulario, embarcacion })
      guardarToken(respuesta.token)
      onLogin(respuesta.usuario)
      navegar('/comunidad')
    } catch (e) {
      setError(mensajeDeError(e))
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
