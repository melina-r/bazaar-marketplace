# bazaar-mobile-app

Bazaar es una aplicación mobile de marketplace que permite a usuarios comprar y vender productos, gestionar pedidos, reseñas y notificaciones.

## Stack

- **React Native + Expo** (SDK 54)
- **Firebase** — autenticación
- **Zustand** — estado global
- **React Navigation** — navegación por tabs y stack
- **Axios** — HTTP
- **Zod + React Hook Form** — validación de formularios

## Funcionalidades

- `auth` — registro e inicio de sesión
- `products` — listado y detalle de productos
- `cart` — carrito de compras
- `checkout` — flujo de pago
- `orders` — historial y seguimiento de pedidos
- `seller` — panel del vendedor
- `reviews` — reseñas de productos
- `wishlist` — lista de favoritos
- `notifications` — notificaciones push
- `onboarding` — flujo de bienvenida

## Estructura

El proyecto sigue una arquitectura por features. Ver [docs/STRUCTURE.md](docs/STRUCTURE.md) para la guía completa.

```
src/
├── features/     # lógica y UI por dominio (products, cart, orders, ...)
├── shared/       # componentes, hooks y utils reutilizables
├── navigation/   # navegadores y tipos de rutas
├── screens/      # pantallas (solo composición, sin lógica)
├── store/        # stores Zustand globales (auth, orders)
├── services/     # instancia axios y llamadas HTTP base
├── contexts/     # contextos app-wide (tema)
└── styles/       # tokens de diseño (colores, tipografía, espaciado)
```

## Documentación de diseño

- [Documento de diseño](https://htmlpreview.github.io/?https://github.com/2026-1c-grupo18/bazaar-mobile-app/blob/main/docs/bazaar_design_doc_print.html)

## Documentación interna

- [Arquitectura y decisiones (ADR)](docs/ADR.md)
- [Estructura de carpetas](docs/STRUCTURE.md)
- [Autenticación](docs/AUTHENTICATION.md)
- [Estado global](docs/STATE_MANAGEMENT.md)

## Requisitos

- [Node.js](https://nodejs.org/)
- [Expo Go](https://expo.dev/go) instalado en el celular

## Instalación

```bash
nvm use
npm install
cp .env.example .env  # completar con los valores del equipo
```

## Correr la app

### Estándar (mismo wifi que el celular)

```bash
npm start
```

Escanear el QR con Expo Go.

### Limpiar caché (ante problemas inesperados del bundler)

```bash
npm run start-no-cache
```

Limpia la caché de Metro antes de iniciar. Útil cuando se modifica `app.config.js`, se agrega un módulo nativo, o aparecen bugs que persisten entre reinicios.

### Tunnel (WSL en Windows o red diferente al celular)

```bash
npm run tunnel
```

> **Nota:** El modo tunnel requiere una cuenta de Expo en la máquina que levanta el servidor. Crear una en [expo.dev](https://expo.dev) y ejecutar `npx expo login` antes de iniciar.
> Quienes solo prueban la app solo necesitan Expo Go — sin cuenta.

## Contribución

### Estrategia de ramas

- **`main`** — rama de producción. Todo push dispara el workflow de CI que compila el APK via EAS Build. Por tener cantidad limitada de builds, los merges a `main` están restringidos.
- **`development`** — rama de trabajo habitual. Todo el desarrollo del día a día se hace acá.
- Ramas de feature: `feature/<nombre>`, `fix/<nombre>`, `chore/<nombre>` apuntando a `development`.

### Flujo

1. Trabajar en una rama desde `development`.
2. Abrir PR hacia `development`.
3. En cada checkpoint del proyecto, `development` se migra a `main` para generar el build del APK.
