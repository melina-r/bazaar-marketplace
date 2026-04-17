# ADR — Mobile App Architecture Decisions

**Project:** Bazaar Mobile App
**Date:** 2026-04-09
**Status:** Decided

---

## Context

Bazaar is a marketplace mobile app where users can buy and sell items. This document records the architectural decisions made for the Expo environment setup before starting development. The app is part of a microservice architecture where this repository handles only the mobile frontend.

---

## Decisions

### 1. Language — TypeScript

TypeScript was chosen over plain JavaScript. It catches type errors at compile time, improves IDE support, and is the standard for serious React Native projects. All files in this project use `.tsx` / `.ts` extensions.

---

### 2. Expo Workflow — Managed

The managed workflow was chosen over bare or development build. Expo handles all native code invisibly — there are no `android/` or `ios/` folders to maintain. All expected native needs for a marketplace (camera, image picker, location, notifications) are covered by Expo's supported library set. If a native library outside that set becomes necessary in the future, migrating to a development build is straightforward and non-destructive.

---

### 3. Routing — React Navigation

React Navigation was chosen over Expo Router. The navigation structure is defined explicitly in code (`src/navigation/`) using stack and bottom tab navigators. This gives more control over transitions and nested navigation, and has a larger community with more available resources. Every screen must be declared in a navigator — no screen should be left undeclared.

---

### 4. State Management — Zustand + React Context

**Zustand** is used for global state that is shared across unrelated screens, persists during navigation, or can be mutated from multiple places. Each domain has its own store (`useAuthStore`, `useCartStore`, `useOrdersStore`, `useFiltersStore`). Components subscribe only to the slice they need to avoid unnecessary re-renders.

**React Context** is kept only for app-wide values that change rarely: theme and language. Auth state specifically lives in Zustand, not Context, because it is read frequently across many components.

**`useState`** is used for local UI state that only one component needs: modal flags, form inputs, loading states for a single action.

React Context alone was discarded because it causes full re-renders on any state change, forces nested providers for each domain, and does not scale well for a marketplace with multiple independent state domains.

---

### 5. Styling — StyleSheet API + `theme.ts`

React Native's built-in `StyleSheet` API was chosen over NativeWind or a component library. This gives full visual freedom with no library constraints — important for a marketplace that requires custom UI. A central `src/styles/theme.ts` file holds all design tokens (colors, spacing, font sizes, font families) and is imported wherever styles are defined.

Component libraries (Gluestack, Tamagui) were discarded because they limit customization beyond what the library allows. NativeWind was discarded because the team has no prior Tailwind experience and it adds friction without clear benefit.

---

### 6. Platforms — Android + iOS

Android is the primary target platform. iOS is included for full support and occasional development testing via Expo Go QR scanning. Both platforms require their own configuration blocks in `app.config.js`. Style differences between platforms (mainly shadows and safe areas) are handled by always writing both `elevation` (Android) and `shadow*` props (iOS), and by using `react-native-safe-area-context`.

---

### 7. API Entry Point — API Gateway

The mobile app communicates with a single API Gateway URL. The gateway handles routing to the correct internal microservice. This means the app has one base URL regardless of how many microservices exist on the backend. Auth token validation happens at the gateway level, not per service. If internal service URLs change, the mobile app is unaffected.

Calling microservices directly was discarded because it would require managing multiple base URLs, validating tokens in every service, and multiplying environment configuration by the number of services.

---

### 8. Authentication — Firebase Auth (JWT, Google planned)

Firebase Auth was chosen to handle authentication. Initially only email/password login is supported, which Firebase Auth manages and issues as a JWT automatically — including token refresh, without manual handling. Google Sign-In will be added later by enabling it in the Firebase console with minimal code changes, since the token flow remains identical.

The API Gateway validates incoming Firebase JWTs on every request. The backend team must configure Firebase Admin SDK on the gateway side for this validation.

Firebase tokens are managed internally by the Firebase SDK. `expo-secure-store` is used for any other sensitive data stored locally on the device. `AsyncStorage` is not used for sensitive data.

---

### 9. Environment Management — Expo `EXPO_PUBLIC_*` + `.env` files

Environment-specific values (API Gateway URL, Firebase config) are stored in `.env` files using Expo's built-in `EXPO_PUBLIC_*` prefix convention, which makes them available via `process.env` without extra libraries. Separate `.env` files exist per environment: `.env.development`, `.env.staging`, `.env.production`.

`.env` files are never committed to git. Only `.env.example` with empty values is committed as documentation for the team. Real values are shared through a secure channel.

---

## Summary

| Decision | Chosen |
|---|---|
| Language | TypeScript |
| Expo Workflow | Managed |
| Routing | React Navigation |
| Global state | Zustand |
| App-wide context | React Context (theme, language only) |
| Local state | `useState` |
| Styling | StyleSheet + `theme.ts` |
| Platforms | Android + iOS |
| API entry point | API Gateway |
| Authentication | Firebase Auth (JWT now, Google later) |
| Environment management | Expo `EXPO_PUBLIC_*` + `.env` files |
