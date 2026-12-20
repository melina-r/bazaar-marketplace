import { create } from 'zustand';
import { listMyOrders, getOrderById, getOrderHistory } from '../services/orderService'; // Ajusta la ruta de tus servicios
import { confirmFulfillmentDelivery } from '../services/fullfillmentService';
import { OrderSummary, OrderDetail, ListMyOrdersParams, OrderHistoryEvent } from '../types';

interface OrderState {
  orders: OrderSummary[];
  currentOrder: OrderDetail | null;
  history: OrderHistoryEvent[];
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  lastFetchedAt: number | null;
  lastFetchKey: string | null;

  fetchOrders: (params: ListMyOrdersParams, options?: { force?: boolean }) => Promise<void>;
  fetchOrderById: (orderId: number) => Promise<void>;
  fetchOrderHistory: (orderId: number) => Promise<void>;
  // El comprador confirma la entrega de un fulfillment (envío de un vendedor)
  confirmDelivery: (fulfillmentId: number, orderId: number) => Promise<void>;
  clearCurrentOrder: () => void;
}

const ORDERS_TTL_MS = 30_000;

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  currentOrder: null,
  history: [],
  isLoading: false,
  isUpdating: false,
  error: null,
  page: 1,
  hasMore: true,
  lastFetchedAt: null,
  lastFetchKey: null,

  fetchOrders: async (params, options) => {
    const key = JSON.stringify(params ?? {});
    const now = Date.now();
    if (
      !options?.force &&
      get().lastFetchedAt !== null &&
      get().lastFetchKey === key &&
      now - get().lastFetchedAt! < ORDERS_TTL_MS
    ) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await listMyOrders(params);
      set({
        orders: response.data,
        page: response.pagination.page,
        hasMore: response.pagination.hasMore,
        isLoading: false,
        lastFetchedAt: Date.now(),
        lastFetchKey: key,
      });
    } catch (err: any) {
      set({
        error: err?.message || 'Error al cargar el historial de compras',
        isLoading: false,
        orders: [],
      });
    }
  },

  fetchOrderById: async (orderId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await getOrderById(orderId);
      set({ currentOrder: response, isLoading: false });
    } catch (err: any) {
      set({
        error: err?.message || 'Error al cargar el detalle de la compra',
        isLoading: false,
      });
    }
  },

  fetchOrderHistory: async (orderId) => {
    try {
      const response = await getOrderHistory(orderId);
      set({ history: response.events });
    } catch {
      // El historial es complementario: si falla no rompemos el detalle.
      set({ history: [] });
    }
  },

  confirmDelivery: async (fulfillmentId, orderId) => {
    set({ isUpdating: true, error: null });
    try {
      await confirmFulfillmentDelivery(fulfillmentId);
      // Refrescamos la orden y su historial para reflejar el nuevo estado.
      await get().fetchOrderById(orderId);
      await get().fetchOrderHistory(orderId);
      set({ isUpdating: false });
    } catch (err: any) {
      set({ isUpdating: false, error: err?.message || 'No se pudo confirmar la entrega' });
      throw err;
    }
  },

  clearCurrentOrder: () => set({ currentOrder: null, history: [] }),
}));