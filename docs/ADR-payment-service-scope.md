# ADR-001: Plataforma y Diseño del Servicio de Pagos

| Campo      | Valor                                          |
|------------|------------------------------------------------|
| Estado     | Aceptado                                       |
| Fecha      | 3 de abril de 2026                             |
| Dominio    | Pagos / Integraciones externas                 |
| Revisores  | Equipo completo                                |

Se decide adoptar **Stripe** como plataforma de procesamiento de pagos, usando **Stripe Checkout Sessions** como modelo de integración, y aislar toda la lógica de pagos en un **microservicio dedicado** que actúa como capa de abstracción sobre el gateway externo. El servicio de órdenes llama al servicio de pagos; ningún otro microservicio interactúa con Stripe directamente.

---

## 1. Contexto del problema

El equipo está desarrollando Bazaar como un conjunto de microservicios. Las épicas de _Checkout y Órdenes_ requieren procesamiento de pagos, ciclo de vida de órdenes y gestión de stock. Se necesitaba decidir cómo distribuir estas responsabilidades entre servicios y qué plataforma usar para los pagos.

### Stack tecnológico definido

- **Frontend:** Expo Go (mobile-first)
- **Backend:** Gateway + microservicios independientes en Node.js y/o Python
- **Arquitectura:** multirepo, cada servicio desplegado por separado
- **Ambiente:** exclusivamente testing/sandbox para el trabajo académico

### Restricciones del proyecto

- Sin presupuesto para servicios pagos en producción
- Sin requerimiento de medios de pago locales argentinos (cuotas, Naranja, Rapipago) en esta etapa
- Necesidad de simular múltiples escenarios de fallo sin complejidad operativa
- Tests de integración ejecutables tanto contra la API real (sandbox) como de forma aislada

### Problemática de diseño

- ¿Dónde vive la lógica de pagos? ¿En el gateway o en un servicio dedicado?
- ¿Cómo se protegen los datos de tarjeta sin que pasen por ningún servicio propio?
- ¿Cómo se testea el servicio de pagos de forma unitaria sin llamadas reales?
- ¿Cómo se coordinan los estados de pago entre microservicios?
- ¿Cómo se evitan pagos duplicados ante reintentos del cliente?
- ¿Cómo se cancelan automáticamente las sesiones pendientes sin un job externo?

---

## 2. Decisión tomada

Se toman dos decisiones relacionadas:

1. **El servicio de pagos es una capa de abstracción** sobre el gateway externo. Creación de órdenes, transiciones de estado de órdenes, validación de stock y orquestación del checkout pertenecen al servicio de órdenes. El servicio de pagos tiene una única responsabilidad: movimiento de dinero.

2. **Stripe con Checkout Sessions** como modelo de integración: el backend crea la sesión y devuelve una URL de pago hosteada por Stripe; el frontend redirige al usuario a esa URL.

El SDK `@stripe/react-stripe-js` no pudo ser usado en el frontend (Expo Go no soporta el modelo de iframe/DOM que requiere `<PaymentElement>`), lo que llevó a adoptar el modelo de redirección. Esto resultó ventajoso: los datos de tarjeta quedan completamente desligados del frontend propio sin necesidad de ningún SDK en el cliente.

### 2.1 Separación de responsabilidades

| Componente | Responsabilidad |
|---|---|
| Frontend (Expo Go) | Llama al gateway para obtener la URL de pago. Redirige al usuario a la URL de Stripe Checkout. Recibe al usuario en `success_url` o `cancel_url` al finalizar |
| API Gateway | Rutea `/payments/*` al microservicio de pagos. No toca datos de tarjeta. Valida autenticación del usuario |
| Microservicio de pagos | Único que tiene `STRIPE_SECRET_KEY`. Crea Checkout Sessions, escucha webhooks, actualiza estado de pagos, notifica al servicio de órdenes. No conoce el estado de la orden más allá del pago |
| Servicio de órdenes | Llama al servicio de pagos para iniciar un cobro. Recibe el resultado vía callback interno. Nunca interactúa con Stripe directamente |

Esto permite reemplazar Stripe por otro gateway sin tocar el servicio de órdenes.

### 2.2 API del servicio de pagos

| Método | Path | Caller | Propósito |
|--------|------|--------|-----------|
| `POST` | `/payments/checkout-session` | Servicio de órdenes / Gateway | Crear una Checkout Session en Stripe y devolver la URL de pago |
| `POST` | `/payments/events` | Stripe | Recibir eventos async y actualizar el estado del pago local |

### 2.3 Modelo de datos

La tabla `payments` almacena:

| Campo | Propósito |
|-------|-----------|
| `id` | ID interno del pago |
| `order_id` | Referencia a la orden en el servicio de órdenes. Clave de idempotencia |
| `amount` | Monto del cobro en centavos |
| `currency` | Código ISO 4217 (siempre `usd` en esta etapa) |
| `status` | Estado actual del pago (ver sección 2.4) |
| `stripe_session_id` | ID de la Checkout Session en Stripe (`cs_...`) |
| `checkout_url` | URL hosteada de Stripe a la que se redirige al usuario |
| `created_at` / `updated_at` | Timestamps de auditoría |

### 2.4 Estados del pago

```
pending → succeeded
        ↘ failed
```

| Estado | Descripción |
|--------|-------------|
| `pending` | Checkout Session creada, usuario aún no completó el pago |
| `succeeded` | Pago confirmado por Stripe vía webhook |
| `failed` | Pago rechazado, sesión expirada, o pago async fallido |

Los estados `refund_in_progress` y `refunded` están definidos en el enum pero el flujo de reembolsos no está implementado en esta etapa.

### 2.5 Idempotencia y prevención de pagos duplicados

El `order_id` es la clave de idempotencia. Toda la lógica de deduplicación está centralizada en el microservicio de pagos para evitar condiciones de carrera ante reintentos concurrentes del cliente.

| Estado existente para el `order_id` | Comportamiento |
|---|---|
| Ningún pago | Se crea una nueva Checkout Session y se persiste con estado `PENDING` |
| `PENDING` | Se devuelve la URL de la sesión existente sin llamar a Stripe |
| `SUCCEEDED` | Se devuelve `409 Conflict` — el pago ya fue completado |
| `FAILED` | Se crea una nueva Checkout Session (pago fallido es retriable) |

Centralizar esta lógica en un único servicio con transacciones de base de datos garantiza que no puedan coexistir dos pagos exitosos para el mismo `order_id`, incluso ante reintentos concurrentes. Un índice parcial único sobre `(order_id) WHERE status = 'pending'` refuerza esto a nivel de base de datos.

### 2.6 TTL de sesiones y cancelación automática

Cada Checkout Session se crea con `expires_at = now + 1800s` (30 minutos). Este es el valor mínimo que acepta Stripe; no es posible configurar un TTL menor.

Cuando la sesión expira sin completarse, Stripe emite el evento `checkout.session.expired`, que el microservicio procesa marcando el pago como `FAILED` y notificando al servicio de órdenes con estado `REJECTED`. Esto resuelve el caso en que un usuario abandona el checkout sin pagar sin necesidad de un job de limpieza externo.

Los eventos que maneja el webhook son:

| Evento de Stripe | Estado resultante | Callback al servicio de órdenes |
|---|---|---|
| `checkout.session.completed` (con `payment_status: paid`) | `SUCCEEDED` | `CONFIRMED` |
| `checkout.session.async_payment_succeeded` | `SUCCEEDED` | `CONFIRMED` |
| `checkout.session.async_payment_failed` | `FAILED` | `REJECTED` |
| `checkout.session.expired` | `FAILED` | `REJECTED` |
| `checkout.session.completed` (con `payment_status != paid`) | Sin cambio | — |
| Cualquier otro evento | Sin cambio | — |

### 2.7 Seguridad de datos

- **Checkout hosteado por Stripe:** el formulario de pago corre íntegramente en `checkout.stripe.com`. El frontend propio nunca recibe ni procesa datos de tarjeta
- **Tokenización en origen:** los datos de tarjeta van directamente a `api.stripe.com` vía HTTPS/TLS
- **PCI DSS Level 1 heredado:** al usar Stripe Checkout la aplicación queda fuera de scope PCI sin certificación propia
- **Secret key aislada:** únicamente el microservicio de pagos tiene acceso a `sk_test_...` via variable de entorno. El gateway y el frontend nunca la ven
- **Verificación de firma de webhook:** cada evento recibido es validado con `stripe.Webhook.construct_event()` usando `STRIPE_WEBHOOK_SECRET`. Requests sin firma o con firma inválida son rechazadas con 401/400
- **Variables de entorno:** ninguna credencial en código fuente

### 2.8 Testing: estrategia dual

| Nivel de test | Descripción |
|---|---|
| **Tests unitarios (sin Stripe)** | Se mockea `stripe.StripeClient` con `unittest.mock`. Se testea la lógica de idempotencia por `order_id`, manejo de estados y procesamiento de webhooks. Cero llamadas de red. |
| **Tests de integración (con Stripe sandbox)** | Se ejecutan contra el sandbox real de Stripe usando la colección Postman de `integration-tests/`. Se testean flujos end-to-end: creación de sesión, webhooks vía `stripe trigger`, expiración. |

**Ejemplo: test unitario mockeando Stripe**

```python
@pytest.fixture
def stripe_client():
    with patch("app.services.payment_service.stripe.StripeClient") as mock_cls:
        session = MagicMock()
        session.id = "cs_new_001"
        session.url = "https://checkout.stripe.com/pay/cs_new_001"
        mock_cls.return_value.checkout.sessions.create.return_value = session
        yield mock_cls

def test_new_order_creates_stripe_session_and_pending_payment(
    api_client, db_session, stripe_client
):
    response = api_client.post("/payments/checkout-session", json=_CHECKOUT_REQUEST)
    assert response.status_code == 201
    assert response.json()["paymentUrl"] == "https://checkout.stripe.com/pay/cs_new_001"
    stripe_client.return_value.checkout.sessions.create.assert_called_once()
```

### 2.9 Escenarios de prueba disponibles en Stripe sandbox

Los escenarios se activan ingresando el número de tarjeta directamente en el formulario de Stripe Checkout.

| Escenario | Número de tarjeta |
|---|---|
| Pago exitoso (Visa) | `4242 4242 4242 4242` |
| Pago exitoso (Mastercard) | `5555 5555 5555 4444` |
| Rechazo genérico | `4000 0000 0000 0002` |
| Fondos insuficientes | `4000 0000 0000 9995` |
| Tarjeta vencida | `4000 0000 0000 0069` |
| CVC incorrecto | `4000 0000 0000 0127` |
| Requiere 3D Secure | `4000 0025 0000 3155` |
| Fraude (bloqueada por Radar) | `4100 0000 0000 0019` |
| Sesión expirada | Dejar que el TTL de 30 min venza, o reducirlo a 60s para tests |
| Disparar webhook manualmente | `stripe trigger checkout.session.completed` (vía CLI) |

**Limitación verificada: cancelaciones diferidas de pago no son reproducibles vía UI hosteada**

Los escenarios de error de tarjeta presentan un comportamiento distinto al esperado cuando se prueban a través del formulario de Stripe Checkout: el error se muestra en la misma página hosteada pero **la sesión no se cierra**. Stripe permite al usuario corregir los datos o elegir otro método de pago, por lo que el evento `checkout.session.async_payment_failed` nunca se dispara desde la UI.

Las alternativas verificadas para testearlo son:

- **`stripe trigger checkout.session.async_payment_failed`** vía CLI de Stripe
- **Test unitario** mockeando el evento en `handle_webhook()` (cubierto en la suite de tests)
- **Sesión expirada** como proxy del fallo: esperar el TTL o usar `stripe trigger checkout.session.expired`

---

## 3. Alternativas evaluadas y descartadas

### 3.1 Embeber la lógica de pagos en el servicio de órdenes

Rechazado. Mezclar procesamiento de pagos con el ciclo de vida de la orden hace ambos más difíciles de testear, acopla la API de Stripe al modelo de dominio de órdenes, e impide reemplazar el gateway sin modificar el servicio de órdenes.

### 3.2 Stripe PaymentIntents + `<PaymentElement>` embebido

El modelo de integración original evaluado usaba `PaymentIntents` con el SDK `@stripe/react-stripe-js` en el frontend, montando `<PaymentElement>` en un iframe.

Descartado porque **Expo Go no soporta el modelo de iframe/DOM** que requiere `<PaymentElement>`. El componente depende de APIs del navegador (`window`, `document`) que no están disponibles en React Native / Expo. El modelo de Checkout Session es equivalente en seguridad y elimina completamente la necesidad de SDK en el cliente.

### 3.3 Mercado Pago

| Dimensión | Mercado Pago | Stripe |
|---|---|---|
| SDK Python | `pip install mercadopago` | `pip install stripe` |
| SDK Node.js | `npm install mercadopago` (v2.x, con breaking changes) | `npm install stripe` |
| Medios de pago AR (cuotas, Naranja) | Soporte completo | Solo redes internacionales |
| Setup de testing | Requiere mínimo 2 cuentas (vendedor + comprador) | Solo una cuenta y API key |
| Activación de escenarios | Por **nombre del titular** (`APRO`, `FUND`, `EXPI`, etc.) | Por **número de tarjeta** |
| Checkout Bricks en test mode | **No compatible** con cuentas de prueba | Sin restricción equivalente |
| CLI para testing local | No tiene — requiere ngrok obligatorio | Stripe CLI con `stripe trigger` y `stripe listen` |
| Delay de webhooks en sandbox | 10–30 segundos (documentado) | Instantáneo vía CLI local |
| Testeo de 3DS | No reproducible de forma confiable en test mode | Tarjeta `4000 0025 0000 3155`, determinista |

Descartado por: setup más lento, ausencia de CLI de desarrollo, incompatibilidad de Checkout Bricks con cuentas de prueba, e imposibilidad de testear 3DS de forma determinista. Su ventaja real (medios de pago locales argentinos) no aplica en esta etapa.

### 3.4 Rebill

| Dimensión | Rebill | Stripe |
|---|---|---|
| SDK Python oficial | **No existe** — solo REST manual | `pip install stripe` |
| SDK Node.js oficial | **No existe** como SDK de backend | `npm install stripe` |
| Escenarios de fallo disponibles | Muy limitados por país | +10 escenarios con código de decline específico |
| Testing 3DS | No documentado | Completamente soportado y determinista |
| CLI para testing local | No tiene | Stripe CLI con `stripe listen` |
| Mock server oficial | No existe | `stripe-mock` (imagen Docker oficial) |

Descartado por la ausencia de SDK de backend para el stack definido y por la limitación severa de escenarios de prueba.

### 3.5 Mock propio / simulador casero

- **Scope PCI:** si los datos de tarjeta pasan por el servidor propio, la aplicación entra en scope PCI DSS
- **Costo de desarrollo:** implementar webhooks, manejo de estados, simulación de errores y TTL equivale a meses de trabajo adicional
- **Alternativa correcta:** para tests unitarios sin red se mockea el SDK de Stripe con `unittest.mock`, logrando el mismo aislamiento sin riesgos de seguridad

---

## 4. Consecuencias esperadas

### 4.1 Consecuencias positivas

- **Separación clara:** el servicio de pagos puede reemplazarse (swap de gateway) sin tocar el servicio de órdenes
- **Sin SDK en el frontend:** el modelo de redirección elimina cualquier dependencia de Stripe en Expo Go
- **Idempotencia por diseño:** el `order_id` como clave de deduplicación previene pagos duplicados sin coordinación extra entre servicios
- **Cancelación automática vía TTL:** las sesiones abandonadas expiran a los 30 minutos y resuelven el estado de la orden sin jobs externos
- **Tests unitarios simples:** mockear `stripe.StripeClient` con `unittest.mock` es directo; los tests de idempotencia y webhook no requieren llamadas de red
- **Seguridad por diseño:** los datos de tarjeta nunca tocan el código propio, ni siquiera en testing

### 4.2 Consecuencias negativas / riesgos aceptados

- **Sin medios de pago locales:** cuotas, Naranja, Rapipago y billetera Mercado Pago no están disponibles. Requiere revisión si se va a producción en Argentina
- **TTL fijo de 30 minutos:** es el mínimo que permite Stripe. Si el negocio requiere sesiones más cortas, la cancelación deberá dispararse manualmente vía la API de Stripe antes del vencimiento
- **Cancelaciones diferidas no reproducibles via UI:** el flujo `checkout.session.async_payment_failed` no puede ejercitarse desde el formulario hosteado; requiere CLI o tests unitarios
- **Dos fuentes de verdad para el estado del pago:** la DB local y el dashboard de Stripe deben mantenerse sincronizados vía webhooks

### 4.3 Decisiones que habilita este ADR

- El microservicio de pagos puede desarrollarse de forma independiente, mockeando Stripe en sus tests unitarios
- El gateway no necesita lógica de pagos: solo rutea `/payments/*` al microservicio correspondiente
- El servicio de órdenes reacciona a eventos de pago únicamente vía el callback interno, sin acoplarse a Stripe directamente
- La estrategia de testing dual (mock local + sandbox real) queda como estándar para todo el equipo

---

## 5. Referencias

| Recurso | URL |
|---|---|
| Documentación de Stripe Checkout | https://docs.stripe.com/payments/checkout |
| Documentación de testing de Stripe | https://docs.stripe.com/testing |
| Eventos de webhook de Checkout | https://docs.stripe.com/payments/checkout/fulfill-orders |
| stripe-mock (servidor local oficial) | https://github.com/stripe/stripe-mock |
| Guía de entorno de desarrollo | https://docs.stripe.com/get-started/development-environment |
| Documentación de Mercado Pago | https://www.mercadopago.com.ar/developers/es |
| Test Payment Methods de Rebill | https://docs.rebill.com/sdk/test-payment-methods |

---

*ADR-001 — Plataforma y Diseño del Servicio de Pagos*
