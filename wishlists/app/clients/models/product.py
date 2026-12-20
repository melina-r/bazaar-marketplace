from dataclasses import dataclass


@dataclass(frozen=True)
class Product:
    id: str
    title: str
    unit_price: float
    image_uris: list[str]
    stock: int
    status: str
