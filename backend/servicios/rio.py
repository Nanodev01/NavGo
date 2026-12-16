# servicios/rio.py
# Se encarga de pedirle al INA (Instituto Nacional del Agua) la altura
# y el caudal del rio Parana en el puerto de Parana.

from datetime import date, timedelta

import requests

from config import ESTACION_PARANA, URL_INA, VARIABLE_ALTURA, VARIABLE_CAUDAL
from servicios.cache import guardar_cache, leer_cache, leer_ultimo


def pedir_serie_ina(variable, dias_atras):
    """Pide al INA los datos de una variable (altura o caudal) de los ultimos dias.

    Devuelve una lista de mediciones ordenadas de la mas vieja a la mas nueva,
    cada una con la forma {"fecha": "...", "valor": 1.23}.
    """
    hoy = date.today()
    parametros = {
        "timeStart": str(hoy - timedelta(days=dias_atras)),
        "timeEnd": str(hoy + timedelta(days=1)),
        "siteCode": ESTACION_PARANA,
        "varId": variable,
        "format": "json",
    }
    # OJO: la API del INA es rara, espera la URL como ".../datos&timeStart=..."
    # (con "&" y no con "?"). Si usamos params= de requests pone "?" y la API
    # responde "Argumento timeStart faltante". Por eso armamos la URL a mano.
    url = URL_INA
    for clave, valor in parametros.items():
        url += f"&{clave}={valor}"
    respuesta = requests.get(url, timeout=30)
    respuesta.raise_for_status()
    json_api = respuesta.json()

    mediciones = []
    for dato in json_api.get("data", []):
        mediciones.append({"fecha": dato["timestart"], "valor": dato["valor"]})

    mediciones.sort(key=lambda m: m["fecha"])
    return mediciones


def calcular_tendencia(mediciones):
    """Mira las dos ultimas mediciones y dice si el rio esta subiendo, bajando o estable."""
    if len(mediciones) < 2:
        return "sin datos"
    diferencia = mediciones[-1]["valor"] - mediciones[-2]["valor"]
    if diferencia > 0.02:
        return "subiendo"
    if diferencia < -0.02:
        return "bajando"
    return "estable"


def rio_vacio():
    """Los datos del rio cuando todavia no sabemos nada."""
    return {
        "estacion": "Puerto Paraná (escala de Prefectura)",
        "altura": None,
        "altura_fecha": None,
        "tendencia": "sin datos",
        "historial_altura": [],
        "caudal": None,
        "caudal_fecha": None,
        "aviso": None,  # texto si mostramos datos guardados porque el INA no respondio
        "error": None,
    }


def obtener_rio():
    """Devuelve la altura y el caudal mas recientes del rio en Parana.

    Si el INA no responde usamos los ultimos datos guardados y lo avisamos en "aviso".
    Si tampoco hay datos guardados, devolvemos los valores en None y un mensaje
    de error, para que la pantalla de inicio igual pueda mostrar el clima.
    """
    datos_guardados = leer_cache("rio")
    if datos_guardados is not None:
        return datos_guardados

    resultado = rio_vacio()

    try:
        alturas = pedir_serie_ina(VARIABLE_ALTURA, 10)
        if len(alturas) > 0:
            resultado["altura"] = alturas[-1]["valor"]
            resultado["altura_fecha"] = alturas[-1]["fecha"]
            resultado["tendencia"] = calcular_tendencia(alturas)
            resultado["historial_altura"] = alturas[-7:]  # ultimos 7 datos para el grafico

        # El caudal se publica con menos frecuencia, por eso pedimos mas dias
        caudales = pedir_serie_ina(VARIABLE_CAUDAL, 30)
        if len(caudales) > 0:
            resultado["caudal"] = round(caudales[-1]["valor"])
            resultado["caudal_fecha"] = caudales[-1]["fecha"]
    except requests.RequestException:
        # En ninguno de los dos casos guardamos en cache, asi se reintenta en el proximo pedido
        ultimo = leer_ultimo("rio")
        if ultimo is not None:
            return {**ultimo, "aviso": "El INA no responde: son los últimos datos guardados"}
        resultado["error"] = "No se pudo consultar al INA en este momento"
        return resultado

    guardar_cache("rio", resultado)
    return resultado
