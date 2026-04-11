import { create } from 'zustand';

// Dummy auth — replace with Firebase implementation below when ready

interface AuthStore {
  user: { uid: string; email: string } | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  loading: false,

  login: async (email: string, _password: string) => {
    set({ user: { uid: 'dummy-uid', email }, token: 'dummy-token' });
  },

  logout: async () => {
    set({ user: null, token: null });
  },

  initialize: () => {
    // No-op for dummy auth — starts unauthenticated
    return () => {};
  },
}));

// Firebase implementation 

// import { create } from 'zustand';
// import { onAuthStateChanged, signOut, User } from 'firebase/auth';
// import { auth } from '../lib/firebase';
//
// interface AuthStore {
//   user: User | null;
//   token: string | null;
//   loading: boolean;
//   logout: () => Promise<void>;
//   initialize: () => () => void;
// }
//
// export const useAuthStore = create<AuthStore>((set) => ({
//   user: null,
//   token: null,
//   loading: true,
//
//   logout: async () => {
//     await signOut(auth);
//     set({ user: null, token: null });
//   },
//
//   initialize: () => {
//     const unsubscribe = onAuthStateChanged(auth, async (user) => {
//       if (user) {
//         const token = await user.getIdToken();
//         set({ user, token, loading: false });
//       } else {
//         set({ user: null, token: null, loading: false });
//       }
//     });
//     return unsubscribe;
//   },
// }));
