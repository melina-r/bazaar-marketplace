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
  rm --recursive --force "$SCRIPT_DIR/data/postgres"
  rm --recursive --force "$SCRIPT_DIR/data/mongo"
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
