#!/bin/bash
# =============================================================================
# start.sh — Levanta el marketplace Bazaar localmente
#
# Pre-requisitos (solo la primera vez):
#   1. Instalar gcloud CLI: https://cloud.google.com/sdk/docs/install
#   2. Autenticarse: gcloud auth login
#   3. Completar docker/.env.local (copiar desde docker/.env.local.example)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env.local"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.local.yml"

# ── Validaciones previas ──────────────────────────────────────────────────────

if [ ! -f "$ENV_FILE" ]; then
  echo ""
  echo "❌  No existe docker/.env.local."
  echo "    Copiá el template y completá los valores:"
  echo "    cp docker/.env.local.example docker/.env.local"
  echo ""
  exit 1
fi

if ! command -v gcloud &> /dev/null; then
  echo ""
  echo "❌  gcloud CLI no está instalado."
  echo "    Instalarlo desde: https://cloud.google.com/sdk/docs/install"
  echo ""
  exit 1
fi

if ! command -v docker &> /dev/null; then
  echo ""
  echo "❌  Docker no está instalado o no está corriendo."
  echo "    Instalarlo desde: https://docs.docker.com/get-docker/"
  echo ""
  exit 1
fi

# ── Leer REGISTRY_BASE del .env.local ────────────────────────────────────────

REGISTRY_BASE=$(grep "^REGISTRY_BASE=" "$ENV_FILE" | cut --delimiter='=' --fields=2)

if [ -z "$REGISTRY_BASE" ] || [ "$REGISTRY_BASE" = "REGION-docker.pkg.dev/PROJECT_ID/ARTIFACT_REPO" ]; then
  echo ""
  echo "❌  REGISTRY_BASE no está configurado en docker/.env.local."
  echo "    Completá el valor con la URL del Artifact Registry."
  echo "    Ejemplo: us-central1-docker.pkg.dev/mi-proyecto/bazaar"
  echo ""
  exit 1
fi

# Primer segmento de REGISTRY_BASE: "us-central1-docker.pkg.dev/..." → "us-central1-docker.pkg.dev"
REGISTRY_HOST=$(echo "$REGISTRY_BASE" | cut --delimiter='/' --fields=1)

# ── Autenticación con Google Artifact Registry ────────────────────────────────

echo ""
echo "→ Configurando autenticación con $REGISTRY_HOST..."
echo "  (Si te pide login, se va a abrir el browser)"
gcloud auth configure-docker "$REGISTRY_HOST" --quiet
echo "  ✓ Autenticación configurada."

# ── Bajar imágenes del registry ───────────────────────────────────────────────

echo ""
echo "→ Bajando imágenes..."
echo "  Esto puede tardar varios minutos la primera vez."
docker compose --env-file "$ENV_FILE" --file "$COMPOSE_FILE" pull
echo "  ✓ Imágenes listas."

# ── Levantar servicios ────────────────────────────────────────────────────────

echo ""
echo "→ Levantando servicios..."
docker compose --env-file "$ENV_FILE" --file "$COMPOSE_FILE" up --detach
echo ""
echo "✓ Bazaar local levantado."
echo ""
echo "  Gateway (con auth):   http://localhost:8000"
echo "  Órdenes (directo):    http://localhost:8001"
echo "  Productos (directo):  http://localhost:8002"
echo "  Carrito (directo):    http://localhost:8003"
echo "  Pagos (directo):      http://localhost:8004"
echo "  Perfiles (directo):   http://localhost:8005"
echo "  Reviews (directo):    http://localhost:8006"
echo "  Wishlists (directo):  http://localhost:8007"
echo "  Postgres:             localhost:5432  (user: is2, pass: password)"
echo "  MongoDB:              localhost:27017 (user: is2, pass: password)"
echo ""
echo "  Para ver logs en tiempo real:"
echo "    docker compose --file docker/docker-compose.local.yml logs --follow"
echo "  Para ver logs de un servicio específico:"
echo "    docker compose --file docker/docker-compose.local.yml logs --follow bazaar-orders-api"
echo ""
