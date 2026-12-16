// components/EstadoRio.tsx
// Muestra la altura y el caudal del rio Parana (datos del INA)
// y un mini grafico de barras con la altura de los ultimos dias.

import type { Rio, Tendencia } from '../tipos.ts'

const FLECHAS: Record<Tendencia, string> = {
  subiendo: '↑',
  bajando: '↓',
  estable: '→',
  'sin datos': '',
}

interface PropsEstadoRio {
  rio: Rio
}

function EstadoRio({ rio }: PropsEstadoRio) {
  if (rio.error) {
    return (
      <section className="tarjeta">
        <h2>Río Paraná</h2>
        <p className="error">{rio.error}</p>
      </section>
    )
  }

  // Para el mini grafico: calculamos el alto de cada barra en proporcion
  const valores = rio.historial_altura.map((m) => m.valor)
  const minimo = Math.min(...valores) - 0.05
  const maximo = Math.max(...valores)

  const flecha = FLECHAS[rio.tendencia]

  return (
    <section className="tarjeta">
      <h2>Río Paraná</h2>
      <div className="datos-rio">
        <div>
          <p className="dato-grande">
            {rio.altura !== null ? rio.altura.toFixed(2) + ' m' : '—'}
          </p>
          <p className="dato-etiqueta">Altura {flecha} {rio.tendencia}</p>
        </div>
        <div>
          <p className="dato-grande">
            {rio.caudal !== null ? rio.caudal.toLocaleString('es-AR') : '—'}
          </p>
          <p className="dato-etiqueta">Caudal (m³/s)</p>
        </div>
      </div>

      {valores.length > 1 && (
        <div className="mini-grafico" aria-label="Altura del río en los últimos días">
          {rio.historial_altura.map((m) => (
            <div key={m.fecha} className="barra-contenedor" title={m.valor + ' m'}>
              <div className="barra" style={{ height: ((m.valor - minimo) / (maximo - minimo || 1)) * 100 + '%' }} />
              <span>{m.fecha.slice(8, 10)}</span>
            </div>
          ))}
        </div>
      )}

      {rio.aviso && <p className="aviso">⚠ {rio.aviso}</p>}

      <p className="nota">
        {rio.estacion}. Altura del {rio.altura_fecha?.slice(0, 10)}, caudal del {rio.caudal_fecha?.slice(0, 10)}.
      </p>
    </section>
  )
}

export default EstadoRio
