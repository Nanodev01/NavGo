# servicios/cache.py
# Un "cache" simple: guardamos la ultima respuesta de cada API con la hora en que la pedimos.
# Sirve para dos cosas:
#   1. Si alguien vuelve a pedir el dato antes de que pasen MINUTOS_DE_CACHE,
#      devolvemos lo guardado en vez de volver a llamar a la API externa.
#   2. Tambien lo escribimos en un archivo JSON. Asi, aunque se reinicie el servidor
#      o se caiga una API, siempre tenemos los ultimos datos para mostrar.

import json
import os
import time
from datetime import datetime
from threading import Lock

from config import ARCHIVO_ULTIMOS_DATOS, MINUTOS_DE_CACHE

# FastAPI atiende varios pedidos a la vez. El candado evita que dos escriban el archivo juntos.
_candado = Lock()


def _leer_archivo():
    """Lee el JSON al iniciar el servidor. Si no existe o esta roto, empezamos sin datos."""
    try:
        with open(ARCHIVO_ULTIMOS_DATOS, encoding="utf-8") as archivo:
            contenido = json.load(archivo)
    except (OSError, ValueError):
        return {}
    return contenido if isinstance(contenido, dict) else {}


# Diccionario: clave -> {"momento": segundos, "datos": ...}
_guardado = _leer_archivo()


def leer_cache(clave):
    """Devuelve los datos guardados si todavia no vencieron, si no devuelve None."""
    if clave not in _guardado:
        return None
    if time.time() - _guardado[clave]["momento"] > MINUTOS_DE_CACHE * 60:
        return None
    return _guardado[clave]["datos"]


def leer_ultimo(clave):
    """Devuelve los ultimos datos guardados sin importar cuan viejos son (o None si no hay)."""
    if clave not in _guardado:
        return None
    return _guardado[clave]["datos"]


def hora_guardado(clave):
    """Devuelve cuando se guardo el dato, con el formato "2026-12-16T20:05" (o None si no hay)."""
    if clave not in _guardado:
        return None
    return datetime.fromtimestamp(_guardado[clave]["momento"]).isoformat(timespec="minutes")


def guardar_cache(clave, datos):
    """Guarda los datos con la hora actual, en memoria y en el archivo JSON."""
    with _candado:
        _guardado[clave] = {"momento": time.time(), "datos": datos}

        # Escribimos en un archivo temporal y despues lo renombramos: si el servidor
        # se corta justo en el medio, el JSON anterior queda sano.
        temporal = ARCHIVO_ULTIMOS_DATOS + ".tmp"
        try:
            with open(temporal, "w", encoding="utf-8") as archivo:
                json.dump(_guardado, archivo, ensure_ascii=False, indent=2)
            os.replace(temporal, ARCHIVO_ULTIMOS_DATOS)
        except OSError as error:
            # Sin archivo la app igual funciona, solo avisamos en la consola
            print("No se pudo guardar", ARCHIVO_ULTIMOS_DATOS, "-", error)
