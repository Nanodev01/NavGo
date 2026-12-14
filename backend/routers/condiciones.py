# routers/condiciones.py
# Endpoints PUBLICOS (no hace falta iniciar sesion):
#   GET /api/condiciones  -> clima, rio, semaforos y pronostico
#   GET /api/consejos     -> consejos y buenas practicas

import requests
from fastapi import APIRouter, HTTPException

from servicios.clima import obtener_clima
from servicios.consejos import obtener_consejos
from servicios.rio import obtener_rio
from servicios.semaforo import armar_semaforos

router = APIRouter(prefix="/api", tags=["Condiciones"])


@router.get("/condiciones")
def ver_condiciones():
    """Junta todo lo que necesita la pantalla de inicio en un solo pedido."""
    try:
        clima = obtener_clima()
    except requests.RequestException:
        # Sin clima no podemos armar el semaforo, asi que devolvemos error
        raise HTTPException(status_code=503, detail="No se pudo obtener el clima. Probá en unos minutos.")

    rio = obtener_rio()  # este nunca lanza error: si falla trae rio["error"]
    semaforo_ahora, pronostico = armar_semaforos(clima, rio)

    return {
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


@router.get("/consejos")
def ver_consejos():
    """Devuelve los consejos para remo (kayak/SUP) y para motor (lancha)."""
    return {
        "remo": obtener_consejos("remo"),
        "motor": obtener_consejos("motor"),
    }
