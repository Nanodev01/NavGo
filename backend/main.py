# main.py
# Punto de entrada del backend. Se ejecuta con:
#     uvicorn main:app --reload
#
# Aca creamos la aplicacion FastAPI, habilitamos CORS para que el
# frontend (Vite, puerto 5173) pueda hacerle pedidos, creamos las
# tablas de la base y "enchufamos" los routers.

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from database import crear_tablas
from routers import auth, condiciones, eventos, grupos

app = FastAPI(title="NavGo API", description="API para navegantes de Parana, Entre Rios")

# CORS: el navegador bloquea pedidos entre puertos distintos si no lo habilitamos
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Creamos las tablas (si ya existen no pasa nada)
crear_tablas()

# Registramos todos los endpoints
app.include_router(condiciones.router)
app.include_router(auth.router)
app.include_router(grupos.router)
app.include_router(eventos.router)


# Frontend ya compilado. Esta carpeta solo existe dentro de Docker (ver Dockerfile).
CARPETA_FRONTEND = Path(__file__).resolve().parent / "estaticos"

if CARPETA_FRONTEND.is_dir():

    # Va al final: solo recibe lo que no coincidio con ningun endpoint de arriba
    @app.get("/{ruta:path}", include_in_schema=False)
    def servir_frontend(ruta: str):
        """Devuelve los archivos del frontend (solo en Docker).

        Si la ruta no es un archivo (ej: /comunidad) devuelve index.html,
        porque esas paginas las resuelve React en el navegador.
        """
        if ruta == "api" or ruta.startswith("api/"):
            raise HTTPException(status_code=404, detail="Ese endpoint no existe")

        archivo = (CARPETA_FRONTEND / ruta).resolve()
        # is_relative_to evita que con "../" se pidan archivos de afuera de la carpeta
        if archivo.is_relative_to(CARPETA_FRONTEND) and archivo.is_file():
            return FileResponse(archivo)
        return FileResponse(CARPETA_FRONTEND / "index.html")

else:

    @app.get("/")
    def inicio():
        """Endpoint de prueba para ver que el servidor anda."""
        return {"mensaje": "NavGo API funcionando. Documentacion en /docs"}
