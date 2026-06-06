# CLAUDE.md — bazaar-compose

> Contexto operativo del repo. Lo que no es derivable leyendo los archivos directamente.

## Qué es este repo

Infraestructura local para levantar el marketplace Bazaar completo con un solo comando.
No contiene código de aplicación — solo Docker Compose, scripts de operación y documentación.

- Stack: Docker Compose, Postgres 16, imágenes del Google Artifact Registry.
- El plan de origen es [docs/plans/plan-local-compose.md](docs/plans/plan-local-compose.md).

## Idioma

- Conversación y documentación (`docs/`, `CLAUDE.md`): **español**.
- Commits: **inglés**, imperativo, ≤ 72 caracteres, sin punto final.

## Commits

Los commits **los aplica el usuario**, no el agente. El agente prepara el mensaje completo
y se lo pasa al usuario en el chat para que lo aplique.

- Conventional commits: `chore:`, `docs:`, `feat:`, `fix:`.
- Sin punto final en el subject. Body opcional, máximo 3 bullets cortos.

## Convenciones de archivos de infraestructura

**Comentarios**: solo cuando explican algo no derivable del archivo mismo. Casos válidos:
- Cómo obtener un valor externo (ej. URL del Artifact Registry, dónde conseguir el `FIREBASE_PROJECT_ID`)
- Comportamiento no obvio o trampa (ej. `K_SERVICE` activa auth de Cloud Run, el init script solo corre con `data/` vacío)
- `TODO` de coordinación pendiente con otro equipo

No agregar comentarios que repiten el nombre o rol del servicio — el nombre ya lo dice.

**Sintaxis**: preferir la forma larga/explícita sobre shorthands. En Docker Compose, usar
`type/source/target` para volumes en vez de la forma corta `./host:/container`.

**Tags de imágenes**: cada servicio tiene su propia variable `TAG_<NOMBRE>` en `.env.local`
(ej. `TAG_ORDERS`, `TAG_CART`). No hay un `TAG` global. Valor por defecto: `main`.
Al agregar un servicio nuevo, agregar su `TAG_<NOMBRE>=main` en `.env.local.example` y
usar `${TAG_<NOMBRE>}` en el campo `image:` del compose.

## Variables de entorno

`docker/.env.local.example` contiene las variables conocidas al momento de crear el plan.
**No están verificadas contra los repos reales de cada servicio** — los repos no estaban
disponibles al armar la infraestructura. Antes de intentar levantar el stack hay que
coordinar con cada equipo y completar los `# TODO` del compose.

Los pendientes están listados en la sección
["Pendientes a coordinar"](docs/plans/plan-local-compose.md#pendientes-a-coordinar-con-los-otros-equipos)
del plan.

## TODOs en el compose

Los comentarios `# TODO: completar con...` en `docker/docker-compose.local.yml` **no se
borran ni se inventan**. Se completan cuando el equipo correspondiente confirma sus
variables de entorno. Hasta entonces son la señal de que el stack no está listo para correr.

## Cómo operar el stack

Ver [docs/local-setup.md](docs/local-setup.md).
