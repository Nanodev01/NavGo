# routers/auth.py
# Endpoints de usuarios: registro, login, logout y datos del usuario logueado.

import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from database import obtener_conexion
from schemas import ActualizarEmbarcacion, LoginUsuario, RegistroUsuario
from seguridad import (
    borrar_sesion,
    crear_sesion,
    hashear_password,
    obtener_usuario_actual,
    verificar_password,
)

router = APIRouter(prefix="/api/auth", tags=["Usuarios"])


@router.post("/registro")
def registrar(datos: RegistroUsuario):
    """Crea un usuario nuevo y ya le inicia la sesion (devuelve el token)."""
    email = datos.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="El email no es válido")

    conexion = obtener_conexion()
    try:
        cursor = conexion.execute(
            "INSERT INTO usuarios (nombre, email, password_hash, embarcacion) VALUES (?, ?, ?, ?)",
            (datos.nombre.strip(), email, hashear_password(datos.password), datos.embarcacion),
        )
        conexion.commit()
        nuevo_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        # La columna email es UNIQUE: si ya existe, sqlite lanza este error
        raise HTTPException(status_code=400, detail="Ya existe una cuenta con ese email")
    finally:
        conexion.close()

    token = crear_sesion(nuevo_id)
    return {
        "token": token,
        "usuario": {"id": nuevo_id, "nombre": datos.nombre.strip(), "email": email, "embarcacion": datos.embarcacion},
    }


@router.post("/login")
def iniciar_sesion(datos: LoginUsuario):
    """Verifica email y contraseña. Si son correctos devuelve un token nuevo."""
    conexion = obtener_conexion()
    fila = conexion.execute(
        "SELECT * FROM usuarios WHERE email = ?", (datos.email.strip().lower(),)
    ).fetchone()
    conexion.close()

    # Mismo mensaje para "no existe" y "contraseña mal": asi no damos pistas
    if fila is None or not verificar_password(datos.password, fila["password_hash"]):
        raise HTTPException(status_code=401, detail="Email o contraseña incorrectos")

    token = crear_sesion(fila["id"])
    return {
        "token": token,
        "usuario": {"id": fila["id"], "nombre": fila["nombre"], "email": fila["email"], "embarcacion": fila["embarcacion"]},
    }


@router.get("/yo")
def quien_soy(usuario=Depends(obtener_usuario_actual)):
    """Devuelve los datos del usuario logueado (sirve para saber si el token sigue valido)."""
    return {"id": usuario["id"], "nombre": usuario["nombre"], "email": usuario["email"], "embarcacion": usuario["embarcacion"]}


@router.put("/embarcacion")
def cambiar_embarcacion(datos: ActualizarEmbarcacion, usuario=Depends(obtener_usuario_actual)):
    """Permite cambiar el tipo de embarcacion del usuario."""
    conexion = obtener_conexion()
    conexion.execute("UPDATE usuarios SET embarcacion = ? WHERE id = ?", (datos.embarcacion, usuario["id"]))
    conexion.commit()
    conexion.close()
    return {"mensaje": "Embarcación actualizada", "embarcacion": datos.embarcacion}


@router.post("/logout")
def cerrar_sesion(usuario=Depends(obtener_usuario_actual)):
    """Borra el token de la base: ese token deja de funcionar."""
    borrar_sesion(usuario["token"])
    return {"mensaje": "Sesión cerrada"}
