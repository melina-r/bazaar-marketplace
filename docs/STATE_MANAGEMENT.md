# State Management Guide

This project uses **Zustand** for global state and **React `useState`** for local state.
This guide explains what each is for, why we chose Zustand over React Context, and how to use both correctly.

---

## The Core Rule

> If only one component needs the data, use `useState`.
> If multiple unrelated components need the same data, use Zustand.

Everything else in this guide is a consequence of that rule.

---

## Why Zustand over React Context

React Context is not a state manager — it is a dependency injector. It was designed to avoid prop drilling, not to manage complex application state. When you use it as a state manager in a large app, you hit these problems:

**1. Re-render problem**
Every component that consumes a Context re-renders when *any* value in that context changes, even if the component only uses one field.

```tsx
// Every component using AuthContext re-renders when ANYTHING in it changes
const { user } = useContext(AuthContext); // also re-renders when `loading` changes
```

Zustand only re-renders the component when the specific piece of state it subscribes to changes.

**2. Provider nesting**
A marketplace app needs many contexts: auth, cart, orders, filters, notifications...
Context forces you to nest all of them, which becomes unreadable fast:

```tsx
// Context approach — this grows with every new domain
<AuthProvider>
  <CartProvider>
    <OrdersProvider>
      <FiltersProvider>
        <NotificationsProvider>
          <App />
        </NotificationsProvider>
      </FiltersProvider>
    </OrdersProvider>
  </CartProvider>
</AuthProvider>
```

With Zustand there are no providers. Stores are imported directly where needed.

**3. Actions mixed with state**
Context separates state (the value) from actions (the functions that change it) into different layers. Zustand keeps state and actions in the same store, which is easier to reason about.

---

## What Zustand is for

Use Zustand for state that is:

- **Shared across unrelated screens** — the cart needs to be accessible from the product list, the product detail, the header, and the checkout screen. None of these are parent/child related.
- **Persisted during navigation** — when you navigate away and come back, the state should still be there.
- **Mutated from many places** — adding to cart can happen from a product card, a product detail screen, or a recommendations banner.

### Stores this project should have

| Store | What it holds |
|---|---|
| `useAuthStore` | Current user, token, login/logout actions |
| `useCartStore` | Cart items, add/remove/clear actions, total |
| `useOrdersStore` | Order history, active order status |
| `useFiltersStore` | Search query, category filters, sort order |

---

## What `useState` is for

Use `useState` for state that is:

- **Local to one component** — a modal open/close flag, a form input value, a toggle
- **Not needed anywhere else** — if no other component ever needs to read it, keep it local
- **Temporary UI state** — loading spinners, error messages for a single form, hover states

### Examples of correct `useState` usage

```tsx
// A modal that only this screen controls
const [isModalOpen, setIsModalOpen] = useState(false);

// A form field value
const [email, setEmail] = useState('');

// A loading state for a single button action
const [submitting, setSubmitting] = useState(false);
```

---

## How to structure a Zustand store

Each store lives in `features/[feature]/store/` or at `src/store/` if it is truly cross-feature.
Keep one store per domain. Never create one giant store for everything.

### Template

```ts
import { create } from 'zustand';

// 1. Define the shape of your state and actions in one interface
interface CartStore {
  // State
  items: CartItem[];
  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

// 2. Create the store
export const useCartStore = create<CartStore>((set, get) => ({
  // Initial state
  items: [],

  // Actions — always use set() to update state, never mutate directly
  addItem: (item) => {
    const existing = get().items.find((i) => i.id === item.id);
    if (existing) {
      set((state) => ({
        items: state.items.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        ),
      }));
    } else {
      set((state) => ({ items: [...state.items, { ...item, quantity: 1 }] }));
    }
  },

  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((i) => i.id !== id) })),

  clearCart: () => set({ items: [] }),
}));
```

### Using the store in a component

```tsx
// Subscribe only to what you need — this component only re-renders when `items` changes
const items = useCartStore((state) => state.items);
const addItem = useCartStore((state) => state.addItem);

// NOT this — subscribes to the entire store and re-renders on any change
const store = useCartStore();
```

---

## Dos and Don'ts

### Zustand

| Do | Don't |
|---|---|
| Create one store per domain (cart, auth, orders) | Create one store for the whole app |
| Keep actions inside the store | Write state mutation logic inside components |
| Subscribe only to the slice you need: `useCartStore(s => s.items)` | Subscribe to the full store: `useCartStore()` |
| Put cross-screen, persistent state in Zustand | Put local UI state (modal open, input value) in Zustand |
| Name stores clearly: `useCartStore`, `useAuthStore` | Name stores generically: `useStore`, `useGlobalStore` |
| Keep stores in `features/[feature]/store/` | Scatter store files across unrelated folders |

### `useState`

| Do | Don't |
|---|---|
| Use it for local UI state (modals, form inputs, toggles) | Use it for data that two unrelated screens need |
| Keep it in the component that owns the UI | Lift state up through many layers of props to share it |
| Use it for temporary loading/error states of a single action | Use it to cache API responses across navigation |

---

## Grey area — when to choose

If you are unsure, ask yourself these questions in order:

1. **Does more than one screen need this data?**
   - No → `useState`
   - Yes → Zustand

2. **Does this data need to survive navigation (going back and forward)?**
   - No → `useState`
   - Yes → Zustand

3. **Can multiple unrelated components trigger changes to this data?**
   - No → `useState`
   - Yes → Zustand

4. **Is this just a UI flag (open/closed, visible/hidden)?**
   - Yes → always `useState`, even if the component is large

---

## What to keep in React Context

Context is not completely removed from this project. Use it only for values that:
- Are app-wide
- Change rarely
- Do not cause performance issues if they trigger re-renders (because they barely change)

| Context | Why Context and not Zustand |
|---|---|
| `ThemeContext` | Changes once (light/dark toggle), consumed everywhere |
| `LanguageContext` | Same — rarely changes, needs to wrap the whole tree |

Auth state specifically goes in **Zustand** (`useAuthStore`), not Context, because the token and user object are read frequently across many components and features.
