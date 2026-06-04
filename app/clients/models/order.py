from dataclasses import dataclass


@dataclass(frozen=True)
class Order:
    id: str
    buyer_id: str
    status: str
