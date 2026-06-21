from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel


class CheckoutRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    shipping_address: str = Field(min_length=1)
    success_url: str
    cancel_url: str

    @field_validator("shipping_address")
    @classmethod
    def shipping_address_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("shipping_address cannot be blank")
        return v


class CheckoutResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    order_id: int
    payment_link: str


class RequestPaymentLinkRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    success_url: str
    cancel_url: str
