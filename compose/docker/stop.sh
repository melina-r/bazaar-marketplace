#!/bin/bash
# =============================================================================
# stop.sh — Para el marketplace Bazaar local
#
# Uso:
#   bash docker/stop.sh               → para y elimina contenedores (datos se conservan)
#   bash docker/stop.sh --reset-data  → para + borra datos de la DB
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env.local"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.local.yml"

RESET_DATA=false
for arg in "$@"; do
  [ "$arg" = "--reset-data" ] && RESET_DATA=true
done

echo ""
echo "→ Deteniendo y eliminando contenedores..."
docker compose --env-file "$ENV_FILE" --file "$COMPOSE_FILE" down
echo "  ✓ Contenedores eliminados."

if [ "$RESET_DATA" = true ]; then
  echo ""
  echo "→ Eliminando datos de las bases de datos..."
  # postgres y mongo escriben los datos como su usuario interno (UID 999),
  # por lo que el usuario del host no tiene permisos para borrarlos directamente.
  # Se borran desde un contenedor descartable corriendo como root, que sí puede.
  # BusyBox (la imagen alpine) solo entiende las opciones cortas de rm.
  docker run \
    --rm \
    --volume "$SCRIPT_DIR/data:/data" \
    alpine \
    rm -rf /data/postgres /data/mongo
  echo "  ✓ Datos eliminados."
  echo ""
  echo "  La próxima vez que corras start.sh la DB se recreará desde cero."
else
  echo ""
  echo "  Los datos de la DB se conservaron en docker/data/postgres/."
  echo "  Para arrancar con una DB limpia la próxima vez:"
  echo "    bash docker/stop.sh --reset-data"
fi

echo ""
