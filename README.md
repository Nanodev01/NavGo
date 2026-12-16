# NavGo – Navegá Paraná

App web (pensada primero para celular) para la gente que sale a navegar por el río Paraná, en **Paraná, Entre Ríos**, ya sea en **kayak / SUP** o en **lancha**.

- **Sin cuenta:** ves el clima, el estado del río, un **semáforo** que te dice si conviene salir (uno para remo y otro para motor), el pronóstico de las próximas horas y consejos.
- **Con cuenta:** además entrás a la **Comunidad**: creás o te unís a **grupos** (ej: "Amigos del río") y organizás **travesías** en kayak o SUP a las que la gente se anota.

---

## Índice

1. [Cómo ejecutarlo](#1-cómo-ejecutarlo)
2. [APIs externas elegidas](#2-apis-externas-elegidas)
3. [Arquitectura general](#3-arquitectura-general)
4. [Estructura de carpetas](#4-estructura-de-carpetas)
5. [Backend archivo por archivo](#5-backend-archivo-por-archivo)
6. [Base de datos](#6-base-de-datos)
7. [Endpoints de la API](#7-endpoints-de-la-api)
8. [Frontend archivo por archivo](#8-frontend-archivo-por-archivo)
9. [Reglas del semáforo](#9-reglas-del-semáforo)
10. [Cómo viaja un pedido (ejemplo completo)](#10-cómo-viaja-un-pedido-ejemplo-completo)
11. [Cosas para mejorar](#11-cosas-para-mejorar)

---

## 1. Cómo ejecutarlo

Hay dos formas: con **Docker** (un solo comando) o **a mano**, que es más cómodo para programar porque los cambios se ven al instante.

### Con Docker

Solo necesitás Docker, no hace falta instalar Python ni Node.

```bash
docker compose up --build -d   # arma la imagen y levanta la app en http://localhost:8080
docker compose logs -f         # ver los mensajes del servidor
docker compose down            # apagarla (los datos quedan guardados)
```

- Es **un solo contenedor**: el `Dockerfile` compila el frontend con Node y después FastAPI sirve la página y la API juntas. La documentación de la API queda en http://localhost:8080/docs.
- La base SQLite se guarda en un *volumen* de Docker, así que no se pierde al apagar o actualizar. Es distinta de `backend/navgo.db`. Para borrarla: `docker compose down -v`.
- Si cambiás código, volvé a correr `docker compose up --build -d`.
- Si el puerto 8080 está ocupado, cambiá el primer número de `"8080:8000"` en `docker-compose.yml`.

### A mano

Necesitás **Python 3.10+** y **Node 20.19+** (o 22.12+ si usás la versión 22). Se usan dos terminales: una para el backend y otra para el frontend.

#### Backend (FastAPI)

```bash
cd backend
python3 -m venv venv              # crea un entorno virtual (solo la primera vez)
source venv/bin/activate          # en Windows: venv\Scripts\activate
pip install -r requirements.txt   # instala fastapi, uvicorn y requests
uvicorn main:app --reload         # levanta el servidor en http://localhost:8000
```

- `--reload` reinicia el servidor solo cada vez que guardás un archivo.
- La primera vez se crea el archivo `navgo.db` (la base SQLite) automáticamente.
- FastAPI genera documentación interactiva en **http://localhost:8000/docs**: ahí podés probar todos los endpoints sin el frontend.

#### Frontend (Vite + React + TypeScript)

```bash
cd frontend
npm install       # instala react, react-router-dom y vite (solo la primera vez)
npm run dev       # levanta la app en http://localhost:5173
npm run typecheck # revisa los tipos de TypeScript (también se hace en npm run build)
```

Abrí **http://localhost:5173** en el navegador (o con las herramientas de desarrollador en modo celular).

> El frontend le pasa los pedidos `/api/...` al backend del puerto 8000 gracias al *proxy* de `vite.config.ts`. Si el backend corre en otro puerto, cambialo ahí.

---

## 2. APIs externas elegidas

### Río: INA – Aplicación web de datos hidrológicos (RESTful API)

Del listado de recursos del INA (`docs/Recursos geográficos _ Argentina.gob.ar.html`) se evaluaron:

| Recurso | ¿Sirve? | Motivo |
|---|---|---|
| **Aplicación web de datos hidrológicos (RESTful API)** | ✅ **Elegida** | Devuelve **JSON**, es gratis, no pide token y tiene datos de la estación **Paraná** actualizados todos los días. |
| Servicio web WaterOneFlow / WaterML | ❌ | Mismos datos pero en XML (WaterML), más difícil de procesar. |
| Catálogo y visualizador | ❌ | Es una página web para personas, no una API. |
| Repositorio de archivos / WMS | ❌ | Mapas y archivos ráster, no sirven para un dato puntual. |

- URL base: `https://alerta.ina.gob.ar/pub/datos/`
- Estación: **Paraná** – `siteCode = 29` (escala de Prefectura Naval, puerto de Paraná).
- Variables usadas:
  - `varId = 2` → **Altura hidrométrica** (metros). Se publica todos los días.
  - `varId = 4` → **Caudal** (m³/s). Se publica cada algunos días.
- Ejemplo de pedido:
  `https://alerta.ina.gob.ar/pub/datos/datos&timeStart=2026-12-01&timeEnd=2026-12-15&siteCode=29&varId=2&format=json`

> ⚠ **Detalle raro de esta API:** los parámetros van después de `/datos` con **`&`** y no con `?`. Si usás `?` responde *"Argumento timeStart faltante"*. Por eso en `servicios/rio.py` la URL se arma a mano.

### Clima: Open-Meteo

- `https://api.open-meteo.com/v1/forecast` – **gratis, sin registro ni API key**.
- Trae justo lo que necesitamos: temperatura, **viento**, **ráfagas**, probabilidad de lluvia, código del cielo (para detectar tormentas), si **es de día o de noche** (`is_day`) y la hora de amanecer/atardecer.
- Se eligió por sobre OpenWeatherMap (pide API key y tiene límites) y el SMN (no tiene una API pública oficial documentada).

---

## 3. Arquitectura general

```
 ┌─────────────────────┐   fetch /api/...    ┌──────────────────────┐    HTTP     ┌────────────────┐
 │  Frontend           │ ──────────────────▶ │  Backend             │ ──────────▶ │  Open-Meteo    │
 │  React + Vite       │                     │  Python + FastAPI    │             │  (clima)       │
 │  (puerto 5173)      │ ◀────────────────── │  (puerto 8000)       │ ──────────▶ │  INA (río)     │
 └─────────────────────┘        JSON         └──────────┬───────────┘             └────────────────┘
                                                        │ sqlite3
                                                        ▼
                                                 ┌──────────────┐
                                                 │  navgo.db    │
                                                 │  (SQLite)    │
                                                 └──────────────┘
```

- El **frontend** solo muestra cosas. Nunca habla con Open-Meteo ni con el INA directamente.
- El **backend** junta los datos de las APIs externas, calcula el semáforo y maneja usuarios, grupos y eventos en la base de datos.
- ¿Por qué el backend consulta las APIs y no el frontend? Porque así la lógica del semáforo está en un solo lugar, podemos guardar las respuestas un rato (*cache*) y no dependemos de que el INA permita pedidos desde el navegador (CORS).

---

## 4. Estructura de carpetas

```
navgo/
├── README.md                  ← este archivo
├── Dockerfile                 ← receta de la imagen de Docker (frontend + backend)
├── docker-compose.yml         ← levanta el contenedor (puerto y volumen de la base)
├── .dockerignore              ← archivos que no se copian a la imagen
├── .gitignore                 ← archivos que no se suben a git (venv, node_modules, la base)
├── docs/
│   └── Recursos geográficos _ Argentina.gob.ar.html   ← listado de APIs del INA (consigna)
│
├── backend/                   ← servidor en Python
│   ├── main.py                ← punto de entrada: crea la app FastAPI
│   ├── config.py              ← constantes (URLs, coordenadas, límites del semáforo)
│   ├── database.py            ← conexión a SQLite y creación de tablas
│   ├── seguridad.py           ← contraseñas (hash) y sesiones (tokens)
│   ├── schemas.py             ← modelos Pydantic: qué datos se esperan en cada pedido
│   ├── requirements.txt       ← librerías de Python
│   ├── routers/               ← los endpoints, separados por tema
│   │   ├── condiciones.py     ← clima + río + semáforo + consejos (público)
│   │   ├── auth.py            ← registro, login, logout, perfil
│   │   ├── grupos.py          ← grupos
│   │   └── eventos.py         ← travesías / juntadas
│   └── servicios/             ← lógica que no es "endpoint"
│       ├── cache.py           ← guarda la última respuesta de cada API (memoria + JSON)
│       ├── clima.py           ← consulta Open-Meteo
│       ├── rio.py             ← consulta al INA
│       ├── semaforo.py        ← decide verde / amarillo / rojo
│       └── consejos.py        ← lista de consejos
│
└── frontend/                  ← aplicación React
    ├── index.html             ← HTML base donde se monta React
    ├── package.json           ← dependencias y scripts de npm
    ├── tsconfig.json          ← configuración de TypeScript
    ├── vite.config.ts         ← configuración de Vite (proxy al backend)
    ├── public/
    │   └── icono.svg          ← logo / favicon
    └── src/
        ├── main.tsx           ← arranca React
        ├── App.tsx            ← rutas + usuario logueado
        ├── api.ts             ← todas las llamadas al backend
        ├── tipos.ts           ← tipos de TypeScript (datos del backend)
        ├── utilidades.ts      ← funciones chicas (fechas, textos)
        ├── vite-env.d.ts      ← tipos que agrega Vite
        ├── index.css          ← todos los estilos (mobile first)
        ├── components/        ← piezas reutilizables de la interfaz
        │   ├── Navbar.tsx
        │   ├── Semaforo.tsx
        │   ├── Pronostico.tsx
        │   ├── EstadoRio.tsx
        │   ├── Consejos.tsx
        │   ├── TarjetaEvento.tsx
        │   └── SelectorEmbarcacion.tsx
        └── pages/             ← una pantalla por archivo
            ├── Inicio.tsx
            ├── Login.tsx
            ├── Registro.tsx
            ├── Comunidad.tsx
            ├── Grupo.tsx
            └── Perfil.tsx
```

**¿Por qué `routers/` y `servicios/` separados?**
Los *routers* solo reciben el pedido HTTP y devuelven la respuesta. Los *servicios* hacen el trabajo "de verdad" (consultar APIs, calcular). Así, si mañana queremos mostrar el semáforo en otro endpoint, reusamos `servicios/semaforo.py` sin copiar código.

---

## 5. Backend archivo por archivo

### `main.py`
Punto de entrada. Se ejecuta con `uvicorn main:app`.
- Crea `app = FastAPI(...)`.
- Agrega el middleware **CORS** para permitir pedidos desde `localhost:5173`.
- Llama a `crear_tablas()` para que la base exista.
- Registra los routers con `app.include_router(...)`.

| Función | Qué hace |
|---|---|
| `inicio()` | `GET /` – mensaje de prueba para ver que el servidor anda (solo sin Docker). |
| `servir_frontend(ruta)` | Solo en Docker: devuelve los archivos del frontend ya compilado. Para rutas como `/comunidad` devuelve `index.html`, porque esas páginas las resuelve React. |

### `config.py`
Solo constantes, para no tener "números mágicos" desparramados:
- `NOMBRE_BASE_DE_DATOS` – archivo SQLite (en Docker se cambia con la variable de entorno `NAVGO_DB`).
- `LATITUD`, `LONGITUD`, `ZONA_HORARIA` – ubicación de Paraná.
- `URL_CLIMA`, `HORAS_DE_PRONOSTICO` – Open-Meteo.
- `URL_INA`, `ESTACION_PARANA`, `VARIABLE_ALTURA`, `VARIABLE_CAUDAL` – INA.
- `MINUTOS_DE_CACHE` – cuánto tiempo se reutiliza una respuesta.
- `KAYAK_*`, `MOTOR_*`, `LLUVIA_PRECAUCION`, `RIO_ALTURA_*` – límites del semáforo (ver sección 9).

### `database.py`
Usa el módulo `sqlite3`, que viene con Python.

| Función | Qué hace |
|---|---|
| `obtener_conexion()` | Abre una conexión a `navgo.db`. Configura `row_factory = sqlite3.Row` para leer columnas por nombre (`fila["email"]`) y activa las *foreign keys*. |
| `crear_tablas()` | Ejecuta los `CREATE TABLE IF NOT EXISTS` de las 6 tablas. Se llama una vez al arrancar. |

### `seguridad.py`
Contraseñas y sesiones.

| Función | Qué hace |
|---|---|
| `hashear_password(password)` | Genera una *sal* aleatoria y calcula el hash con **PBKDF2-SHA256** (100.000 iteraciones). Devuelve `"sal$hash"`. La contraseña nunca se guarda en texto plano. |
| `verificar_password(password, password_guardado)` | Separa sal y hash, recalcula con la contraseña ingresada y compara con `secrets.compare_digest` (comparación segura). |
| `crear_sesion(usuario_id)` | Crea un **token** aleatorio de 64 caracteres, lo guarda en la tabla `sesiones` y lo devuelve. |
| `borrar_sesion(token)` | Borra el token (logout). |
| `obtener_usuario_actual(authorization)` | **Dependencia de FastAPI.** Lee el header `Authorization: Bearer <token>`, busca el usuario dueño del token y lo devuelve. Si no hay token o es inválido, corta con error **401**. Los endpoints privados la usan con `usuario=Depends(obtener_usuario_actual)`. |

> Elegimos tokens guardados en la base (en vez de JWT) porque es más fácil de entender: un token es válido si está en la tabla, y cerrar sesión es simplemente borrarlo.

### `schemas.py`
Modelos de **Pydantic**. FastAPI los usa para validar el JSON que llega; si algo está mal responde **422** automáticamente.

| Clase | Campos |
|---|---|
| `RegistroUsuario` | `nombre`, `email`, `password` (mín. 6), `embarcacion` (`kayak` / `sup` / `lancha`) |
| `LoginUsuario` | `email`, `password` |
| `ActualizarEmbarcacion` | `embarcacion` |
| `NuevoGrupo` | `nombre`, `descripcion` |
| `NuevoEvento` | `titulo`, `descripcion`, `fecha` (`"2026-12-20T08:30"`), `punto_encuentro`, `embarcacion` (`kayak` / `sup` / `kayak y sup`) |

`TipoEmbarcacion = Literal["kayak", "sup", "lancha"]` hace que cualquier otro valor sea rechazado.

### `servicios/cache.py`
Guarda la última respuesta de cada API con su hora, en memoria y en el archivo **`ultimos_datos.json`** (al lado de la base; en Docker, dentro del volumen). Al iniciar el servidor se lee ese archivo, así los datos no se pierden al reiniciar.

| Función | Qué hace |
|---|---|
| `leer_cache(clave)` | Devuelve los datos si se guardaron hace menos de `MINUTOS_DE_CACHE`; si no, `None`. |
| `leer_ultimo(clave)` | Devuelve los últimos datos aunque estén vencidos (o `None` si nunca se guardó nada). |
| `hora_guardado(clave)` | Cuándo se guardó el dato, ej: `"2026-12-16T20:05"`. |
| `guardar_cache(clave, datos)` | Guarda los datos con la hora actual, en memoria y en el JSON. |

Sirve para no llamar a Open-Meteo y al INA cada vez que alguien abre la app (el INA tarda varios segundos en responder).

### `servicios/clima.py`

| Función | Qué hace |
|---|---|
| `describir_codigo(codigo)` | Traduce el código WMO de Open-Meteo a texto ("Despejado", "Tormenta", etc.) usando el diccionario `DESCRIPCION_CODIGOS`. |
| `obtener_clima()` | Pide a Open-Meteo el clima actual + pronóstico horario + amanecer/atardecer. Open-Meteo devuelve listas separadas (`time[]`, `temperature_2m[]`, ...), así que las recorre con un `for` y arma **una lista de diccionarios, uno por hora**. Devuelve `{actual, horas, amanecer, atardecer}`. Usa el cache. |

### `servicios/rio.py`

| Función | Qué hace |
|---|---|
| `pedir_serie_ina(variable, dias_atras)` | Pide al INA las mediciones de una variable (altura o caudal) entre `hoy - dias_atras` y mañana. Arma la URL a mano (por el tema del `&`). Devuelve una lista `[{fecha, valor}]` ordenada por fecha. |
| `calcular_tendencia(mediciones)` | Compara las dos últimas alturas: si subió más de 2 cm → `"subiendo"`, si bajó → `"bajando"`, si no → `"estable"`. |
| `obtener_rio()` | Junta altura actual, tendencia, últimas 7 alturas (para el gráfico) y último caudal. **Si el INA falla no rompe la app:** usa los últimos datos guardados y lo avisa en `aviso`. Si no hay guardados, devuelve los valores en `None` con un mensaje en `error`. |
| `rio_vacio()` | Los datos del río cuando todavía no se sabe nada. |

### `servicios/semaforo.py`
La lógica principal. Los colores tienen una "gravedad" (`verde=0`, `amarillo=1`, `rojo=2`) y el resultado final es **el peor** de todas las reglas que se cumplen.

| Función | Qué hace |
|---|---|
| `peor_color(a, b)` | Devuelve el color más grave de los dos. |
| `evaluar_remo(clima, rio)` | Semáforo para **kayak/SUP**. Revisa noche, tormenta, viento, ráfagas, lluvia, **caudal** y **altura** del río con los rangos del equipo. Devuelve `{color, motivos[]}`. |
| `evaluar_motor(clima, rio)` | Lo mismo para **lancha**, con límites de viento más altos, la noche como precaución (no prohibición) y el río bajo como peligro de bancos. |
| `armar_semaforos(clima, rio)` | Calcula los dos semáforos de **ahora** y, para **cada hora del pronóstico**, el color de remo y de motor. |

### `servicios/consejos.py`

| Función | Qué hace |
|---|---|
| `obtener_consejos(tipo)` | Devuelve la lista fija de consejos de `"remo"` o `"motor"` del diccionario `CONSEJOS`. |

### `routers/condiciones.py` (público)

| Función | Endpoint | Qué hace |
|---|---|---|
| `ver_condiciones()` | `GET /api/condiciones` | Llama a `obtener_clima()`, `obtener_rio()` y `armar_semaforos()` y devuelve todo junto para la pantalla de inicio. Si falla el clima → error 503. |
| `ver_ultimas_condiciones()` | `GET /api/condiciones/ultimas` | Lo mismo, pero con los últimos datos guardados y sin llamar a las APIs, por eso responde al instante. Saca las horas del pronóstico que ya pasaron. Devuelve `null` si no hay nada guardado. |
| `armar_respuesta(clima, rio)` | – | Arma el JSON que usan los dos endpoints de arriba, con la hora de los datos en `actualizado`. |
| `ver_consejos()` | `GET /api/consejos` | Devuelve los consejos de remo y motor. |

### `routers/auth.py`

| Función | Endpoint | Qué hace |
|---|---|---|
| `registrar(datos)` | `POST /api/auth/registro` | Valida, hashea la contraseña, inserta el usuario y devuelve un token (queda logueado). Si el email ya existe, la restricción `UNIQUE` lanza `IntegrityError` → error 400. |
| `iniciar_sesion(datos)` | `POST /api/auth/login` | Busca el usuario por email, verifica la contraseña y devuelve un token nuevo. Mismo mensaje de error si no existe el email o la contraseña está mal (para no dar pistas). |
| `quien_soy(usuario)` | `GET /api/auth/yo` | Devuelve el usuario dueño del token. El frontend lo usa al abrir la app para saber si la sesión guardada sigue siendo válida. |
| `cambiar_embarcacion(datos, usuario)` | `PUT /api/auth/embarcacion` | Cambia la embarcación del usuario. |
| `cerrar_sesion(usuario)` | `POST /api/auth/logout` | Borra el token. |

### `routers/grupos.py`

| Función | Endpoint | Qué hace |
|---|---|---|
| `ver_grupos(usuario)` | `GET /api/grupos` | Lista todos los grupos con cantidad de miembros y `soy_miembro` (usa subconsultas `COUNT(*)`). |
| `crear_grupo(datos, usuario)` | `POST /api/grupos` | Crea el grupo y agrega al creador como miembro. |
| `ver_grupo(grupo_id, usuario)` | `GET /api/grupos/{id}` | Datos del grupo + miembros + próximos eventos. 404 si no existe. |
| `unirme(grupo_id, usuario)` | `POST /api/grupos/{id}/unirme` | Agrega al usuario. `INSERT OR IGNORE` evita duplicados. |
| `salir(grupo_id, usuario)` | `DELETE /api/grupos/{id}/unirme` | Saca al usuario del grupo. |

### `routers/eventos.py`

| Función | Endpoint | Qué hace |
|---|---|---|
| `listar_eventos(conexion, usuario_id, grupo_id=None)` | — (función auxiliar) | Consulta los eventos **futuros** ordenados por fecha, con nombre del grupo, creador, cantidad de anotados y `me_anote`. Si recibe `grupo_id` filtra por ese grupo. La usan este router y `grupos.py`. |
| `ver_proximos_eventos(usuario)` | `GET /api/eventos` | El "muro" de la comunidad: próximos eventos de todos los grupos. |
| `crear_evento(grupo_id, datos, usuario)` | `POST /api/grupos/{id}/eventos` | Crea una travesía. **Solo miembros del grupo** (si no → 403). El creador queda anotado. |
| `anotarme(evento_id, usuario)` | `POST /api/eventos/{id}/anotarme` | Anota al usuario. |
| `desanotarme(evento_id, usuario)` | `DELETE /api/eventos/{id}/anotarme` | Lo desanota. |

---

## 6. Base de datos

SQLite, archivo `backend/navgo.db` (se crea solo). Para verla podés usar *DB Browser for SQLite* o `sqlite3 navgo.db`.

```
usuarios                    sesiones
─────────                   ─────────
id (PK)          ◀───────── usuario_id
nombre                      token (PK)
email (UNIQUE)              creado
password_hash
embarcacion  (kayak | sup | lancha)
creado
   ▲  ▲  ▲
   │  │  └──────────────────────────────┐
   │  │                                 │
grupos                    grupo_miembros (tabla intermedia N a N)
──────                    ──────────────
id (PK)        ◀───────── grupo_id  (PK compuesta)
nombre                    usuario_id
descripcion
creador_id
creado
   ▲
   │
eventos                   evento_participantes (tabla intermedia N a N)
───────                   ────────────────────
id (PK)        ◀───────── evento_id (PK compuesta)
grupo_id                  usuario_id
creador_id
titulo, descripcion
fecha  ("2026-12-20T08:30")
punto_encuentro
embarcacion (kayak | sup | kayak y sup)
creado
```

- **Usuario ↔ Grupo** es una relación **muchos a muchos** (un usuario está en varios grupos y un grupo tiene varios usuarios) → por eso existe `grupo_miembros`.
- Lo mismo **Usuario ↔ Evento** → `evento_participantes`.
- Las claves primarias compuestas `(grupo_id, usuario_id)` impiden que alguien esté dos veces en el mismo grupo.
- Todas las consultas usan `?` como parámetro (nunca se concatena texto del usuario en el SQL) para evitar **inyección SQL**.

---

## 7. Endpoints de la API

| Método | Ruta | ¿Login? | Descripción |
|---|---|---|---|
| GET | `/api/condiciones` | No | Clima, río, semáforos y pronóstico |
| GET | `/api/condiciones/ultimas` | No | Lo mismo con los últimos datos guardados (o `null`) |
| GET | `/api/consejos` | No | Consejos de remo y motor |
| POST | `/api/auth/registro` | No | Crear cuenta |
| POST | `/api/auth/login` | No | Iniciar sesión |
| GET | `/api/auth/yo` | Sí | Usuario actual |
| PUT | `/api/auth/embarcacion` | Sí | Cambiar embarcación |
| POST | `/api/auth/logout` | Sí | Cerrar sesión |
| GET | `/api/grupos` | Sí | Listar grupos |
| POST | `/api/grupos` | Sí | Crear grupo |
| GET | `/api/grupos/{id}` | Sí | Detalle de grupo |
| POST | `/api/grupos/{id}/unirme` | Sí | Unirse |
| DELETE | `/api/grupos/{id}/unirme` | Sí | Salir |
| POST | `/api/grupos/{id}/eventos` | Sí (miembro) | Crear travesía |
| GET | `/api/eventos` | Sí | Próximas travesías |
| POST | `/api/eventos/{id}/anotarme` | Sí | Anotarse |
| DELETE | `/api/eventos/{id}/anotarme` | Sí | Desanotarse |

Los endpoints con login necesitan el header `Authorization: Bearer <token>`.

---

## 8. Frontend archivo por archivo

Hecho con **React** y **TypeScript** (componentes de función + hooks `useState` / `useEffect`), **react-router-dom** para las páginas y **CSS común** en un solo archivo. No usa librerías de componentes ni de estado global.

### `index.html`
HTML base con el `<div id="root">` donde React dibuja todo y la etiqueta `viewport` para que se vea bien en el celular.

### `vite.config.ts`
Activa el plugin de React y el **proxy**: todo pedido a `/api` se reenvía a `http://localhost:8000`.

### `tsconfig.json`
Configuración de TypeScript, en modo estricto (`strict`). TypeScript solo **revisa** los tipos; el JavaScript final lo genera Vite. Ojo: `npm run dev` no avisa de errores de tipos, para eso está `npm run typecheck` (o el editor).

### `src/main.tsx`
Monta `<App />` dentro de `#root`, envuelto en `<BrowserRouter>` (necesario para las rutas) e importa `index.css`.

### `src/App.tsx`
Componente principal.
- Estado `usuario` (`null` = nadie logueado) y `revisandoSesion`.
- `useEffect` inicial: si hay un token guardado, llama a `obtenerUsuarioActual()`; si el token ya no sirve, lo borra.
- `salir()`: llama al logout, borra el token y pone `usuario` en `null`.
- `soloLogueado(armarPagina)`: si no hay usuario redirige a `/login` (protege las páginas privadas). Si hay, llama a `armarPagina(usuario)`, así la página siempre recibe un usuario que existe.
- Define las rutas:

| Ruta | Página | Pública |
|---|---|---|
| `/` | `Inicio` | Sí |
| `/login` | `Login` | Sí |
| `/registro` | `Registro` | Sí |
| `/comunidad` | `Comunidad` | No |
| `/grupos/:id` | `Grupo` | No |
| `/perfil` | `Perfil` | No |

### `src/api.ts`
Todas las llamadas al backend en un solo lugar.

| Función | Qué hace |
|---|---|
| `guardarToken`, `leerToken`, `borrarToken` | Manejan el token en `localStorage` (queda guardado aunque cierres el navegador). |
| `pedirApi<T>(url, metodo, cuerpo)` | Función base: agrega el header `Authorization` si hay token, manda el JSON, y si la respuesta es un error lanza un `Error` con el mensaje de FastAPI (`detail`). |
| `obtenerCondiciones`, `obtenerUltimasCondiciones`, `obtenerConsejos` | Datos públicos del inicio. |
| `registrarUsuario`, `iniciarSesion`, `obtenerUsuarioActual`, `cambiarEmbarcacion`, `cerrarSesion` | Usuarios. |
| `obtenerGrupos`, `crearGrupo`, `obtenerGrupo`, `unirseAGrupo`, `salirDeGrupo` | Grupos. |
| `obtenerEventos`, `crearEvento`, `anotarseAEvento`, `desanotarseDeEvento` | Eventos. |

### `src/tipos.ts`
Los tipos de los datos que van y vienen del backend (`Usuario`, `Condiciones`, `Evento`, `DetalleGrupo`, ...). Son el equivalente en el frontend de `schemas.py`: si cambia lo que manda o recibe un endpoint, hay que actualizarlos a mano.

### `src/utilidades.ts`

| Nombre | Qué hace |
|---|---|
| `TEXTO_SEMAFORO` | `verde → "Se puede salir"`, `amarillo → "Precaución"`, `rojo → "No salir"`. |
| `NOMBRE_EMBARCACION` | Nombre para mostrar de cada embarcación. |
| `semaforoDeEmbarcacion(emb)` | `lancha → "motor"`, `kayak`/`sup → "remo"`. |
| `soloHora(fechaIso)` | `"2026-12-14T17:00"` → `"17:00"`. |
| `fechaLinda(fechaIso)` | Fecha legible en castellano: `"sáb 20/12, 08:30"`. |
| `horaOFecha(fechaIso)` | Si es de hoy, solo la hora; si no, también el día. |
| `direccionViento(grados)` | Convierte grados en punto cardinal (`N`, `SO`, ...). |
| `mensajeDeError(error)` | Saca el texto de un error atrapado con `catch`. |

### `src/index.css`
Todos los estilos. **Mobile first**: los estilos base son para celular y el `@media (min-width: 700px)` del final adapta a pantallas grandes (por ejemplo, pone los dos semáforos uno al lado del otro). Los colores están en variables CSS (`--azul`, `--verde`, ...) en `:root`.

### Componentes (`src/components/`)

| Componente | Props | Qué muestra |
|---|---|---|
| `Navbar` | `usuario`, `onSalir` | Barra superior. Sin sesión: Ingresar / Registrarme. Con sesión: Comunidad, nombre (perfil) y Salir. |
| `Semaforo` | `titulo`, `datos`, `destacado` | Las tres luces con el color encendido, el texto ("No salir") y la lista de motivos. Si `destacado`, se resalta como "Tu embarcación". |
| `Pronostico` | `horas` | Tira horizontal deslizable con cada hora: temperatura, viento/ráfagas, lluvia y un punto de color para remo y para motor. Las horas de noche se ven oscuras. |
| `EstadoRio` | `rio` | Altura (con flecha de tendencia), caudal y un mini gráfico de barras hecho con `div`s, sin librerías. Muestra el error si el INA no respondió. |
| `Consejos` | `inicial` | Pide los consejos al backend y los muestra con dos pestañas (Kayak/SUP y Lancha). |
| `TarjetaEvento` | `evento`, `onActualizar`, `mostrarGrupo` | Una travesía: tipo, fecha, título, grupo, descripción, punto de encuentro, anotados y botón "Me anoto" / "Ya no voy". |
| `SelectorEmbarcacion` | `valor`, `onCambio` | Tres botones grandes (🛶 Kayak, 🏄 SUP, 🚤 Lancha). Se usa en Registro y Perfil. |

### Páginas (`src/pages/`)

| Página | Qué hace |
|---|---|
| `Inicio` | Al abrirse pide a la vez los **últimos datos guardados** (`obtenerUltimasCondiciones()`, llegan al instante) y los **nuevos** (`obtenerCondiciones()`, que los reemplazan). Arriba siempre dice la hora de los datos. Mientras son guardados, el semáforo se ve apagado y con el título "Así estaba"; si no se pudo actualizar, avisa y ofrece reintentar. Muestra clima actual, los dos semáforos (si hay usuario, **el de su embarcación va primero y resaltado**), el aviso de Prefectura, el pronóstico, el río, los consejos y, si no hay sesión, una invitación a registrarse. |
| `Login` | Formulario email + contraseña. Si sale bien guarda el token, avisa a `App` con `onLogin` y navega a `/comunidad`. |
| `Registro` | Formulario con nombre, email, contraseña y **tipo de embarcación** (obligatorio). Valida en el navegador y después el backend vuelve a validar. |
| `Comunidad` | Panel social: saludo, **próximas travesías** de todos los grupos, **mis grupos**, **otros grupos** y formulario para **crear un grupo**. Tiene un subcomponente `ListaGrupos` en el mismo archivo. |
| `Grupo` | Lee el `id` de la URL con `useParams()`. Muestra el grupo, botón Unirme / Salir, travesías, miembros, y (si sos miembro) el formulario para **crear una travesía** (título, fecha y hora, punto de encuentro, kayak/SUP, descripción). La fecha no puede ser anterior a ahora. |
| `Perfil` | Nombre, email y selector para cambiar la embarcación. |

---

## 9. Reglas del semáforo

Todos los valores están en `config.py`. Viento y ráfagas en km/h, caudal en m³/s, altura en metros (escala del puerto de Paraná).

### Kayak / SUP (`evaluar_remo`)

Rangos definidos por el equipo:

| Variable | 🟢 Verde | 🟡 Amarillo | 🔴 Rojo (mucho esfuerzo / riesgo) |
|---|---|---|---|
| **Caudal** | menos de 16.000 | 16.000 a 22.000 | más de 22.000 |
| **Altura** | 1,50 a 3,20 m | 1,00 a 1,50 m o 3,20 a 4,00 m | menos de 1,00 m o más de 4,00 m |
| **Viento** | menos de 15 | 15 a 22 | más de 22 |
| **Ráfagas** | menos de 15 | 15 a 22 | más de 22 |

Reglas que se mantienen además de la tabla:

| Condición | Resultado |
|---|---|
| **Es de noche** | 🔴 No salir (kayak y SUP no pueden circular de noche) |
| Tormenta (códigos 95, 96, 99) | 🔴 |
| Probabilidad de lluvia ≥ 60 % | 🟡 |

Cada variable da su propio color y **el semáforo muestra el peor**. Ejemplo: viento 10 km/h (verde) pero caudal 20.000 (amarillo) → 🟡.
Si el INA no responde, se usan el caudal y la altura guardados la última vez. Si no hay, se evalúa solo el clima.

Además siempre se muestra el aviso: **circular solo por el canal designado por Prefectura**.

### Lancha (`evaluar_motor`)

| Condición | Resultado |
|---|---|
| Es de noche | 🟡 (con luces reglamentarias) |
| Tormenta | 🔴 |
| Viento ≥ 40 | 🔴 |
| Viento ≥ 25 | 🟡 |
| Ráfagas ≥ 55 | 🔴 |
| Ráfagas ≥ 40 | 🟡 |
| Probabilidad de lluvia ≥ 60 % | 🟡 |
| Río ≥ 5,30 m | 🟡 (troncos y camalotes) |
| Río ≤ 1,00 m | 🟡 (bancos de arena) |

Los valores de lancha son orientativos (la referencia de evacuación 5,30 m en el puerto de Paraná es aproximada); conviene confirmarlos con Prefectura o el INA antes de presentar el trabajo.

---

## 10. Cómo viaja un pedido (ejemplo completo)

**El usuario abre la app sin estar logueado:**

1. `main.tsx` monta `App`. `App` ve que no hay token → `usuario = null`.
2. La ruta `/` muestra `Inicio`. Su `useEffect` llama a `obtenerUltimasCondiciones()` (muestra enseguida lo guardado) y a `obtenerCondiciones()` de `api.ts`. Lo que sigue es el camino de la segunda.
3. `pedirApi` hace `fetch('/api/condiciones')`. Vite (proxy) lo manda a `localhost:8000`.
4. FastAPI recibe el pedido y ejecuta `ver_condiciones()` en `routers/condiciones.py`.
5. `obtener_clima()` revisa el cache; si venció, consulta Open-Meteo.
6. `obtener_rio()` revisa el cache; si venció, consulta al INA (altura y caudal).
7. `armar_semaforos()` aplica las reglas a la hora actual y a cada hora del pronóstico.
8. FastAPI convierte el diccionario a JSON y lo devuelve.
9. `Inicio` guarda la respuesta con `setCondiciones(...)`, React vuelve a dibujar y aparecen los semáforos.

**El usuario crea una travesía:**

1. En `Grupo.tsx` completa el formulario → `enviarEvento()` → `crearEvento(id, datos)`.
2. `pedirApi` manda `POST /api/grupos/1/eventos` con el header `Authorization: Bearer <token>`.
3. FastAPI valida el cuerpo con `NuevoEvento` (Pydantic) y ejecuta la dependencia `obtener_usuario_actual` para saber quién es.
4. `crear_evento()` verifica que sea miembro, inserta el evento y anota al creador.
5. El frontend recarga el grupo con `cargar()` y aparece la travesía nueva.

---

## 11. Cosas para mejorar

Ideas que quedaron afuera para mantenerlo simple:
- Que las sesiones venzan después de X días.
- Editar y borrar grupos/eventos (hoy solo se crean).
- Mostrar en cada travesía el semáforo pronosticado para ese día.
- Agregar otras estaciones del INA (Santa Fe, Diamante) con un selector.
- Usar el **pronóstico de altura** del INA (`seriesProno`) además de las mediciones.
- Tests automáticos con `pytest` para las reglas del semáforo.
