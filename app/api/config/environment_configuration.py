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

    aws_region: str = Field(alias="AWS_REGION", default="")
    aws_s3_bucket: str = Field(alias="AWS_S3_BUCKET", default="")
    aws_access_key_id: str = Field(alias="AWS_ACCESS_KEY_ID", default="")
    aws_secret_access_key: str = Field(alias="AWS_SECRET_ACCESS_KEY", default="")

    products_service_url: str = Field(alias="PRODUCTS_SERVICE_URL", default="")
    products_service_timeout_seconds: float = Field(
        alias="PRODUCTS_SERVICE_TIMEOUT_SECONDS",
        default=5.0,
    )

    cart_service_url: str = Field(alias="CART_SERVICE_URL", default="")
    cart_service_timeout_seconds: float = Field(
        alias="CART_SERVICE_TIMEOUT_SECONDS",
        default=5.0,
    )

    payments_service_url: str = Field(alias="PAYMENTS_SERVICE_URL", default="")
    payments_service_timeout_seconds: float = Field(
        alias="PAYMENTS_SERVICE_TIMEOUT_SECONDS",
        default=5.0,
    )

    profiles_service_url: str = Field(alias="PROFILES_SERVICE_URL", default="")
    profiles_service_timeout_seconds: float = Field(
        alias="PROFILES_SERVICE_TIMEOUT_SECONDS",
        default=5.0,
    )

    # ====================== CONFIGURATION ====================== #

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        env_ignore_empty=True,
    )


environment_configuration = EnvironmentConfiguration()  # type: ignore
