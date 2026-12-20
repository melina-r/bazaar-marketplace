from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class StockLockItemRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    product_id: int = Field(..., ge=1)
    quantity: int = Field(..., ge=1)


class StockLockRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    order_id: int = Field(..., ge=1)
    items: list[StockLockItemRequestSchema] = Field(..., min_length=1)
