# Dockerfile
# Arma una sola imagen con toda la app, en dos etapas:
#   1. Node compila el frontend (TypeScript -> archivos estaticos).
#   2. Python corre FastAPI, que sirve la API y tambien esos archivos.
# Node no queda en la imagen final, asi pesa menos.

# ---------- Etapa 1: compilar el frontend ----------
FROM node:22-slim AS frontend
WORKDIR /frontend
# Copiamos primero los package.json: si no cambian, Docker reusa el npm ci ya hecho
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- Etapa 2: la app ----------
FROM python:3.14-slim
WORKDIR /app

# TZ: las fechas de las travesias se comparan con la hora local
# NAVGO_DB: la base va en /datos, que es un volumen (no se pierde al recrear el contenedor)
ENV TZ=America/Argentina/Buenos_Aires \
    PYTHONUNBUFFERED=1 \
    NAVGO_DB=/datos/navgo.db

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./
COPY --from=frontend /frontend/dist ./estaticos

# Corremos con un usuario comun en vez de root
RUN useradd --create-home navgo && mkdir /datos && chown navgo /datos
USER navgo
VOLUME /datos

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
