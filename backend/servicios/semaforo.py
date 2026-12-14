# servicios/semaforo.py
# La "logica de negocio" principal de la app: decide si conviene salir a navegar.
#
# Hay dos semaforos:
#   - "remo"  -> kayak y SUP
#   - "motor" -> lanchas
#
# Cada regla que se cumple agrega un "motivo" y sube el color:
#   verde = se puede salir, amarillo = precaucion, rojo = no salir.
# El color final es el PEOR de todos los motivos.

import config

# Orden de gravedad de los colores, para poder comparar cual es peor
GRAVEDAD = {"verde": 0, "amarillo": 1, "rojo": 2}

# Codigos de clima de Open-Meteo que son tormenta
CODIGOS_TORMENTA = [95, 96, 99]


def peor_color(color_a, color_b):
    """Devuelve el color mas grave entre dos."""
    if GRAVEDAD[color_a] >= GRAVEDAD[color_b]:
        return color_a
    return color_b


def evaluar_remo(clima, rio):
    """Semaforo para kayak y SUP.

    clima: diccionario de una hora (viento, rafagas, prob_lluvia, codigo, es_de_dia)
    rio:   diccionario con la altura del rio (puede venir en None si el INA no respondio)
    """
    color = "verde"
    motivos = []

    # 1) De noche no se puede circular en kayak / SUP
    if not clima["es_de_dia"]:
        color = peor_color(color, "rojo")
        motivos.append("Es de noche: kayak y SUP no pueden circular")

    # 2) Tormenta
    if clima["codigo"] in CODIGOS_TORMENTA:
        color = peor_color(color, "rojo")
        motivos.append("Hay tormenta")

    # 3) Viento y rafagas (mismos limites para los dos):
    #    menos de 15 km/h verde, de 15 a 22 amarillo, mas de 22 rojo
    for nombre, valor in [("Viento", clima["viento"]), ("Ráfagas", clima["rafagas"])]:
        if valor > config.KAYAK_VIENTO_PELIGRO:
            color = peor_color(color, "rojo")
            motivos.append(f"{nombre} de {valor} km/h: mucho esfuerzo y riesgo para remar")
        elif valor >= config.KAYAK_VIENTO_PRECAUCION:
            color = peor_color(color, "amarillo")
            motivos.append(f"{nombre} de {valor} km/h: remar con precaución")

    # 4) Lluvia
    if clima["prob_lluvia"] >= config.LLUVIA_PRECAUCION:
        color = peor_color(color, "amarillo")
        motivos.append(f"Probabilidad de lluvia alta ({clima['prob_lluvia']}%)")

    # 5) Caudal del rio: menos de 16.000 verde, 16.000 a 22.000 amarillo, mas de 22.000 rojo
    caudal = rio.get("caudal")
    if caudal is not None:
        if caudal > config.KAYAK_CAUDAL_PELIGRO:
            color = peor_color(color, "rojo")
            motivos.append(f"Caudal muy alto ({caudal} m³/s): correntada fuerte")
        elif caudal >= config.KAYAK_CAUDAL_PRECAUCION:
            color = peor_color(color, "amarillo")
            motivos.append(f"Caudal elevado ({caudal} m³/s): más correntada")

    # 6) Altura del rio:
    #    1,50 a 3,20 m verde
    #    1,00 a 1,50 m o 3,20 a 4,00 m amarillo
    #    menos de 1,00 m o mas de 4,00 m rojo
    altura = rio.get("altura")
    if altura is not None:
        if altura < config.KAYAK_ALTURA_MINIMA or altura > config.KAYAK_ALTURA_MAXIMA:
            color = peor_color(color, "rojo")
            motivos.append(f"Altura del río fuera de rango seguro ({altura} m)")
        elif altura < config.KAYAK_ALTURA_IDEAL_MIN or altura > config.KAYAK_ALTURA_IDEAL_MAX:
            color = peor_color(color, "amarillo")
            motivos.append(f"Altura del río para tener cuidado ({altura} m)")

    if color == "verde":
        motivos.append("Condiciones buenas para remar")

    return {"color": color, "motivos": motivos}


def evaluar_motor(clima, rio):
    """Semaforo para lanchas (embarcaciones a motor)."""
    color = "verde"
    motivos = []

    # 1) De noche se puede, pero con luces reglamentarias y mas cuidado
    if not clima["es_de_dia"]:
        color = peor_color(color, "amarillo")
        motivos.append("Es de noche: navegar con luces reglamentarias")

    # 2) Tormenta
    if clima["codigo"] in CODIGOS_TORMENTA:
        color = peor_color(color, "rojo")
        motivos.append("Hay tormenta")

    # 3) Viento
    if clima["viento"] >= config.MOTOR_VIENTO_PELIGRO:
        color = peor_color(color, "rojo")
        motivos.append(f"Viento muy fuerte ({clima['viento']} km/h)")
    elif clima["viento"] >= config.MOTOR_VIENTO_PRECAUCION:
        color = peor_color(color, "amarillo")
        motivos.append(f"Viento moderado, va a haber ola ({clima['viento']} km/h)")

    # 4) Rafagas
    if clima["rafagas"] >= config.MOTOR_RAFAGA_PELIGRO:
        color = peor_color(color, "rojo")
        motivos.append(f"Ráfagas peligrosas ({clima['rafagas']} km/h)")
    elif clima["rafagas"] >= config.MOTOR_RAFAGA_PRECAUCION:
        color = peor_color(color, "amarillo")
        motivos.append(f"Ráfagas fuertes ({clima['rafagas']} km/h)")

    # 5) Lluvia
    if clima["prob_lluvia"] >= config.LLUVIA_PRECAUCION:
        color = peor_color(color, "amarillo")
        motivos.append(f"Probabilidad de lluvia alta ({clima['prob_lluvia']}%)")

    # 6) Altura del rio: muy alto (troncos, camalotes) o muy bajo (bancos de arena)
    altura = rio.get("altura")
    if altura is not None:
        if altura >= config.RIO_ALTURA_EVACUACION:
            color = peor_color(color, "amarillo")
            motivos.append(f"Río muy crecido ({altura} m): atento a troncos y camalotes")
        elif altura <= config.RIO_ALTURA_BAJA:
            color = peor_color(color, "amarillo")
            motivos.append(f"Río bajo ({altura} m): cuidado con los bancos de arena")

    if color == "verde":
        motivos.append("Condiciones buenas para navegar")

    return {"color": color, "motivos": motivos}


def armar_semaforos(clima, rio):
    """Arma los dos semaforos de AHORA y los de cada hora del pronostico."""
    ahora = {
        "remo": evaluar_remo(clima["actual"], rio),
        "motor": evaluar_motor(clima["actual"], rio),
    }

    pronostico = []
    for hora in clima["horas"]:
        pronostico.append({
            **hora,  # copiamos todos los datos del clima de esa hora
            "remo": evaluar_remo(hora, rio)["color"],
            "motor": evaluar_motor(hora, rio)["color"],
        })

    return ahora, pronostico
