// components/Pronostico.jsx
// Tira horizontal con el pronostico de las proximas horas.
// Cada hora muestra temperatura, viento y un punto de color para remo y motor.
import { soloHora } from '../utilidades.js'

function Pronostico({ horas }) {
  return (
    <section className="tarjeta">
      <h2>Próximas horas</h2>
      <div className="pronostico">
        {horas.map((hora) => (
          <div key={hora.hora} className={'pronostico-hora ' + (hora.es_de_dia ? '' : 'noche')}>
            <p className="pronostico-titulo">{soloHora(hora.hora)}</p>
            <p className="pronostico-temp">{Math.round(hora.temperatura)}°</p>
            <p className="pronostico-dato" title="Viento / ráfagas">
              {Math.round(hora.viento)}<small>/{Math.round(hora.rafagas)}</small> km/h
            </p>
            <p className="pronostico-dato">💧 {hora.prob_lluvia}%</p>
            <p className="pronostico-punto">
              <span className={'punto punto-' + hora.remo} /> Remo
            </p>
            <p className="pronostico-punto">
              <span className={'punto punto-' + hora.motor} /> Motor
            </p>
          </div>
        ))}
      </div>
      <p className="nota">Viento / ráfagas en km/h. Las horas oscuras son de noche.</p>
    </section>
  )
}

export default Pronostico
