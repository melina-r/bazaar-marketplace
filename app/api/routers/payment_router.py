from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency

from app.services.payment_service import PaymentService

router = APIRouter(tags=["Payments"])


