# routers/grupos.py
# Endpoints de grupos (ej: "Amigos del rio"). Requieren sesion iniciada.

from fastapi import APIRouter, Depends, HTTPException

from database import obtener_conexion
from routers.eventos import listar_eventos
from schemas import NuevoGrupo
from seguridad import obtener_usuario_actual

router = APIRouter(prefix="/api/grupos", tags=["Grupos"])


@router.get("")
def ver_grupos(usuario=Depends(obtener_usuario_actual)):
    """Lista todos los grupos con la cantidad de miembros y si yo soy miembro."""
    conexion = obtener_conexion()
    filas = conexion.execute(
        """SELECT grupos.id, grupos.nombre, grupos.descripcion,
                  (SELECT COUNT(*) FROM grupo_miembros gm WHERE gm.grupo_id = grupos.id) AS miembros,
                  (SELECT COUNT(*) FROM grupo_miembros gm
                    WHERE gm.grupo_id = grupos.id AND gm.usuario_id = ?) AS soy_miembro
           FROM grupos
           ORDER BY grupos.nombre""",
        (usuario["id"],),
    ).fetchall()
    conexion.close()

    grupos = []
    for fila in filas:
        grupo = dict(fila)
        grupo["soy_miembro"] = grupo["soy_miembro"] > 0
        grupos.append(grupo)
    return grupos


@router.post("")
def crear_grupo(datos: NuevoGrupo, usuario=Depends(obtener_usuario_actual)):
    """Crea un grupo nuevo. El creador queda como primer miembro."""
    conexion = obtener_conexion()
    cursor = conexion.execute(
        "INSERT INTO grupos (nombre, descripcion, creador_id) VALUES (?, ?, ?)",
        (datos.nombre.strip(), datos.descripcion.strip(), usuario["id"]),
    )
    grupo_id = cursor.lastrowid
    conexion.execute("INSERT INTO grupo_miembros (grupo_id, usuario_id) VALUES (?, ?)", (grupo_id, usuario["id"]))
    conexion.commit()
    conexion.close()
    return {"mensaje": "Grupo creado", "id": grupo_id}


@router.get("/{grupo_id}")
def ver_grupo(grupo_id: int, usuario=Depends(obtener_usuario_actual)):
    """Detalle de un grupo: datos, miembros y proximos eventos."""
    conexion = obtener_conexion()
    grupo = conexion.execute(
        """SELECT grupos.*, usuarios.nombre AS creador_nombre
           FROM grupos JOIN usuarios ON usuarios.id = grupos.creador_id
           WHERE grupos.id = ?""",
        (grupo_id,),
    ).fetchone()

    if grupo is None:
        conexion.close()
        raise HTTPException(status_code=404, detail="El grupo no existe")

    miembros = conexion.execute(
        """SELECT usuarios.id, usuarios.nombre, usuarios.embarcacion
           FROM grupo_miembros JOIN usuarios ON usuarios.id = grupo_miembros.usuario_id
           WHERE grupo_miembros.grupo_id = ?
           ORDER BY usuarios.nombre""",
        (grupo_id,),
    ).fetchall()

    eventos = listar_eventos(conexion, usuario["id"], grupo_id)
    conexion.close()

    lista_miembros = [dict(m) for m in miembros]
    soy_miembro = any(m["id"] == usuario["id"] for m in lista_miembros)

    return {
        "grupo": dict(grupo),
        "miembros": lista_miembros,
        "eventos": eventos,
        "soy_miembro": soy_miembro,
    }


@router.post("/{grupo_id}/unirme")
def unirme(grupo_id: int, usuario=Depends(obtener_usuario_actual)):
    """Agrega al usuario como miembro del grupo."""
    conexion = obtener_conexion()
    existe = conexion.execute("SELECT 1 FROM grupos WHERE id = ?", (grupo_id,)).fetchone()
    if existe is None:
        conexion.close()
        raise HTTPException(status_code=404, detail="El grupo no existe")

    conexion.execute(
        "INSERT OR IGNORE INTO grupo_miembros (grupo_id, usuario_id) VALUES (?, ?)", (grupo_id, usuario["id"])
    )
    conexion.commit()
    conexion.close()
    return {"mensaje": "Te uniste al grupo"}


@router.delete("/{grupo_id}/unirme")
def salir(grupo_id: int, usuario=Depends(obtener_usuario_actual)):
    """Saca al usuario del grupo."""
    conexion = obtener_conexion()
    conexion.execute(
        "DELETE FROM grupo_miembros WHERE grupo_id = ? AND usuario_id = ?", (grupo_id, usuario["id"])
    )
    conexion.commit()
    conexion.close()
    return {"mensaje": "Saliste del grupo"}
