from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ReviewSummarySchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    summary: str
    reviews_count: int


class ReviewSummaryResponseSchema(BaseModel):
    data: ReviewSummarySchema
