from enum import StrEnum


class OrderActorType(StrEnum):
    PAYMENT_SERVICE = "payment_service"
    PRODUCTS_SERVICE = "products_service"
    SYSTEM_TTL_JOB = "system_ttl_job"
    BUYER = "buyer"
    ADMIN = "admin"
    ORDER_SERVICE = "order_service"
