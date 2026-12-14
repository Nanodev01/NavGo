# database.py
# Todo lo relacionado con la base de datos SQLite.
# Usamos el modulo sqlite3 que ya viene con Python (no hace falta instalar nada).

import sqlite3
from config import NOMBRE_BASE_DE_DATOS


def obtener_conexion():
    """Abre una conexion a la base de datos y la devuelve.

    row_factory = sqlite3.Row hace que cada fila se pueda leer como un
    diccionario: fila["nombre"] en vez de fila[1].
    """
    conexion = sqlite3.connect(NOMBRE_BASE_DE_DATOS)
    conexion.row_factory = sqlite3.Row
    conexion.execute("PRAGMA foreign_keys = ON")
    return conexion


def crear_tablas():
    """Crea las tablas si todavia no existen. Se llama una vez al iniciar el servidor."""
    conexion = obtener_conexion()
    cursor = conexion.cursor()

    # Usuarios registrados. embarcacion puede ser: kayak, sup o lancha
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            embarcacion TEXT NOT NULL,
            creado TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Sesiones: cuando alguien inicia sesion le damos un token
    # y lo guardamos aca para saber a que usuario pertenece.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sesiones (
            token TEXT PRIMARY KEY,
            usuario_id INTEGER NOT NULL,
            creado TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        )
    """)

    # Grupos de navegantes, por ejemplo "Amigos del rio"
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS grupos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            descripcion TEXT,
            creador_id INTEGER NOT NULL,
            creado TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (creador_id) REFERENCES usuarios(id)
        )
    """)

    # Tabla intermedia: que usuarios pertenecen a que grupo
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS grupo_miembros (
            grupo_id INTEGER NOT NULL,
            usuario_id INTEGER NOT NULL,
            PRIMARY KEY (grupo_id, usuario_id),
            FOREIGN KEY (grupo_id) REFERENCES grupos(id),
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        )
    """)

    # Eventos (travesias / juntadas) que crea un grupo
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS eventos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            grupo_id INTEGER NOT NULL,
            creador_id INTEGER NOT NULL,
            titulo TEXT NOT NULL,
            descripcion TEXT,
            fecha TEXT NOT NULL,
            punto_encuentro TEXT NOT NULL,
            embarcacion TEXT NOT NULL,
            creado TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (grupo_id) REFERENCES grupos(id),
            FOREIGN KEY (creador_id) REFERENCES usuarios(id)
        )
    """)

    # Tabla intermedia: quienes se anotaron a cada evento
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS evento_participantes (
            evento_id INTEGER NOT NULL,
            usuario_id INTEGER NOT NULL,
            PRIMARY KEY (evento_id, usuario_id),
            FOREIGN KEY (evento_id) REFERENCES eventos(id),
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        )
    """)

    conexion.commit()
    conexion.close()
