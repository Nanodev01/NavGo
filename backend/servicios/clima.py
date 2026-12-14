# servicios/clima.py
# Se encarga de pedirle el pronostico a Open-Meteo y dejarlo "prolijo"
# para que el resto de la app lo use facil.

import requests

from config import HORAS_DE_PRONOSTICO, LATITUD, LONGITUD, URL_CLIMA, ZONA_HORARIA
from servicios.cache import guardar_cache, leer_cache

# Open-Meteo devuelve el estado del cielo como un numero (codigo WMO).
# Este diccionario traduce el numero a texto en castellano.
DESCRIPCION_CODIGOS = {
    0: "Despejado",
    1: "Mayormente despejado",
    2: "Parcialmente nublado",
    3: "Nublado",
    45: "Niebla",
    48: "Niebla con escarcha",
    51: "Llovizna leve",
    53: "Llovizna",
    55: "Llovizna intensa",
    61: "Lluvia leve",
    63: "Lluvia",
    65: "Lluvia intensa",
    80: "Chaparrones leves",
    81: "Chaparrones",
    82: "Chaparrones fuertes",
    95: "Tormenta",
    96: "Tormenta con granizo",
    99: "Tormenta fuerte con granizo",
}


def describir_codigo(codigo):
    """Devuelve el texto del estado del cielo. Si no conocemos el codigo devolvemos 'Variable'."""
    return DESCRIPCION_CODIGOS.get(codigo, "Variable")


def obtener_clima():
    """Pide el clima actual y el pronostico de las proximas horas.

    Devuelve un diccionario con:
      - actual: el clima de este momento
      - horas: lista con el pronostico hora por hora
      - amanecer / atardecer de hoy
    """
    datos_guardados = leer_cache("clima")
    if datos_guardados is not None:
        return datos_guardados

    parametros = {
        "latitude": LATITUD,
        "longitude": LONGITUD,
        "timezone": ZONA_HORARIA,
        "forecast_hours": HORAS_DE_PRONOSTICO,
        "current": "temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,is_day",
        "hourly": "temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,weather_code,is_day",
        "daily": "sunrise,sunset",
        "forecast_days": 1,
    }
    respuesta = requests.get(URL_CLIMA, params=parametros, timeout=15)
    respuesta.raise_for_status()  # si la API responde con error, esto lanza una excepcion
    json_api = respuesta.json()

    actual = json_api["current"]
    clima_actual = {
        "hora": actual["time"],
        "temperatura": actual["temperature_2m"],
        "viento": actual["wind_speed_10m"],
        "rafagas": actual["wind_gusts_10m"],
        "direccion_viento": actual["wind_direction_10m"],
        "codigo": actual["weather_code"],
        "descripcion": describir_codigo(actual["weather_code"]),
        "es_de_dia": actual["is_day"] == 1,
        "prob_lluvia": 0,  # el dato "current" no trae probabilidad, lo completamos abajo
    }

    # Open-Meteo devuelve el pronostico horario como listas separadas
    # (una lista de horas, otra de temperaturas, etc). Las juntamos en
    # una lista de diccionarios, uno por hora, que es mas comodo.
    horario = json_api["hourly"]
    horas = []
    for i in range(len(horario["time"])):
        horas.append({
            "hora": horario["time"][i],
            "temperatura": horario["temperature_2m"][i],
            "viento": horario["wind_speed_10m"][i],
            "rafagas": horario["wind_gusts_10m"][i],
            "prob_lluvia": horario["precipitation_probability"][i] or 0,
            "codigo": horario["weather_code"][i],
            "descripcion": describir_codigo(horario["weather_code"][i]),
            "es_de_dia": horario["is_day"][i] == 1,
        })

    # Usamos la probabilidad de lluvia de la hora actual para el clima actual
    if len(horas) > 0:
        clima_actual["prob_lluvia"] = horas[0]["prob_lluvia"]

    resultado = {
        "actual": clima_actual,
        "horas": horas,
        "amanecer": json_api["daily"]["sunrise"][0],
        "atardecer": json_api["daily"]["sunset"][0],
    }
    guardar_cache("clima", resultado)
    return resultado
