#!/bin/bash
# Crea una base de datos separada para cada microservicio.
# Este script corre automáticamente cuando el contenedor de Postgres
# arranca por primera vez (antes de que existan datos en docker/data/postgres/).
# Si el directorio ya tiene datos, este script NO corre — Postgres lo skipea.
set -e

for db in orders_db products_db payments_db profiles_db reviews_db wishlists_db; do
  # Crear la DB solo si no existe (idempotente)
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -tc \
    "SELECT 1 FROM pg_database WHERE datname = '$db'" | grep -q 1 \
    || psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "CREATE DATABASE $db;"
  echo "✓ DB '$db' lista."
done
