# routers/condiciones.py
# Endpoints PUBLICOS (no hace falta iniciar sesion):
#   GET /api/condiciones          -> clima, rio, semaforos y pronostico
#   GET /api/condiciones/ultimas  -> lo mismo, con los ultimos datos guardados (al instante)
#   GET /api/consejos             -> consejos y buenas practicas

from datetime import datetime

import requests
from fastapi import APIRouter, HTTPException

from servicios.cache import hora_guardado, leer_ultimo
from servicios.clima import obtener_clima
from servicios.consejos import obtener_consejos
from servicios.rio import obtener_rio, rio_vacio
from servicios.semaforo import armar_semaforos

router = APIRouter(prefix="/api", tags=["Condiciones"])


def armar_respuesta(clima, rio):
    """Junta clima, rio y semaforos con el formato que espera el frontend."""
    semaforo_ahora, pronostico = armar_semaforos(clima, rio)

    return {
        "actualizado": hora_guardado("clima"),  # cuando le pedimos los datos a la API
        "lugar": "Paraná, Entre Ríos",
        "clima": clima["actual"],
        "amanecer": clima["amanecer"],
        "atardecer": clima["atardecer"],
        "rio": rio,
        "semaforo": semaforo_ahora,
        "pronostico": pronostico,
        "aviso": "Kayak y SUP: circular solo por el canal designado por Prefectura y únicamente de día.",
        "fuentes": {
            "clima": "Open-Meteo (open-meteo.com)",
            "rio": "INA - Sistema de Alerta Hidrologico (alerta.ina.gob.ar)",
        },
    }


@router.get("/condiciones")
def ver_condiciones():
    """Junta todo lo que necesita la pantalla de inicio en un solo pedido."""
    try:
        clima = obtener_clima()
    except requests.RequestException:
        # Sin clima no podemos armar el semaforo, asi que devolvemos error
        raise HTTPException(status_code=503, detail="No se pudo obtener el clima. Probá en unos minutos.")

    rio = obtener_rio()  # este nunca lanza error: si falla trae rio["error"]
    return armar_respuesta(clima, rio)


@router.get("/condiciones/ultimas")
def ver_ultimas_condiciones():
    """Devuelve los ultimos datos guardados SIN llamar a las APIs, por eso responde al instante.

    El frontend lo usa para mostrar algo mientras espera los datos nuevos.
    Devuelve null si todavia no hay nada guardado.
    """
    clima = leer_ultimo("clima")
    if clima is None:
        return None

    # Sacamos del pronostico las horas que ya pasaron
    hora_actual = datetime.now().strftime("%Y-%m-%dT%H:00")
    horas = [hora for hora in clima["horas"] if hora["hora"] >= hora_actual]

    return armar_respuesta({**clima, "horas": horas}, leer_ultimo("rio") or rio_vacio())


@router.get("/consejos")
def ver_consejos():
    """Devuelve los consejos para remo (kayak/SUP) y para motor (lancha)."""
    return {
        "remo": obtener_consejos("remo"),
        "motor": obtener_consejos("motor"),
    }
