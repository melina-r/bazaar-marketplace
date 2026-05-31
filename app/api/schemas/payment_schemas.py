from pydantic import BaseModel, Field


class CheckoutSessionRequest(BaseModel):
    orderId: str
    amount: float = Field(gt=0)
    successUrl: str
    cancelUrl: str


class CheckoutSessionResponse(BaseModel):
    paymentUrl: str
