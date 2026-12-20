from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class EnvironmentConfiguration(BaseSettings):
    # ====================== ENVIRONMENT VARIABLES ====================== #

    host: str = Field(alias="HOST", default="0.0.0.0")
    port: int = Field(alias="PORT", default=8080)
    environment: str = Field(alias="ENVIRONMENT", default="development")

    log_incoming_http_requests: bool = Field(default=False, alias="LOG_INCOMING_HTTP_REQUESTS")

    # En Cloud Run estas variables suelen venir como env vars del servicio.
    # Las hacemos opcionales para no impedir el arranque del contenedor
    # si todavía no fueron configuradas.
    pg_user: str = Field(alias="PG_USER", default="")
    pg_password: str = Field(alias="PG_PASSWORD", default="")
    pg_host: str = Field(alias="PG_HOST", default="")
    pg_port: int = Field(alias="PG_PORT", default=5432)
    pg_db: str = Field(alias="PG_DB", default="")
    pg_db_test: str = Field(alias="PG_DB_TEST", default="db_test")

    aws_region: str = Field(alias="AWS_REGION", default="")
    aws_s3_bucket: str = Field(alias="AWS_S3_BUCKET", default="")
    aws_access_key_id: str = Field(alias="AWS_ACCESS_KEY_ID", default="")
    aws_secret_access_key: str = Field(alias="AWS_SECRET_ACCESS_KEY", default="")

    # ====================== CONFIGURATION ====================== #

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        env_ignore_empty=True,
    )


environment_configuration = EnvironmentConfiguration()
