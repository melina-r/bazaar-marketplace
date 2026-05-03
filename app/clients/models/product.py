from dataclasses import dataclass


@dataclass(frozen=True)
class Product:
    id: str
    title: str
    image_uris: list[str]
    stock: int
    status: str
