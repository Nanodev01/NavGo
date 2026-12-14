// components/SelectorEmbarcacion.jsx
// Tres botones para elegir Kayak, SUP o Lancha.
// Se usa en el registro y en el perfil.
// Props:
//   valor:    la embarcacion elegida ahora
//   onCambio: funcion que recibe la nueva embarcacion
const OPCIONES = [
  { valor: 'kayak', texto: 'Kayak', icono: '🛶' },
  { valor: 'sup', texto: 'SUP', icono: '🏄' },
  { valor: 'lancha', texto: 'Lancha', icono: '🚤' },
]

function SelectorEmbarcacion({ valor, onCambio }) {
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
