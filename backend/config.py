# config.py
# Aca juntamos todas las constantes de la app en un solo lugar,
# asi si hay que cambiar algo (una URL, un limite de viento) no hay que
# buscarlo por todo el codigo.

import os

# ---------------- Base de datos ----------------
# En Docker la variable de entorno NAVGO_DB indica otra ruta. Sin Docker se usa navgo.db
NOMBRE_BASE_DE_DATOS = os.getenv("NAVGO_DB", "navgo.db")

# Ultimos datos que respondieron las APIs externas. Va en la misma carpeta que la base.
ARCHIVO_ULTIMOS_DATOS = os.path.join(os.path.dirname(NOMBRE_BASE_DE_DATOS), "ultimos_datos.json")

# ---------------- Ubicacion ----------------
# Coordenadas del puerto de Parana, Entre Rios
LATITUD = -31.73
LONGITUD = -60.52
ZONA_HORARIA = "America/Argentina/Buenos_Aires"

# ---------------- API del clima (Open-Meteo) ----------------
# Gratis y no necesita API key. Documentacion: https://open-meteo.com/en/docs
URL_CLIMA = "https://api.open-meteo.com/v1/forecast"
HORAS_DE_PRONOSTICO = 12

# ---------------- API del rio (INA) ----------------
# Instituto Nacional del Agua - Sistema de Informacion y Alerta Hidrologico
# Documentacion: https://alerta.ina.gob.ar/pub/datos/  (sin parametros devuelve la descripcion)
URL_INA = "https://alerta.ina.gob.ar/pub/datos/datos"
ESTACION_PARANA = 29      # siteCode de la escala de Prefectura en el puerto de Parana
VARIABLE_ALTURA = 2       # varId 2 = Altura hidrometrica (metros)
VARIABLE_CAUDAL = 4       # varId 4 = Caudal (metros cubicos por segundo)

# Cuantos minutos reutilizamos la respuesta de una API
# antes de volver a pedirla (para no saturar las APIs externas).
MINUTOS_DE_CACHE = 10

# ---------------- Limites para el semaforo ----------------
# Velocidades en km/h. Son valores orientativos elegidos por nosotros,
# NO son valores oficiales de Prefectura.

# Kayak / SUP (rangos definidos por el equipo)
#   VERDE:    caudal < 16.000, altura entre 1,50 y 3,20 m, viento < 15 km/h
#   AMARILLO: caudal 16.000 a 22.000, altura 1,00-1,50 o 3,20-4,00 m, viento/rafagas 15 a 22 km/h
#   ROJO:     caudal > 22.000, altura < 1,00 o > 4,00 m, viento/rafagas > 22 km/h
KAYAK_VIENTO_PRECAUCION = 15     # viento o rafagas desde este valor -> amarillo
KAYAK_VIENTO_PELIGRO = 22        # viento o rafagas por encima de este valor -> rojo
KAYAK_CAUDAL_PRECAUCION = 16000  # m3/s, desde este valor -> amarillo
KAYAK_CAUDAL_PELIGRO = 22000     # m3/s, por encima de este valor -> rojo
KAYAK_ALTURA_IDEAL_MIN = 1.50    # metros: entre IDEAL_MIN e IDEAL_MAX -> verde
KAYAK_ALTURA_IDEAL_MAX = 3.20
KAYAK_ALTURA_MINIMA = 1.00       # metros: por debajo de MINIMA o arriba de MAXIMA -> rojo
KAYAK_ALTURA_MAXIMA = 4.00

# Lancha / motor
MOTOR_VIENTO_PRECAUCION = 25
MOTOR_VIENTO_PELIGRO = 40
MOTOR_RAFAGA_PRECAUCION = 40
MOTOR_RAFAGA_PELIGRO = 55

# Probabilidad de lluvia (%) a partir de la cual ponemos precaucion
LLUVIA_PRECAUCION = 60

# Altura del rio en el puerto de Parana (metros), usada para LANCHAS.
# Referencia aproximada: evacuacion 5.30 m (escala de Prefectura).
RIO_ALTURA_EVACUACION = 5.3
# Con el rio muy bajo aparecen bancos de arena (problema para lanchas)
RIO_ALTURA_BAJA = 1.0
