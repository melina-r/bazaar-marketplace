from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class EnvironmentConfiguration(BaseSettings):
    # ====================== ENVIRONMENT VARIABLES ====================== #

    host: str = Field(alias="HOST", default="0.0.0.0")
    port: int = Field(alias="PORT", default=8080)
    environment: str = Field(alias="ENVIRONMENT", default="development")

    log_incoming_http_requests: bool = Field(default=False, alias="LOG_INCOMING_HTTP_REQUESTS")

    products_service_url: str = Field(alias="PRODUCTS_SERVICE_URL", default="")
    products_service_timeout_seconds: float = Field(
        alias="PRODUCTS_SERVICE_TIMEOUT_SECONDS", default=30.0
    )

    # PostgreSQL configuration
    postgres_user: str = Field(alias="PG_USER", default="")
    postgres_password: str = Field(alias="PG_PASSWORD", default="")
    postgres_host: str = Field(alias="PG_HOST", default="")
    postgres_port: int = Field(alias="PG_PORT", default=5432)
    postgres_db: str = Field(alias="PG_DB", default="")
    postgres_db_test: str = Field(alias="PG_DB_TEST", default="db_test")

    # ====================== CONFIGURATION ====================== #

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        env_ignore_empty=True,
    )


environment_configuration = EnvironmentConfiguration()
