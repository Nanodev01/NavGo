# main.py
# Punto de entrada del backend. Se ejecuta con:
#     uvicorn main:app --reload
#
# Aca creamos la aplicacion FastAPI, habilitamos CORS para que el
# frontend (Vite, puerto 5173) pueda hacerle pedidos, creamos las
# tablas de la base y "enchufamos" los routers.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


@app.get("/")
def inicio():
    """Endpoint de prueba para ver que el servidor anda."""
    return {"mensaje": "NavGo API funcionando. Documentacion en /docs"}
