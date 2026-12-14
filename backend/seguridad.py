# seguridad.py
# Funciones para manejar contraseñas y sesiones (login).
#
# - Las contraseñas NUNCA se guardan en texto plano: guardamos un "hash".
# - Cuando el usuario inicia sesion le damos un token (un texto al azar).
#   El frontend manda ese token en cada pedido en el header:
#       Authorization: Bearer <token>

import hashlib
import secrets

from fastapi import Header, HTTPException

from database import obtener_conexion


def hashear_password(password):
    """Devuelve el hash de una contraseña con el formato 'sal$hash'.

    La "sal" es un texto al azar distinto para cada usuario, asi dos
    usuarios con la misma contraseña tienen hashes distintos.
    """
    sal = secrets.token_hex(16)
    hash_calculado = hashlib.pbkdf2_hmac("sha256", password.encode(), sal.encode(), 100_000)
    return sal + "$" + hash_calculado.hex()


def verificar_password(password, password_guardado):
    """Compara la contraseña que escribio el usuario con el hash guardado en la base."""
    sal, hash_guardado = password_guardado.split("$")
    hash_calculado = hashlib.pbkdf2_hmac("sha256", password.encode(), sal.encode(), 100_000)
    return secrets.compare_digest(hash_calculado.hex(), hash_guardado)


def crear_sesion(usuario_id):
    """Genera un token nuevo, lo guarda en la tabla sesiones y lo devuelve."""
    token = secrets.token_hex(32)
    conexion = obtener_conexion()
    conexion.execute("INSERT INTO sesiones (token, usuario_id) VALUES (?, ?)", (token, usuario_id))
    conexion.commit()
    conexion.close()
    return token


def borrar_sesion(token):
    """Elimina el token de la base (cerrar sesion)."""
    conexion = obtener_conexion()
    conexion.execute("DELETE FROM sesiones WHERE token = ?", (token,))
    conexion.commit()
    conexion.close()


def obtener_usuario_actual(authorization: str = Header(default="")):
    """Dependencia de FastAPI: se usa en los endpoints que requieren estar logueado.

    Lee el header Authorization, busca el token en la tabla sesiones
    y devuelve los datos del usuario. Si no hay token o no existe,
    corta el pedido con un error 401 (no autorizado).
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Tenés que iniciar sesión")

    token = authorization.replace("Bearer ", "")

    conexion = obtener_conexion()
    fila = conexion.execute(
        """SELECT usuarios.id, usuarios.nombre, usuarios.email, usuarios.embarcacion
           FROM sesiones
           JOIN usuarios ON usuarios.id = sesiones.usuario_id
           WHERE sesiones.token = ?""",
        (token,),
    ).fetchone()
    conexion.close()

    if fila is None:
        raise HTTPException(status_code=401, detail="Sesión inválida, volvé a iniciar sesión")

    usuario = dict(fila)
    usuario["token"] = token
    return usuario
