# ADR-001: Microservicio independiente de Wishlist

**Fecha:** 2025  
**Estado:** Aceptado  
**Autores:** Equipo de desarrollo

---

## Contexto

El sistema está compuesto por una arquitectura de microservicios con los siguientes servicios existentes: `user-profile-service`, `product-service`, `cart-service` y un `api-gateway` que actúa de intermediario entre el frontend y el backend.

Se requiere implementar la épica de Wishlist, cuyas funcionalidades principales son:

- Agregar y quitar productos de la lista de deseos
- Visualizar la wishlist con datos enriquecidos (nombre, precio, imagen)
- Indicar en el catálogo si un producto ya está guardado en la wishlist
- Mantener productos deshabilitados o sin stock en la lista, señalizándolos como no disponibles

Se evaluaron tres alternativas de ubicación para esta funcionalidad:

1. **Dentro del `user-profile-service`**, dado que la wishlist pertenece al usuario
2. **Dentro del `product-service`**, dado que referencia productos
3. **Como microservicio independiente** (`wishlist-service`)

---

## Decisión

Se opta por implementar la wishlist como un **microservicio independiente** (`wishlist-service`).

### Modelo de datos

Base de datos **relacional (PostgreSQL)** con una única tabla:

```sql
wishlist_items (
  user_id    UUID,
  product_id UUID,
  created_at TIMESTAMP,
  PRIMARY KEY (user_id, product_id)
)
```

La clave primaria compuesta garantiza unicidad sin lógica adicional y el lookup por `user_id` es O(1) por índice. No se replica ningún dato de productos: el servicio almacena únicamente IDs.

### Contrato de API

| Método   | Ruta                                    | Descripción                        |
|----------|-----------------------------------------|------------------------------------|
| `GET`    | `/wishlist/{userId}`                    | Devuelve lista de `productId`      |
| `POST`   | `/wishlist/{userId}/items`              | Agrega un producto a la wishlist   |
| `DELETE` | `/wishlist/{userId}/items/{productId}`  | Quita un producto de la wishlist   |

El servicio **nunca** se comunica con `product-service`. No conoce precios, nombres ni estado de stock.

### Estrategia para el indicador en el catálogo (inWishlist)

El frontend realiza **dos requests independientes** al cargar la sesión:

1. `GET /wishlist/{userId}` → obtiene todos los `productId` guardados
2. Requests normales de paginación al catálogo

El cruce para determinar si un producto está en la wishlist se resuelve **en el frontend**, comparando localmente los IDs obtenidos contra cada página del catálogo. Esto evita un request adicional por cada cambio de página.

### Estrategia para productos sin stock o deshabilitados

La wishlist **no elimina automáticamente** items cuando un producto cambia de estado. Al enriquecer los datos del catálogo, el frontend recibe el estado actual del producto desde `product-service` y renderiza el indicador correspondiente (`sin stock`, `no disponible`). Esto evita la necesidad de comunicación entre servicios ante eventos del catálogo.

---

## Consecuencias positivas

- **Responsabilidad única y bien delimitada:** el servicio gestiona exclusivamente la relación `usuario → productos guardados`, sin mezclar dominios
- **Ciclo de vida correcto:** la wishlist sigue al usuario, no al producto; si se elimina un usuario, se eliminan sus items; si se elimina un producto, la wishlist no se ve afectada estructuralmente
- **Sin acoplamiento entre servicios:** `wishlist-service` no depende de `product-service` ni de `user-profile-service` en tiempo de ejecución
- **Modelo de datos simple y eficiente:** la clave primaria compuesta garantiza unicidad e índice sin overhead adicional
- **Puerta abierta a evolución:** si en el futuro se requiere lógica adicional (notificaciones de bajada de precio, límite de items, etc.) el servicio puede extenderse sin impactar a otros

---

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| **Overhead operativo** de deployar y mantener un servicio adicional para solo 3 endpoints | Aceptado conscientemente; el servicio es stateless salvo por la DB, su operación es mínima |
| **Datos desactualizados** si un producto es eliminado permanentemente del catálogo | El frontend recibe el estado del producto desde `product-service` y lo señaliza; no se elimina el item automáticamente |
| **Dos requests al inicio de sesión** pueden agregar latencia percibida | El payload de IDs es liviano; el impacto es despreciable en condiciones normales |
| **Inconsistencia temporal** entre la wishlist y el estado real del catálogo | Aceptada como consistencia eventual; las historias de usuario no requieren consistencia inmediata en este punto |