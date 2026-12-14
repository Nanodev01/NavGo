# schemas.py
# Modelos de Pydantic: definen que datos esperamos recibir en cada pedido.
# FastAPI los usa para validar automaticamente el JSON que manda el frontend.
# Si falta un campo o tiene un tipo incorrecto, FastAPI responde error 422 solo.

from typing import Literal

from pydantic import BaseModel, Field

# Los unicos valores validos para el tipo de embarcacion
TipoEmbarcacion = Literal["kayak", "sup", "lancha"]


class RegistroUsuario(BaseModel):
    nombre: str = Field(min_length=2, max_length=50)
    email: str = Field(min_length=5, max_length=100)
    password: str = Field(min_length=6, max_length=100)
    embarcacion: TipoEmbarcacion


class LoginUsuario(BaseModel):
    email: str
    password: str


class ActualizarEmbarcacion(BaseModel):
    embarcacion: TipoEmbarcacion


class NuevoGrupo(BaseModel):
    nombre: str = Field(min_length=3, max_length=60)
    descripcion: str = Field(default="", max_length=300)


class NuevoEvento(BaseModel):
    titulo: str = Field(min_length=3, max_length=80)
    descripcion: str = Field(default="", max_length=500)
    fecha: str  # formato "2026-12-20T08:30" (lo que manda un input datetime-local)
    punto_encuentro: str = Field(min_length=3, max_length=120)
    # Los eventos de grupo son para remo: kayak, sup o los dos
    embarcacion: Literal["kayak", "sup", "kayak y sup"]
