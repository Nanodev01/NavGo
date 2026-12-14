# servicios/consejos.py
# Lista fija de consejos y buenas practicas para cada tipo de embarcacion.
# No hace falta guardarlos en la base de datos porque no cambian.

CONSEJOS = {
    "remo": [
        "Usá siempre chaleco salvavidas, aunque sepas nadar.",
        "Circulá solo por el canal designado por Prefectura para kayak y SUP.",
        "No salgas de noche: kayak y SUP no pueden navegar después de la puesta del sol.",
        "Avisá a alguien por donde vas a ir y a que hora pensás volver.",
        "Remá cerca de la costa y alejado del canal de navegación de los barcos.",
        "Llevá agua, protector solar y el celular en una bolsa estanca.",
        "Si el viento sopla en contra de la corriente se forma ola: volvé antes.",
        "En SUP usá el leash (correa) atado al tobillo o a la cintura.",
    ],
    "motor": [
        "Llevá la documentación de la embarcación y el carnet de timonel.",
        "Revisá combustible, batería y luces antes de salir.",
        "Chalecos salvavidas para todos los tripulantes, a mano.",
        "Respetá la velocidad cerca de costas, guarderías y balnearios.",
        "Atención a kayaks y SUP: pasá lejos y despacio, la ola los da vuelta.",
        "De noche navegá solo con luces reglamentarias encendidas.",
        "Informá tu salida en la guardería o a Prefectura si vas lejos.",
        "Con el río crecido bajá la velocidad: hay troncos y camalotes.",
    ],
}


def obtener_consejos(tipo):
    """Devuelve la lista de consejos de un tipo ('remo' o 'motor')."""
    return CONSEJOS.get(tipo, [])
