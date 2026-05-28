from pydantic import BaseModel, Field


class CheckoutSessionRequest(BaseModel):
    order_id: str
    amount: int = Field(gt=0, description="Amount in cents")
    description: str
    success_url: str
    cancel_url: str


class CheckoutSessionResponse(BaseModel):
    payment_url: str
