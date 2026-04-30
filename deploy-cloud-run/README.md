# `deploy-cloud-run`

Action composite para **desplegar a Google Cloud Run**:

- Configura Docker para publicar en **Artifact Registry**
- Construye una imagen Docker (forzando `linux/amd64`)
- Publica la imagen en Artifact Registry con tag `GITHUB_SHA`
- Actualiza un servicio de Cloud Run para usar esa imagen

## Inputs

- **`gcp_project_id`** (opcional): ID del proyecto de GCP. Si no se pasa, usa `env.GCP_PROJECT_ID`.
- **`gcp_region`** (opcional): región (por ejemplo `southamerica-east1`). Si no se pasa, usa `env.GCP_REGION`.
- **`artifact_repo`** (opcional): nombre del repositorio en Artifact Registry. Si no se pasa, usa `env.ARTIFACT_REPO`.
- **`image_name`** (requerido): nombre de la imagen dentro de ese repositorio.
- **`cloud_run_service`** (requerido): nombre del servicio de Cloud Run a actualizar.
- **`dockerfile_path`** (opcional): ruta al Dockerfile (por defecto `Dockerfile`).

## Ejemplo de uso (en otro repo)

Ejemplo mínimo de job usando variables de organización. En el reusable workflow, `image_name` y `cloud_run_service` se resuelven automáticamente al nombre del repo que lo invoca (`github.event.repository.name`).

```yaml
jobs:
  deploy:
    env:
      GCP_PROJECT_ID: ${{ vars.GCP_PROJECT_ID }}
      GCP_REGION: ${{ vars.GCP_REGION }}
      ARTIFACT_REPO: ${{ vars.ARTIFACT_REPO }}
    steps:
      - uses: <OWNER>/<REPO>/deploy-cloud-run@<ref>
        with:
          image_name: my-app
          cloud_run_service: my-cloud-run-service
          dockerfile_path: Dockerfile
```

Si querés evitar duplicación de pasos de auth/setup en cada repo, usá el reusable workflow:
[`/.github/workflows/deploy-cloud-run.yml`](../.github/workflows/deploy-cloud-run.yml).

Ese workflow asume que existen estas variables a nivel organización (o repo):
`GCP_PROJECT_ID`, `GCP_REGION`, `ARTIFACT_REPO`.

El workflow requiere que el **repo caller** le pase los secrets de WIF. Ejemplo de invocación:

```yaml
jobs:
  deploy:
    uses: <OWNER>/<REPO>/.github/workflows/deploy-cloud-run.yml@<ref>
    secrets:
      workload_identity_provider: ${{ secrets.GCP_WORKLOAD_IDENTITY_PROVIDER }}
      service_account: ${{ secrets.GCP_DEPLOY_SERVICE_ACCOUNT }}
```
