// components/SelectorEmbarcacion.tsx
// Tres botones para elegir Kayak, SUP o Lancha.
// Se usa en el registro y en el perfil.
// Props:
//   valor:    la embarcacion elegida ahora ('' si todavia no eligio)
//   onCambio: funcion que recibe la nueva embarcacion
import type { TipoEmbarcacion } from '../tipos.ts'

const OPCIONES: { valor: TipoEmbarcacion; texto: string; icono: string }[] = [
  { valor: 'kayak', texto: 'Kayak', icono: '🛶' },
  { valor: 'sup', texto: 'SUP', icono: '🏄' },
  { valor: 'lancha', texto: 'Lancha', icono: '🚤' },
]

interface PropsSelectorEmbarcacion {
  valor: TipoEmbarcacion | ''
  onCambio: (embarcacion: TipoEmbarcacion) => void
}

function SelectorEmbarcacion({ valor, onCambio }: PropsSelectorEmbarcacion) {
  return (
    <div className="selector-embarcacion" role="radiogroup">
      {OPCIONES.map((opcion) => (
        <button
          type="button"
          key={opcion.valor}
          role="radio"
          aria-checked={valor === opcion.valor}
          className={valor === opcion.valor ? 'elegida' : ''}
          onClick={() => onCambio(opcion.valor)}
        >
          <span className="icono">{opcion.icono}</span>
          {opcion.texto}
        </button>
      ))}
    </div>
  )
}

export default SelectorEmbarcacion
