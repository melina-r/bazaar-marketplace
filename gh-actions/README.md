# Bazaar GitHub Actions

Este repositorio agrupa **GitHub Actions reutilizables** para automatizar tareas comunes de CI/CD.

Hoy incluye una Action principal orientada a despliegues en Google Cloud:

- **`deploy-cloud-run`**: construye una imagen Docker (forzando `linux/amd64`), la publica en **Artifact Registry** y actualiza un servicio de **Cloud Run** usando esa imagen (etiquetada con el `GITHUB_SHA` del commit).

La idea es que puedas **consumir estas Actions desde otros repos** sin copiar scripts en cada proyecto, manteniendo la lógica de despliegue centralizada.

## Actions disponibles

### `deploy-cloud-run`

Despliega a Cloud Run construyendo y publicando una imagen en Artifact Registry.

- Reusable workflow (recomendado): [`.github/workflows/deploy-cloud-run.yml`](.github/workflows/deploy-cloud-run.yml)
- Doc de la composite action: [`deploy-cloud-run/README.md`](deploy-cloud-run/README.md)

