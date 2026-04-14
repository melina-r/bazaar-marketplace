# `deploy-cloud-run`

Action composite para **desplegar a Google Cloud Run**:

- Configura Docker para publicar en **Artifact Registry**
- Construye una imagen Docker (forzando `linux/amd64`)
- Publica la imagen en Artifact Registry con tag `GITHUB_SHA`
- Actualiza un servicio de Cloud Run para usar esa imagen

## Inputs

- **`gcp_project_id`** (requerido): ID del proyecto de GCP.
- **`gcp_region`** (requerido): región (por ejemplo `us-central1`).
- **`artifact_repo`** (requerido): nombre del repositorio en Artifact Registry.
- **`image_name`** (requerido): nombre de la imagen dentro de ese repositorio.
- **`cloud_run_service`** (requerido): nombre del servicio de Cloud Run a actualizar.
- **`dockerfile_path`** (opcional): ruta al Dockerfile (por defecto `Dockerfile`).

## Ejemplo de uso (en otro repo)

Ejemplo mínimo de job usando esta Action (asumiendo que ya tenés autenticación a GCP y `gcloud` disponible en el runner):

```yaml
jobs:
  deploy:
    steps:
      - uses: <OWNER>/<REPO>/deploy-cloud-run@<ref>
        with:
          gcp_project_id: ${{ secrets.GCP_PROJECT_ID }}
          gcp_region: us-central1
          artifact_repo: my-artifact-repo
          image_name: my-app
          cloud_run_service: my-cloud-run-service
          dockerfile_path: Dockerfile
```
