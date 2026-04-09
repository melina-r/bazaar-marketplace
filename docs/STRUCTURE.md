# Project Structure Guide

This guide defines the standardized folder structure for this React Native + Expo project.
Follow these conventions to keep the codebase consistent and easy to navigate.

---

## Full Structure

```
src/
├── navigation/
│   ├── RootNavigator.tsx
│   ├── AuthNavigator.tsx
│   ├── AppNavigator.tsx
│   ├── types.ts
│   └── index.ts
│
├── screens/
│   ├── LoginScreen.tsx
│   ├── HomeScreen.tsx
│   ├── ProfileScreen.tsx
│   └── index.ts
│
├── features/
│   └── [feature]/
│       ├── components/
│       ├── hooks/
│       ├── context/
│       ├── services/
│       ├── store/
│       └── types/
│
├── shared/
│   ├── components/
│   ├── hooks/
│   └── utils/
│
├── store/
│   ├── useAuthStore.ts
│   └── useOrdersStore.ts
│
├── contexts/
│   └── ThemeContext.tsx
│
├── services/
│   ├── api.ts
│   ├── user.ts
│   └── index.ts
│
└── styles/
    └── theme.ts
```

---

## `navigation/`

Holds everything related to screen flow. No screen should know about another screen directly — all transitions go through the navigator.

### Files

| File | Purpose |
|---|---|
| `RootNavigator.tsx` | Entry point. Decides whether to show the auth flow or the main app based on login state |
| `AuthNavigator.tsx` | Stack navigator for unauthenticated screens (Login, Register) |
| `AppNavigator.tsx` | Bottom tab navigator + nested stacks for authenticated users |
| `types.ts` | TypeScript types for all route names and their params |
| `index.ts` | Re-exports for cleaner imports |

### Rules
- Every screen must be declared in one navigator. No screen should be left out.
- Never pass navigation callbacks as props between screens. Use `navigation.navigate()` instead.
- Nested navigators (a stack inside a tab) go in `AppNavigator.tsx`.

### Example — `types.ts`
```ts
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  ProductDetail: { productId: string };
  Profile: undefined;
  Settings: undefined;
};
```

### Example — `RootNavigator.tsx`
```tsx
import { NavigationContainer } from '@react-navigation/native';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { useAuthStore } from '../store/useAuthStore';

export const RootNavigator = () => {
  const user = useAuthStore((state) => state.user);

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};
```

### Example — `AppNavigator.tsx`
```tsx
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { HomeScreen } from '../screens/HomeScreen';
import { ProductDetailScreen } from '../screens/ProductDetailScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const HomeStack = createStackNavigator();

const HomeStackNavigator = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={HomeScreen} />
    <HomeStack.Screen name="ProductDetail" component={ProductDetailScreen} />
  </HomeStack.Navigator>
);

export const AppNavigator = () => (
  <Tab.Navigator screenOptions={{ headerShown: false }}>
    <Tab.Screen name="HomeTab" component={HomeStackNavigator} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);
```

---

## `screens/`

One file per screen. Screens are thin — they only compose components and call navigation. No business logic, no API calls, no complex state here.

### Rules
- A screen receives `navigation` and `route` from React Navigation as props.
- Data fetching and logic go in a hook inside the relevant feature, then imported here.
- Styles specific to the screen layout can live in the same file.

### Example — `ProductDetailScreen.tsx`
```tsx
import { View, Text, StyleSheet } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { AppStackParamList } from '../navigation/types';
import { useProduct } from '../features/products/hooks/useProduct';
import { ProductCard } from '../features/products/components/ProductCard';

type Props = StackScreenProps<AppStackParamList, 'ProductDetail'>;

export const ProductDetailScreen = ({ route }: Props) => {
  const { productId } = route.params;
  const { product, loading } = useProduct(productId);

  if (loading) return <Text>Loading...</Text>;

  return (
    <View style={styles.container}>
      <ProductCard product={product} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
});
```

---

## `features/`

Each subfolder represents a domain of the app (e.g. `products`, `cart`, `auth`). A feature is self-contained — it has its own components, hooks, context, and services. Nothing outside the feature folder depends on its internals directly.

### Structure per feature
```
features/
└── products/
    ├── components/       # UI specific to this feature
    │   ├── ProductCard.tsx
    │   └── index.ts
    ├── hooks/            # Logic and state for this feature
    │   └── useProduct.ts
    ├── context/          # Context if state needs to be shared within the feature
    │   └── CartContext.tsx
    ├── services/         # API calls for this feature
    │   └── products.ts
    ├── store/            # Zustand store if feature has cross-screen state
    │   └── useCartStore.ts
    └── types/            # TypeScript types for this feature's domain
        └── index.ts
```

### Rules
- If a component is only used by one feature, it lives inside that feature's `components/`.
- If it's used by more than one feature, move it to `shared/components/`.
- Never import from one feature into another feature directly. Use `shared/` or `contexts/` as the bridge.

### Example — `features/products/hooks/useProduct.ts`
```ts
import { useState, useEffect } from 'react';
import { getProductById } from '../services/products';
import { Product } from '../types';

export const useProduct = (id: string) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProductById(id)
      .then(setProduct)
      .finally(() => setLoading(false));
  }, [id]);

  return { product, loading };
};
```

### Example — `features/products/services/products.ts`
```ts
import { api } from '../../../services/api';
import { Product } from '../types';

export const getProductById = async (id: string): Promise<Product> => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};
```

### Example — `features/products/components/ProductCard.tsx`
```tsx
import { View, Text, StyleSheet } from 'react-native';
import { Product } from '../types';

interface Props {
  product: Product;
}

export const ProductCard = ({ product }: Props) => (
  <View style={styles.card}>
    <Text style={styles.name}>{product.name}</Text>
    <Text style={styles.price}>${product.price}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: { padding: 12, borderRadius: 8, backgroundColor: '#fff' },
  name: { fontSize: 16, fontWeight: 'bold' },
  price: { fontSize: 14, color: '#666' },
});
```

---

## `shared/`

Generic, reusable code that is not tied to any feature. If something is used in two or more features, it belongs here.

### Subfolders

| Folder | Purpose |
|---|---|
| `components/` | Generic UI elements: Button, Input, Modal, Card, LoadingSpinner |
| `hooks/` | Generic utility hooks: `useDebounce`, `useToggle`, `useAsync` |
| `utils/` | Pure functions with no side effects: `formatPrice`, `formatDate`, `capitalize` |

### Example — `shared/components/Button.tsx`
```tsx
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export const Button = ({ label, onPress, disabled }: Props) => (
  <TouchableOpacity
    style={[styles.button, disabled && styles.disabled]}
    onPress={onPress}
    disabled={disabled}
  >
    <Text style={styles.label}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: { backgroundColor: '#000', padding: 14, borderRadius: 8, alignItems: 'center' },
  disabled: { backgroundColor: '#999' },
  label: { color: '#fff', fontWeight: 'bold' },
});
```

### Example — `shared/hooks/useDebounce.ts`
```ts
import { useState, useEffect } from 'react';

export const useDebounce = <T>(value: T, delay: number): T => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
```

### Example — `shared/utils/formatPrice.ts`
```ts
export const formatPrice = (amount: number, currency = 'USD'): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
```

---

## `store/`

Cross-feature Zustand stores that are shared across unrelated parts of the app. Stores tied to a single feature live in `features/[feature]/store/` instead.

### Files

| File | Purpose |
|---|---|
| `useAuthStore.ts` | Current user, token, login/logout actions |
| `useOrdersStore.ts` | Order history, active order status |

See the [State Management Guide](./STATE_MANAGEMENT.md) for store structure rules and usage examples.

---

## `contexts/`

Values that are app-wide, change rarely, and are injected via the React tree (theme, language). Do not put business state here.

### Rules
- Only put context here if it is consumed by two or more unrelated features and changes rarely.
- Keep each context in its own file.
- **Auth state goes in Zustand (`useAuthStore`), not here.**

### Example — `contexts/ThemeContext.tsx`
```tsx
import { createContext, useContext, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>('light');
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
};
```

---

## `services/`

Root-level services handle the HTTP layer: the base API instance and any calls not tied to a specific feature. Feature-specific API calls live inside their own `features/[feature]/services/` folder.

### Files

| File | Purpose |
|---|---|
| `api.ts` | Base axios instance with base URL, headers, and interceptors |
| `user.ts` | API calls for the user entity (profile, update, delete) |
| `index.ts` | Re-exports |

### Example — `services/api.ts`
```ts
import axios from 'axios';
import Constants from 'expo-constants';

export const api = axios.create({
  baseURL: Constants.expoConfig?.extra?.apiUrl,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token to every request
api.interceptors.request.use((config) => {
  const token = getStoredToken(); // your token retrieval logic
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

---

## `styles/`

Only design tokens and global theme values. No components, no logic.

### Example — `styles/theme.ts`
```ts
export const COLORS = {
  primary: '#1A1A2E',
  secondary: '#E94560',
  background: '#F5F5F5',
  surface: '#FFFFFF',
  textPrimary: '#1A1A2E',
  textSecondary: '#666666',
  error: '#D32F2F',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const FONT_SIZE = {
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const FONT_FAMILY = {
  regular: 'Inter_400Regular',
  bold: 'Inter_700Bold',
};
```

---

## Quick Reference — Where does X go?

| What you're building | Where it goes |
|---|---|
| A screen users navigate to | `screens/` |
| Navigation between screens | `navigation/` |
| A button/input used everywhere | `shared/components/` |
| A card only used in one feature | `features/[feature]/components/` |
| Fetching data for a screen | `features/[feature]/hooks/` |
| An API call | `features/[feature]/services/` or `services/` |
| Auth/theme state | `useAuthStore` in `store/` / `ThemeContext` in `contexts/` |
| Cross-screen Zustand state (cart, orders, filters) | `features/[feature]/store/` or `store/` if cross-feature |
| State shared within one feature via context | `features/[feature]/context/` |
| Utility function (format, parse) | `shared/utils/` |
| Colors, spacing, fonts | `styles/theme.ts` |
| TypeScript types for a feature | `features/[feature]/types/` |
| TypeScript types for navigation | `navigation/types.ts` |
