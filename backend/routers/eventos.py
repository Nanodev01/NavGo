# routers/eventos.py
# Endpoints de eventos (travesias / juntadas). Requieren sesion iniciada.

from fastapi import APIRouter, Depends, HTTPException

from database import obtener_conexion
from schemas import NuevoEvento
from seguridad import obtener_usuario_actual

router = APIRouter(prefix="/api", tags=["Eventos"])


def listar_eventos(conexion, usuario_id, grupo_id=None):
    """Devuelve los eventos que todavia no pasaron, del mas cercano al mas lejano.

    Si se pasa grupo_id, solo trae los eventos de ese grupo.
    Para cada evento agrega:
      - cantidad de anotados
      - me_anote: True si el usuario actual se anoto
    """
    consulta = """
        SELECT eventos.*,
               grupos.nombre AS grupo_nombre,
               usuarios.nombre AS creador_nombre,
               (SELECT COUNT(*) FROM evento_participantes ep WHERE ep.evento_id = eventos.id) AS anotados,
               (SELECT COUNT(*) FROM evento_participantes ep
                 WHERE ep.evento_id = eventos.id AND ep.usuario_id = ?) AS me_anote
        FROM eventos
        JOIN grupos ON grupos.id = eventos.grupo_id
        JOIN usuarios ON usuarios.id = eventos.creador_id
        WHERE eventos.fecha >= strftime('%Y-%m-%dT%H:%M', 'now', 'localtime')
    """
    parametros = [usuario_id]
    if grupo_id is not None:
        consulta += " AND eventos.grupo_id = ?"
        parametros.append(grupo_id)
    consulta += " ORDER BY eventos.fecha ASC"

    filas = conexion.execute(consulta, parametros).fetchall()

    eventos = []
    for fila in filas:
        evento = dict(fila)
        evento["me_anote"] = evento["me_anote"] > 0  # lo pasamos a True/False
        eventos.append(evento)
    return eventos


@router.get("/eventos")
def ver_proximos_eventos(usuario=Depends(obtener_usuario_actual)):
    """El "muro" del panel: proximos eventos de todos los grupos."""
    conexion = obtener_conexion()
    eventos = listar_eventos(conexion, usuario["id"])
    conexion.close()
    return eventos


@router.post("/grupos/{grupo_id}/eventos")
def crear_evento(grupo_id: int, datos: NuevoEvento, usuario=Depends(obtener_usuario_actual)):
    """Crea un evento dentro de un grupo. Solo los miembros del grupo pueden crearlo."""
    conexion = obtener_conexion()

    es_miembro = conexion.execute(
        "SELECT 1 FROM grupo_miembros WHERE grupo_id = ? AND usuario_id = ?", (grupo_id, usuario["id"])
    ).fetchone()
    if es_miembro is None:
        conexion.close()
        raise HTTPException(status_code=403, detail="Tenés que ser miembro del grupo para crear eventos")

    cursor = conexion.execute(
        """INSERT INTO eventos (grupo_id, creador_id, titulo, descripcion, fecha, punto_encuentro, embarcacion)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (grupo_id, usuario["id"], datos.titulo.strip(), datos.descripcion.strip(),
         datos.fecha, datos.punto_encuentro.strip(), datos.embarcacion),
    )
    evento_id = cursor.lastrowid

    # El que crea el evento queda anotado automaticamente
    conexion.execute(
        "INSERT INTO evento_participantes (evento_id, usuario_id) VALUES (?, ?)", (evento_id, usuario["id"])
    )
    conexion.commit()
    conexion.close()
    return {"mensaje": "Evento creado", "id": evento_id}


@router.post("/eventos/{evento_id}/anotarme")
def anotarme(evento_id: int, usuario=Depends(obtener_usuario_actual)):
    """Anota al usuario en un evento. INSERT OR IGNORE evita anotarlo dos veces."""
    conexion = obtener_conexion()
    existe = conexion.execute("SELECT 1 FROM eventos WHERE id = ?", (evento_id,)).fetchone()
    if existe is None:
        conexion.close()
        raise HTTPException(status_code=404, detail="El evento no existe")

    conexion.execute(
        "INSERT OR IGNORE INTO evento_participantes (evento_id, usuario_id) VALUES (?, ?)",
        (evento_id, usuario["id"]),
    )
    conexion.commit()
    conexion.close()
    return {"mensaje": "Te anotaste al evento"}


@router.delete("/eventos/{evento_id}/anotarme")
def desanotarme(evento_id: int, usuario=Depends(obtener_usuario_actual)):
    """Saca al usuario de la lista de anotados del evento."""
    conexion = obtener_conexion()
    conexion.execute(
        "DELETE FROM evento_participantes WHERE evento_id = ? AND usuario_id = ?", (evento_id, usuario["id"])
    )
    conexion.commit()
    conexion.close()
    return {"mensaje": "Ya no estás anotado"}
