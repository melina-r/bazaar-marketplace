# Commands Reference

All commands executed to initialize and set up the Expo managed project.

---

## 1. Initialize Expo project

```bash
npx create-expo-app@latest . --template blank-typescript
```

Creates the base managed Expo project with TypeScript. Generates `package.json`, `tsconfig.json`, `app.json`, `App.tsx`, `babel.config.js`, `assets/`, and installs base dependencies.

---

## 2. Install additional dependencies

```bash
npx expo install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context react-native-gesture-handler zustand firebase @react-native-async-storage/async-storage axios expo-secure-store
```

Uses `npx expo install` instead of plain `npm install` so Expo resolves versions compatible with the current SDK.

| Package | Purpose |
|---|---|
| `@react-navigation/native` | Core React Navigation |
| `@react-navigation/stack` | Stack navigator (Auth flow) |
| `@react-navigation/bottom-tabs` | Bottom tab navigator (App flow) |
| `react-native-screens` | Native screen optimization for React Navigation |
| `react-native-safe-area-context` | Safe area handling (notch, home bar) |
| `react-native-gesture-handler` | Required by React Navigation for gestures |
| `zustand` | Global state management |
| `firebase` | Firebase Auth (JWT) |
| `@react-native-async-storage/async-storage` | Firebase auth session persistence |
| `axios` | HTTP client for API Gateway calls |
| `expo-secure-store` | Secure local storage for sensitive data |

---

## 3. Type check

```bash
npx tsc --noEmit
```

Verifies TypeScript compiles with no errors. Run this after any significant change.
