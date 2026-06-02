from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class PaymentCallbackRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    event_id: str
    result: str
