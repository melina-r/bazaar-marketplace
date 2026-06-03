from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class EnvironmentConfiguration(BaseSettings):
    # ====================== ENVIRONMENT VARIABLES ====================== #

    host: str = Field(alias="HOST", default="0.0.0.0")
    port: int = Field(alias="PORT", default=8080)
    environment: str = Field(alias="ENVIRONMENT", default="development")

    log_incoming_http_requests: bool = Field(default=False, alias="LOG_INCOMING_HTTP_REQUESTS")

    pg_user: str = Field(alias="PG_USER")
    pg_password: str = Field(alias="PG_PASSWORD")
    pg_host: str = Field(alias="PG_HOST")
    pg_port: int = Field(alias="PG_PORT")
    pg_db: str = Field(alias="PG_DB")
    pg_db_test: str = Field(alias="PG_DB_TEST", default="db_test")

    stripe_secret_key: str = Field(alias="STRIPE_SECRET_KEY")
    stripe_webhook_secret: str = Field(alias="STRIPE_WEBHOOK_SECRET")

    marketplace_internal_base_url: str = Field(alias="MARKETPLACE_INTERNAL_BASE_URL")

    # ====================== CONFIGURATION ====================== #

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        env_ignore_empty=True,
    )


environment_configuration = EnvironmentConfiguration()  # type: ignore
