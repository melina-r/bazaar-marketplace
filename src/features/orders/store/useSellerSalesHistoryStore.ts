import { create } from 'zustand';
import { FulfillmentDetail, FulfillmentSummary, ListMyFulfillmentsParams } from '../types';
import {
  getFulfillmentById,
  listMyFulfillments,
  prepareFulfillment,
  shipFulfillment,
} from '../services/fullfillmentService';

interface FulfillmentState {
  fulfillments: FulfillmentSummary[];
  currentFulfillment: FulfillmentDetail | null;
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  lastFetchedAt: number | null;
  lastFetchKey: string | null;

  totalOrders: number;
  pendingOrders: number;
  revenue: number;

  fetchFulfillments: (params: ListMyFulfillmentsParams, options?: { force?: boolean }) => Promise<void>;

  fetchFulfillmentById: (id: number) => Promise<void>;

  // Avanza CONFIRMED -> PREPARING
  prepare: (id: number) => Promise<void>;
  // Avanza PREPARING -> SHIPPED (tracking opcional)
  ship: (id: number, trackingCode?: string | null) => Promise<void>;

  clearFulfillments: () => void;
}

const FULFILLMENTS_TTL_MS = 30_000;

export const useFulfillmentStore = create<FulfillmentState>((set) => ({
  fulfillments: [],
  currentFulfillment: null,
  isLoading: false,
  isUpdating: false,
  error: null,
  page: 1,
  hasMore: true,
  lastFetchedAt: null,
  lastFetchKey: null,
  totalOrders: 0,
  pendingOrders: 0,
  revenue: 0,

  fetchFulfillments: async (params, options) => {
    const key = JSON.stringify(params ?? {});
    const now = Date.now();
    const state = useFulfillmentStore.getState();
    if (
      !options?.force &&
      state.lastFetchedAt !== null &&
      state.lastFetchKey === key &&
      now - state.lastFetchedAt < FULFILLMENTS_TTL_MS
    ) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await listMyFulfillments(params);
      const data = response.data;

      set({
        fulfillments: data,
        page: response.pagination.page,
        hasMore: response.pagination.hasMore,
        isLoading: false,
        lastFetchedAt: Date.now(),
        lastFetchKey: key,
        totalOrders: data.filter((f) => f.status !== 'REJECTED').length,
        pendingOrders: data.filter((f) => f.status === 'CONFIRMED').length,
        revenue: data
          .filter((f) => ['PREPARING', 'SHIPPED', 'DELIVERED'].includes(f.status))
          .reduce((sum, f) => sum + Number(f.totalAmount), 0),
      });
    } catch (err: any) {
      set({ 
        error: err?.message || 'Error al cargar los fulfillments', 
        isLoading: false, 
        fulfillments: [] 
      });
    }
  },

  fetchFulfillmentById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await getFulfillmentById(id);
      set({ currentFulfillment: response, isLoading: false });
    } catch (err: any) {
      set({ 
        error: err?.message || 'Error al cargar el detalle del fulfillment', 
        isLoading: false 
      });
    }
  },

  prepare: async (id) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await prepareFulfillment(id);
      set({ currentFulfillment: updated, isUpdating: false });
    } catch (err: any) {
      set({ isUpdating: false, error: err?.message || 'No se pudo actualizar el estado' });
      throw err;
    }
  },

  ship: async (id, trackingCode) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await shipFulfillment(id, trackingCode);
      set({ currentFulfillment: updated, isUpdating: false });
    } catch (err: any) {
      set({ isUpdating: false, error: err?.message || 'No se pudo actualizar el estado' });
      throw err;
    }
  },

  clearFulfillments: () => set({ fulfillments: [], page: 1, hasMore: true, error: null }),
}));