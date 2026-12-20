FROM python:3.13-slim

ENV HOME=/opt/university
ENV APP_UID=1001
ENV APP_GID=100
ENV PYTHONPATH=$HOME/app
ENV PORT=8080

# Prevent Python from writing .pyc files and buffering stdout/stderr
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1 

WORKDIR $HOME/app/

RUN set -eux; \
    apt-get update && \
    apt-get install -y --no-install-recommends make curl && \
    rm -rf /var/lib/apt/lists/*; \
    true

RUN set -eux; \
    useradd --uid $APP_UID --gid $APP_GID --home-dir $HOME --no-create-home --no-user-group app && \
    mkdir -p $HOME/app/logs && \
    chown -R app:users $HOME; \
    true

COPY ./Makefile .
COPY ./requirements.txt .

RUN set -eux; \
    make install-requirements; \
    true

COPY ./app ./app
COPY ./log_config.yml .
COPY ./alembic.ini ./alembic.ini
COPY ./alembic ./alembic

USER app

EXPOSE $PORT

CMD ["sh", "-c", "make db-upgrade && exec make run"]

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=1 \
    CMD curl -s --fail http://localhost:${PORT}/livez | grep '"status":"alive"' > /dev/null || exit 1