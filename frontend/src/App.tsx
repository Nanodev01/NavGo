// App.tsx
// Componente principal. Tiene dos responsabilidades:
//   1. Guardar quien es el usuario logueado (estado "usuario").
//   2. Definir las rutas (que pagina se muestra en cada URL).
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { borrarToken, cerrarSesion, leerToken, obtenerUsuarioActual } from './api.ts'
import Navbar from './components/Navbar.tsx'
import Inicio from './pages/Inicio.tsx'
import Login from './pages/Login.tsx'
import Registro from './pages/Registro.tsx'
import Comunidad from './pages/Comunidad.tsx'
import Grupo from './pages/Grupo.tsx'
import Perfil from './pages/Perfil.tsx'
import type { Usuario } from './tipos.ts'

function App() {
  // usuario = null significa "no hay nadie logueado"
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  // mientras revisamos si el token guardado sigue valido, no mostramos nada
  const [revisandoSesion, setRevisandoSesion] = useState(true)

  // Al abrir la app: si hay un token guardado, le preguntamos al backend de quien es
  useEffect(() => {
    if (!leerToken()) {
      setRevisandoSesion(false)
      return
    }
    obtenerUsuarioActual()
      .then((datos) => setUsuario(datos))
      .catch(() => borrarToken()) // el token ya no sirve, lo borramos
      .finally(() => setRevisandoSesion(false))
  }, [])

  async function salir() {
    try {
      await cerrarSesion()
    } catch {
      // si falla igual cerramos la sesion del lado del navegador
    }
    borrarToken()
    setUsuario(null)
  }

  if (revisandoSesion) {
    return <p className="cargando">Cargando...</p>
  }

  // Si no hay usuario, las paginas privadas redirigen al login.
  // Recibe una funcion que arma la pagina: asi la pagina siempre recibe un usuario que existe.
  function soloLogueado(armarPagina: (usuario: Usuario) => ReactNode) {
    return usuario ? armarPagina(usuario) : <Navigate to="/login" />
  }

  return (
    <>
      <Navbar usuario={usuario} onSalir={salir} />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Inicio usuario={usuario} />} />
          <Route path="/login" element={<Login onLogin={setUsuario} />} />
          <Route path="/registro" element={<Registro onLogin={setUsuario} />} />
          <Route path="/comunidad" element={soloLogueado((u) => <Comunidad usuario={u} />)} />
          <Route path="/grupos/:id" element={soloLogueado(() => <Grupo />)} />
          <Route path="/perfil" element={soloLogueado((u) => <Perfil usuario={u} onCambio={setUsuario} />)} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  )
}

export default App
