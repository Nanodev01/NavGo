// components/Navbar.tsx
// Barra de arriba. Cambia los links segun si hay usuario logueado o no.
import { Link, NavLink } from 'react-router-dom'
import type { Usuario } from '../tipos.ts'

interface PropsNavbar {
  usuario: Usuario | null
  onSalir: () => void
}

function Navbar({ usuario, onSalir }: PropsNavbar) {
  return (
    <header className="navbar">
      <Link to="/" className="logo">
        <img src="/icono.svg" alt="" width="28" height="28" />
        NavGo
      </Link>

      <nav className="navbar-links">
        <NavLink to="/" end>Inicio</NavLink>
        {usuario ? (
          <>
            <NavLink to="/comunidad">Comunidad</NavLink>
            <NavLink to="/perfil">{usuario.nombre}</NavLink>
            <button className="boton-link" onClick={onSalir}>Salir</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Ingresar</NavLink>
            <NavLink to="/registro" className="boton-chico">Registrarme</NavLink>
          </>
        )}
      </nav>
    </header>
  )
}

export default Navbar
