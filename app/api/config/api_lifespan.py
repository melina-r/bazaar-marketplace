import asyncio
import contextlib
from collections.abc import AsyncGenerator
from datetime import datetime, timedelta

from fastapi import FastAPI
from fastapi.concurrency import asynccontextmanager
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import engine
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.products_client import ProductsClient
from app.logger.application_logger import application_logger
from app.services.order_expiry_service import OrderExpiryService
from app.services.order_service import OrderService

_id_token_provider = GoogleIdTokenProvider()
_ORDER_TTL_ADVISORY_LOCK_ID = 1_001_001


async def _purge_loop(products_client: ProductsClient) -> None:
    while True:
        try:
            await asyncio.sleep(environment_configuration.purge_interval_seconds)
            with Session(engine) as session:
                locked = session.execute(
                    text("SELECT pg_try_advisory_lock(:id)"),
                    {"id": _ORDER_TTL_ADVISORY_LOCK_ID},
                ).scalar()
                if locked:
                    try:
                        threshold = datetime.now() - timedelta(
                            seconds=environment_configuration.ttl_pending_seconds
                        )
                        count = OrderExpiryService(
                            OrderService(session), products_client
                        ).expire_pending_orders_before(threshold)
                        application_logger.emit_info(f"TTL purge: {count} orders expired")
                    finally:
                        session.execute(
                            text("SELECT pg_advisory_unlock(:id)"),
                            {"id": _ORDER_TTL_ADVISORY_LOCK_ID},
                        )
        except asyncio.CancelledError:
            break
        except Exception:
            application_logger.emit_error("TTL purge_loop iteration failed")


async def _on_startup() -> None:
    pass


async def _on_shutdown() -> None:
    engine.dispose()


@asynccontextmanager
async def api_lifespan(app: FastAPI) -> AsyncGenerator:
    ttl_task: asyncio.Task | None = None
    try:
        application_logger.emit_info(f"Starting up {app.title}...")
        await _on_startup()

        products_client = ProductsClient(
            base_url=environment_configuration.products_service_url,
            timeout_seconds=environment_configuration.products_service_timeout_seconds,
            id_token_provider=_id_token_provider,
        )
        ttl_task = asyncio.create_task(_purge_loop(products_client))

        application_logger.emit_info(f"Starting up {app.title}... [DONE]")
        application_logger.emit_info(
            f"{app.title} listening at http://localhost:{environment_configuration.port}/"
        )
        yield
    except Exception as exception:
        application_logger.emit_critical(f"Failed during startup: {str(exception)}")
        raise exception
    finally:
        if ttl_task is not None:
            ttl_task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await ttl_task
        application_logger.emit_info(f"Shutting down {app.title}...")
        await _on_shutdown()
        application_logger.emit_info(f"Shutting down {app.title}... [DONE]")
