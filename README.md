# bazaar-documents

Documentación **transversal** del proyecto Bazaar (TP de Ingeniería de Software II, 2026 C1, equipo `2026-1c-grupo18`) — todo lo que no es específico de un microservicio puntual: la consigna general, la arquitectura completa del sistema, el listado de servicios y frontends, cómo se levanta el entorno local, cómo trabaja el equipo con asistentes de IA, y la retrospectiva final.

La documentación específica de cada servicio (su propio enunciado parcial, contratos OpenAPI, ADRs internos, planes de implementación) vive en el repo de ese servicio, no acá.

## Bazaar

> Comprá. Vendé. Conectate.

Bazaar es un marketplace donde cualquier persona puede convertirse en vendedor en minutos o encontrar exactamente lo que busca en segundos. La misma cuenta permite comprar y vender. Está construido como un conjunto de microservicios independientes detrás de un API Gateway único, con dos frontends (mobile y backoffice) que solo hablan con ese Gateway.

| | |
| --- | --- |
| Backend | 8 microservicios (Python/FastAPI) + 1 Gateway (NestJS) |
| Frontends | App mobile (Expo/React Native) + Backoffice (Next.js) |
| Datos | PostgreSQL (un esquema por servicio) + MongoDB (Carrito) |
| Externos | Firebase Auth, Stripe, AWS S3, Google Gemini |

Detalle completo en [docs/servicios.md](docs/servicios.md) y [docs/arquitectura.md](docs/arquitectura.md).

## Qué hay en este repo

| Documento | Contenido |
| --- | --- |
| [docs/enunciado.md](docs/enunciado.md) | Consigna general de la cátedra (historias de usuario, requisitos no funcionales, cronograma de entregas). |
| [docs/arquitectura.md](docs/arquitectura.md) | Arquitectura del sistema — C4 Contexto y Contenedores, en diagram-as-code (Mermaid). |
| [docs/servicios.md](docs/servicios.md) | Tabla de servicios, frontends e infraestructura compartida, con su repo, stack y rol. |
| [docs/entorno-local.md](docs/entorno-local.md) | Cómo levantar todo el stack en local con `bazaar-compose`. |
| [docs/flujos/checkout.md](docs/flujos/checkout.md) | Diagrama de secuencia del flujo de checkout (el más crítico en consistencia distribuida). |
| [docs/ia-y-planes.md](docs/ia-y-planes.md) | Cómo usa el equipo asistentes de IA (`CLAUDE.md`/`.claude` vs `AGENTS.md`/`.agents`) y la convención de planes/ADRs. |
| [docs/retrospectiva.md](docs/retrospectiva.md) | Retrospectiva final: qué funcionó, qué no, y los desafíos técnicos más importantes. |
| [docs/referencias.md](docs/referencias.md) | Links a todos los repos del equipo y a las guías de cátedra citadas en el enunciado. |

## Licencia

[Unlicense](LICENSE) — dominio público.
