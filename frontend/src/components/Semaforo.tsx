// components/Semaforo.tsx
// Muestra un semaforo (tres luces) con el color actual y los motivos.
// Props:
//   titulo:   texto de arriba (ej: "Kayak / SUP")
//   datos:    { color: "verde" | "amarillo" | "rojo", motivos: [...] }
//   destacado: si es true se resalta (es la embarcacion del usuario)
import type { ColorSemaforo, DatosSemaforo } from '../tipos.ts'
import { TEXTO_SEMAFORO } from '../utilidades.ts'

interface PropsSemaforo {
  titulo: string
  datos: DatosSemaforo
  destacado: boolean
}

function Semaforo({ titulo, datos, destacado }: PropsSemaforo) {
  const colores: ColorSemaforo[] = ['rojo', 'amarillo', 'verde']

  return (
    <div className={'tarjeta semaforo ' + (destacado ? 'destacado' : '')}>
      <div className="semaforo-luces" aria-hidden="true">
        {colores.map((color) => (
          <span key={color} className={'luz luz-' + color + (datos.color === color ? ' encendida' : '')} />
        ))}
      </div>

      <div className="semaforo-texto">
        <p className="semaforo-titulo">
          {titulo}
          {destacado && <span className="etiqueta">Tu embarcación</span>}
        </p>
        <p className={'semaforo-estado texto-' + datos.color}>{TEXTO_SEMAFORO[datos.color]}</p>
        <ul className="motivos">
          {datos.motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default Semaforo
