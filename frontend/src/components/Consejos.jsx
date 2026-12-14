// components/Consejos.jsx
// Muestra los consejos con dos pestañas: Kayak/SUP y Lancha.
// Pide los consejos al backend una sola vez cuando se muestra.
import { useEffect, useState } from 'react'
import { obtenerConsejos } from '../api.js'

function Consejos({ inicial = 'remo' }) {
  const [consejos, setConsejos] = useState(null)
  const [pestania, setPestania] = useState(inicial)

  useEffect(() => {
    obtenerConsejos().then(setConsejos).catch(() => setConsejos(null))
  }, [])

  if (!consejos) return null

  return (
    <section className="tarjeta">
      <h2>Consejos y buenas prácticas</h2>
      <div className="pestanias">
        <button className={pestania === 'remo' ? 'activa' : ''} onClick={() => setPestania('remo')}>
          Kayak / SUP
        </button>
        <button className={pestania === 'motor' ? 'activa' : ''} onClick={() => setPestania('motor')}>
          Lancha
        </button>
      </div>
      <ul className="lista-consejos">
        {consejos[pestania].map((consejo) => (
          <li key={consejo}>{consejo}</li>
        ))}
      </ul>
    </section>
  )
}

export default Consejos
