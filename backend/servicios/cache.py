# servicios/cache.py
# Un "cache" muy simple en memoria.
# Guardamos la ultima respuesta de cada API junto con la hora en que la pedimos.
# Si alguien vuelve a pedir el dato antes de que pasen MINUTOS_DE_CACHE,
# devolvemos lo guardado en vez de volver a llamar a la API externa.

import time

from config import MINUTOS_DE_CACHE

# Diccionario: clave -> (momento_en_segundos, datos)
_guardado = {}


def leer_cache(clave):
    """Devuelve los datos guardados si todavia no vencieron, si no devuelve None."""
    if clave not in _guardado:
        return None
    momento, datos = _guardado[clave]
    if time.time() - momento > MINUTOS_DE_CACHE * 60:
        return None
    return datos


def guardar_cache(clave, datos):
    """Guarda los datos con la hora actual."""
    _guardado[clave] = (time.time(), datos)
