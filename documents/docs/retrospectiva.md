# Retrospectiva final del proyecto

## Qué funcionó bien

- **Priorizar el MVP desde el inicio.** Definir primero qué historias obligatorias eran indispensables para tener un flujo de punta a punta funcionando, en vez de avanzar en paralelo en optativas antes de cerrar el camino feliz.
- **Docker Compose central (`bazaar-compose`).** Tener un solo lugar que orquesta los ocho servicios + gateway + bases de datos evitó que cada integrante mantuviera su propia configuración local, y permitió detectar problemas de integración entre servicios sin esperar a un ambiente de staging.
- **Ownership de feature por sobre ownership de servicio.** En vez de que cada persona fuera "dueña" de un microservicio y tuviera que negociar cada cambio cross-servicio, las features (ej. checkout completo) se trabajaron de punta a punta por quien las llevaba adelante, tocando los servicios que hicieran falta.
- **Weekly interna del equipo.** Además de la weekly de seguimiento con el corrector (que actúa como Product Owner), el equipo sostuvo una instancia de sincronización propia para destrabar decisiones técnicas sin esperar a esa sesión.

## Trade-offs

- **Firebase: rápido para arrancar, pero acoplante.** Adoptar Firebase Auth resolvió registro, login, recupero de contraseña y emisión de tokens sin tener que construir nada de eso desde cero, lo que aceleró mucho el arranque del proyecto. El costo es el acoplamiento: todos los servicios terminan confiando en el modelo de identidad de Firebase (vía los headers que propaga el Gateway tras validar el token), y migrar de proveedor de auth más adelante implicaría tocar el Gateway y, en menor medida, cualquier servicio que asuma ese contrato.

## Desafíos

### Definición de arquitectura

El primer checkpoint se fue casi entero en investigar y descartar alternativas: cómo partir el dominio en servicios, qué patrón de comunicación usar entre ellos, cómo modelar el checkout multi-vendedor. Quedó evidenciado en los ADRs de cada servicio que muchas decisiones que parecían simples en el enunciado (ej. "el grupo decide si el checkout genera una orden consolidada o por vendedor") requirieron varias vueltas de diseño antes de converger.

### Identidad, seguridad y performance

- **Headers entre microservicios.** El Gateway valida el token de Firebase una sola vez y propaga la identidad resuelta al resto de los servicios vía headers (`X-User-ID`, `X-User-Profile-ID`, `X-User-Role`), para que ningún servicio downstream tenga que volver a validar el token. Definir qué headers eran necesarios y mantenerlos consistentes entre todos los servicios (Python y NestJS) fue un trabajo transversal no trivial.
- **Uso de Firebase.** Más allá del trade-off de acoplamiento ya mencionado, integrar Firebase Admin SDK en cada lenguaje (NestJS en el Gateway, Python en los servicios que lo necesitan) llevó ida y vuelta para que el comportamiento fuera consistente en local (sin token de servicio a servicio) y en Cloud Run (con autenticación de Google ID tokens).

### Consistencia distribuida

El flujo de checkout es el que más expuso los problemas de consistencia distribuida del sistema, documentados en detalle en los ADRs de `bazaar-orders`:

- **Lock de stock con decremento duro y rollback explícito** ([ADR-002](https://github.com/2026-1c-grupo18/bazaar-orders/blob/main/docs/adr/ADR-002-stock-decremento-duro-con-rollback-explicito.md)). Productos expone únicamente `lock(order_id, items)` y `release(order_id)`, ambas idempotentes por `order_id`. Toda la responsabilidad de liberar lo no confirmado (pago rechazado, TTL vencido, orden cancelada, recuperación tras un crash) queda del lado de Órdenes, que es quien orquesta el checkout. Se descartó tanto una reserva con TTL del lado de Productos (duplicaría el manejo del tiempo en dos servicios) como un stock optimista por compare-and-swap (no protege el último item mientras el pago está en curso).
- **Checkout como saga con estado persistido** ([ADR-003](https://github.com/2026-1c-grupo18/bazaar-orders/blob/main/docs/adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md)). La idempotencia del checkout (CA 5 del enunciado: un reintento no puede generar doble cobro) se resolvió persistiendo el estado de la orden antes de cualquier side-effect externo, de forma que un reintento retoma desde donde quedó en vez de repetir efectos. Este diseño se simplificó dos veces durante la implementación: primero se redujeron varios estados intermedios a un único estado activo `PENDING` (con un *partial unique index* en Postgres para garantizar una sola orden activa por comprador), y después se encontró que dejar la orden en `PENDING` esperando un reintento que nunca llegaba generaba órdenes huérfanas con stock bloqueado — la solución final rechaza la orden de inmediato ante cualquier fallo de lock de stock, sea por conflicto real o por timeout de red, priorizando no dejar nada colgado por sobre permitir un retry transparente en ese paso puntual.

Ambos casos muestran el mismo patrón de aprendizaje: el diseño inicial (más general, más "correcto" en abstracto) se fue podando en cada iteración hacia la versión más simple que seguía cumpliendo los criterios de aceptación reales del enunciado.

## Servicios externos integrados

- **Firebase Auth** — gestión de usuarios y autenticación, validado centralmente en el API Gateway.
- **Stripe** — procesamiento de pagos (sandbox) durante el checkout.
- **AWS S3** — almacenamiento de imágenes de productos y de perfil.
