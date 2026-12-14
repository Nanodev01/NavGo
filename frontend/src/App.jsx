// App.jsx
// Componente principal. Tiene dos responsabilidades:
//   1. Guardar quien es el usuario logueado (estado "usuario").
//   2. Definir las rutas (que pagina se muestra en cada URL).
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { borrarToken, cerrarSesion, leerToken, obtenerUsuarioActual } from './api.js'
import Navbar from './components/Navbar.jsx'
import Inicio from './pages/Inicio.jsx'
import Login from './pages/Login.jsx'
import Registro from './pages/Registro.jsx'
import Comunidad from './pages/Comunidad.jsx'
import Grupo from './pages/Grupo.jsx'
import Perfil from './pages/Perfil.jsx'

function App() {
  // usuario = null significa "no hay nadie logueado"
  const [usuario, setUsuario] = useState(null)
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

  // Si no hay usuario, las paginas privadas redirigen al login
  function soloLogueado(pagina) {
    return usuario ? pagina : <Navigate to="/login" />
  }

  return (
    <>
      <Navbar usuario={usuario} onSalir={salir} />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Inicio usuario={usuario} />} />
          <Route path="/login" element={<Login onLogin={setUsuario} />} />
          <Route path="/registro" element={<Registro onLogin={setUsuario} />} />
          <Route path="/comunidad" element={soloLogueado(<Comunidad usuario={usuario} />)} />
          <Route path="/grupos/:id" element={soloLogueado(<Grupo usuario={usuario} />)} />
          <Route path="/perfil" element={soloLogueado(<Perfil usuario={usuario} onCambio={setUsuario} />)} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  )
}

export default App
