import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated

from sqlalchemy import BigInteger, Numeric, String
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, mapped_column

Str = Annotated[str, 255]
SmallStr = Annotated[str, 50]
LargeStr = Annotated[str, 1000]
Int = Annotated[int, int]
BigInt = Annotated[int, BigInteger]
Float = Annotated[float, float]


class Base(DeclarativeBase):
    type_annotation_map = {
        BigInt: BigInteger(),
        Str: String(255),
        SmallStr: String(50),
        LargeStr: String(1000),
        uuid.UUID: PGUUID(as_uuid=True),
    }


IntPK = Annotated[int, mapped_column(BigInteger(), primary_key=True)]  # noqa: E501
UuidPK = Annotated[
    uuid.UUID,
    mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
]
AutoDateTime = Annotated[datetime, mapped_column(insert_default=datetime.now)]
Money = Annotated[Decimal, mapped_column(Numeric(10, 2))]


# Note: To allow distribution of classes across multiple files and avoid circular imports due to
# relationship definitions, we use the TYPE_CHECKING constant to avoid importing classes directly
# at runtime. This is a common pattern.
# Check:
# - https://github.com/sqlalchemy/sqlalchemy/discussions/9576#discussioncomment-11867298
# - https://docs.python.org/3/library/typing.html#typing.TYPE_CHECKING
# - https://peps.python.org/pep-0484/#runtime-or-type-checking
# - https://peps.python.org/pep-0484/#forward-references

# Default SQLAlchemy type_map:
# https://docs.sqlalchemy.org/en/20/orm/declarative_tables.html#mapped-column-derives-the-datatype-and-nullability-from-the-mapped-annotation
