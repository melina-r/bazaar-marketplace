# ADR-002 — Notification Microservice
**Architecture Decision Record**

Proyecto Bazaar · Junio 2025

| Estado | Fecha | Versión | Equipo |
|--------|-------|---------|--------|
| Aceptado | Junio 2025 | 1.0 | Bazaar |

---

## 1. Contexto

Bazaar es una aplicación mobile de marketplace construida con React Native + Expo, FastAPI, PostgreSQL y Firebase Auth. Cuando el estado de una orden cambia, el microservicio de órdenes necesita enviar una push notification al usuario comprador (confirmación, rechazo, preparación, envío, etc.).

Se requiere una solución que:

- Sea simple de operar sin infraestructura adicional
- Gestione los tokens de dispositivo de cada usuario
- Envíe notificaciones a Expo Push API en nombre de otros microservicios
- Limpie automáticamente tokens obsoletos (dispositivos desregistrados)
- Sea observable (logs, historial consultable)

---

## 2. Decisión

Se crea un microservicio dedicado de notificaciones en Python con FastAPI y PostgreSQL, que expone una REST API para registrar tokens de dispositivo y enviar notificaciones de orden. El envío a Expo ocurre de forma **sincrónica** dentro del mismo request: no hay cola persistente ni worker en background.

> **Decisión central:** A la escala actual (bajas frecuencias de envío, un único tipo de evento por request), la complejidad de una cola asincrónica no está justificada. Un `SELECT` + llamada directa a Expo Push API es suficiente, predecible y fácil de depurar.

---

## 3. Decisiones Técnicas

| Aspecto | Decisión | Alternativas consideradas |
|---|---|---|
| **Lenguaje** | Python (FastAPI) | Node.js — no necesario; `exponent_server_sdk` existe para Python |
| **SDK de envío** | `exponent_server_sdk` (Python) | HTTP manual a Expo API — la SDK maneja validación y errores de ticket |
| **Base de datos** | PostgreSQL (tabla `device_tokens`) | Redis, MongoDB — Postgres ya está en la infra; solo se necesita un registro de tokens |
| **Procesamiento** | Sincrónico en el request handler | Worker + cola persistente — innecesario a esta escala y frecuencia |
| **Tokens obsoletos** | Borrado inmediato al recibir `DeviceNotRegisteredError` | TTL periódico, endpoint de limpieza — la detección in-band es más simple |
| **Comunicación entrante** | REST HTTP (204 No Content) | gRPC, mensajería — REST es suficiente y simple |

---

## 4. Arquitectura

### 4.1 Flujo general

El servicio expone dos grupos de endpoints que operan de forma independiente:

**Gestión de tokens (ciclo de vida del dispositivo)**

1. La app mobile hace `POST /devices` con el push token de Expo, identificándose por `X-User-Profile-Id`
2. Se hace `UPSERT` en `device_tokens` (token único, profile_id actualizable)
3. La app puede hacer `DELETE /devices/{push_token}` al hacer logout

**Envío de notificaciones (hot path)**

1. Otro microservicio hace `POST /notifications/orders`
2. Handler busca todos los tokens registrados para el `profileId` recibido
3. Construye los mensajes usando la plantilla asociada al `tag` (CONFIRMED, REJECTED, etc.)
4. Llama a `PushClient.publish_multiple()` directamente
5. Por cada respuesta, valida el ticket: si el token está desregistrado, lo elimina de la DB
6. Responde `204 No Content`

### 4.2 Manejo de tokens obsoletos

No se usa un proceso de limpieza periódico. El SDK retorna un `DeviceNotRegisteredError` cuando Expo indica que el token ya no es válido (desinstalación, logout del dispositivo). En ese momento se elimina el token de la DB de forma inmediata:

```python
for response in responses:
    token = response.push_message.to
    try:
        response.validate_response()
    except DeviceNotRegisteredError:
        repo.delete_by_token(token)   # limpieza in-band
    except PushTicketError as exc:
        logger.error("Push ticket error for token %s: %s", token, exc)
```

> **¿Por qué in-band?** Eliminar el token en el momento en que Expo lo informa evita acumular tokens muertos sin necesitar un job separado. A esta escala no hay riesgo de que la limpieza bloquee el request.

### 4.3 Notificaciones de orden — plantillas

El tipo de notificación está parametrizado por un `tag` enum. El microservicio de órdenes elige el tag correcto; este servicio aplica la plantilla correspondiente:

| Tag | Título | Cuerpo |
|---|---|---|
| `CONFIRMED` | Orden confirmada | Tu orden #X fue confirmada. Pronto comenzará la preparación |
| `REJECTED` | Orden rechazada | Tu orden #X fue rechazada por el vendedor |
| `CANCELLED` | Cancelamiento de orden | Tu orden #X fue cancelada. Ingresa para mas información |
| `PREPARING` | Preparando tu pedido | Tu orden #X está siendo preparada |
| `SHIPPED` | Pedido en camino | Tu orden #X está en camino. ¡Ya casi llega! |

Todas las notificaciones incluyen `data: { "type": tag, "orderId": orderId }` y se envían al canal Android `"orders"` con `sound: "default"`.

### 4.4 Schema de la tabla

```sql
CREATE TABLE device_tokens (
  id          BIGINT       PRIMARY KEY,
  profile_id  BIGINT       NOT NULL,
  push_token  VARCHAR(500) NOT NULL UNIQUE,
  created_at  TIMESTAMP    NOT NULL
);

CREATE INDEX ix_device_tokens_profile_id ON device_tokens (profile_id);
```

No existe tabla de cola ni historial de mensajes enviados. La observabilidad se resuelve via logs estructurados (JSON) por cada ticket procesado.

### 4.5 Interfaz REST expuesta

```http
# Registrar token de dispositivo
POST /api/v1/devices
X-User-Profile-Id: 42
Content-Type: application/json
{ "pushToken": "ExponentPushToken[...]" }
→ 201 Created

# Desregistrar token
DELETE /api/v1/devices/{push_token}
X-User-Profile-Id: 42
→ 204 No Content

# Enviar notificación de orden
POST /api/v1/notifications/orders
Content-Type: application/json
{
  "tag":       "CONFIRMED",
  "orderId":   "456",
  "profileId": 42
}
→ 204 No Content
```

---

## 5. Consecuencias

### Ventajas

- **Simplicidad operacional** — sin worker, sin cola, sin estado distribuido; el proceso es stateless
- **Fácil de depurar** — el flujo es lineal: request → DB → Expo → respuesta
- **Limpieza automática de tokens** — sin jobs de mantenimiento separados
- **Sin infraestructura adicional** — PostgreSQL ya está en el proyecto
- **Separación de responsabilidades** — las plantillas y la lógica de envío están centralizadas aquí; el microservicio de órdenes solo elige el tag

### Desventajas y limitaciones — aceptadas intencionalmente

- **Sin durabilidad de mensajes** — si el proceso falla durante el envío o Expo está caído, la notificación se pierde; no hay reintentos automáticos. **Esto es aceptable:** las notificaciones de estado de orden son informativas, no transaccionales. El usuario puede consultar el estado de su pedido en la app; la push notification es un aviso de conveniencia, no un mensaje crítico.
- **El emisor espera la respuesta** — el microservicio de órdenes queda bloqueado hasta que Expo responde (latencia típica: < 200 ms). A la frecuencia actual de pedidos, esto no es un problema.
- **Sin historial de envíos** — no hay tabla consultable para auditoría; solo logs. Suficiente para debugging a esta escala.

---

## 6. Camino de escalado

La arquitectura actual es deliberadamente simple porque las notificaciones **no son de alta prioridad**: perder un aviso de "pedido confirmado" es un inconveniente menor, no un error de negocio. Si la escala o los requisitos de confiabilidad cambian, la migración natural es la siguiente:

### 6.1 Cola persistente en PostgreSQL (escala media)

Cuando el volumen de notificaciones crezca o sea inaceptable perderlas ante reinicios, agregar una tabla `notification_queue` que actúe como cola durable:

```sql
CREATE TABLE notification_queue (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id   BIGINT       NOT NULL,
  tag          TEXT         NOT NULL,
  order_id     TEXT         NOT NULL,
  status       TEXT         NOT NULL DEFAULT 'pending',
                            -- pending | sent | failed | dead
  retry_count  INT          NOT NULL DEFAULT 0,
  error_msg    TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  sent_at      TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notif_pending
  ON notification_queue (status, created_at)
  WHERE status = 'pending';
```

El handler REST pasa a hacer solo un `INSERT` y responder `202 Accepted`. Un worker interno (asyncio task o `setInterval`) toma filas en batches y las envía a Expo:

```sql
BEGIN;

SELECT id, profile_id, tag, order_id
FROM   notification_queue
WHERE  status = 'pending'
  AND  retry_count < 3
ORDER  BY created_at ASC
LIMIT  100
FOR UPDATE SKIP LOCKED;  -- múltiples workers no toman la misma fila

-- ... envío a Expo Push API en batch ...

UPDATE notification_queue
SET    status = 'sent', sent_at = NOW()
WHERE  id = ANY($1);

COMMIT;
```

> **¿Por qué `SKIP LOCKED`?** `FOR UPDATE` bloquea las filas. `SKIP LOCKED` hace que otro worker las ignore en lugar de esperar, permitiendo múltiples instancias procesar filas distintas sin coordinación externa.

**Ventajas de los batches:** Expo Push API tiene un límite de ~600 notificaciones/segundo por proyecto. Procesar en grupos de hasta 100 respeta ese límite y reduce el número de roundtrips HTTP.

### 6.2 RabbitMQ como broker de mensajes (escala alta)

Si el polling a PostgreSQL se convierte en carga (miles de notificaciones/minuto), reemplazar la tabla-cola por RabbitMQ:

- El handler REST publica un mensaje en un exchange de RabbitMQ en lugar de insertar en DB (`publish` es O(1) y muy rápido)
- Un consumer dedicado lee del queue, agrupa mensajes y los envía a Expo en batches
- RabbitMQ garantiza entrega at-least-once, acknowledgements explícitos y dead-letter queues para mensajes fallidos

La interfaz REST hacia los demás microservicios no cambia.

### 6.3 Resumen del camino de migración

| Cuándo migrar | Síntoma | Acción |
|---|---|---|
| Volumen crece o pérdidas son inaceptables | Notifs perdidas en reinicios, Expo timeouts frecuentes | Agregar `notification_queue` + worker con `SELECT FOR UPDATE SKIP LOCKED` |
| Miles de notifs/minuto | Polling nota latencia en DB, CPU elevada | Reemplazar tabla por RabbitMQ; misma API REST |
| Multi-pod / multi-region | Workers compitiendo por la misma cola | `SKIP LOCKED` ya lo maneja en Postgres; con RabbitMQ usar particionado por routing key |

---

*Bazaar — ADR-002 — Notification Microservice — v1.0*
