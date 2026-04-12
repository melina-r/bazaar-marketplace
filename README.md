# bazaar-profiles

> API REST para gestión de perfiles

---

## Tabla de contenidos

- [Requisitos](#requisitos)
- [Inicio rápido](#inicio-rápido)
- [Stack tecnológico](#stack-tecnológico)
- [Comandos Make](#comandos-make)
- [Docker](#docker)
- [Migraciones](#migraciones-alembic)
- [Tests](#tests)
- [Commits](#commits)

---

## Requisitos

- [Docker](https://www.docker.com/)
- [Python 3.12](https://www.python.org/)

---

## Inicio rápido

```bash
make build   # buildea las imágenes
make up      # levanta los contenedores
make migrate # corre las migraciones pendientes
```

---

## Stack tecnológico

| Tecnología | Versión | Uso |
|---|---|---|
| [FastAPI](https://fastapi.tiangolo.com/) | latest | Framework web |
| [PostgreSQL](https://www.postgresql.org/) | 16 | Base de datos |
| [SQLAlchemy](https://www.sqlalchemy.org/) | latest | ORM |
| [Alembic](https://alembic.sqlalchemy.org/) | latest | Migraciones |
| [Pydantic](https://docs.pydantic.dev/) | latest | Validación de datos |
| [Loguru](https://github.com/Delgan/loguru) | latest | Logging |
| [Ruff](https://docs.astral.sh/ruff/) | latest | Linter |
| [pytest](https://pytest.org/) | latest | Tests |

---

## Comandos Make

| Comando | Descripción |
|---|---|
| `make up` | Levanta los contenedores en background |
| `make down` | Baja los contenedores |
| `make build` | Buildea las imágenes sin caché |
| `make test` | Corre los tests |
| `make test-cov` | Corre los tests con reporte de coverage |
| `make lint` | Corre el linter (ruff) |
| `make migrate` | Corre todas las migraciones pendientes |
| `make migration m="descripcion"` | Crea una migración nueva |
| `make rollback` | Revierte la última migración |

---

## Docker

Levantar en foreground (con logs):
```bash
docker compose up
```

Levantar en background:
```bash
docker compose up -d
```

Bajar los contenedores:
```bash
docker compose down
```

---

## Migraciones (Alembic)

Ver en qué migración se está y el historial:
```bash
alembic current && alembic history
```

Revertir todas las migraciones:
```bash
alembic downgrade base
```

---

## Tests

Correr los tests localmente:
```bash
pytest
```

Correr con reporte de coverage:
```bash
pytest --cov=app --cov-report=term-missing
```

---

## Commits

Los mensajes deben seguir el formato [Conventional Commits](https://www.conventionalcommits.org/):
```
feat: agregar endpoint de usuarios
fix: corregir validación de email
chore: actualizar dependencias
```

**Arreglar el último commit antes de pushear:**
```bash
git commit --amend -m "fix: mensaje correcto"
```

**Arreglar el último commit ya pusheado:**
```bash
git commit --amend -m "fix: mensaje correcto"
git push --force
```

**Arreglar commits más atrás (ej: los últimos 4):**
```bash
git rebase -i HEAD~4
```
El número 4 indica cuántos commits hacia atrás querés ir. En el editor cambiás `pick` por `reword` en los commits que quieras arreglar:
```
pick abc1234 feat: mensaje ok
reword def5678 mensaje mal escrito
reword 123abcd otro mensaje mal
pick 789xyz fix: mensaje ok
```
Guardás, se abre un editor por cada `reword` para escribir el nuevo mensaje, y al final:
```bash
git push --force
```
