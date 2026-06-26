import { SalesOrderStatus } from './constants';
import { PaymentStatus } from '../orders/constants';

export type SalesOrderItem = {
  id: string;
  productId?: string;
  productName: string;
  variant?: string;
  quantity: number;
  price: number;
  imageUri?: string;
  // Buyer-side: which seller this item belongs to (an order may span several sellers).
  sellerId?: string;
  sellerName?: string;
};

export type SalesOrderBuyer = {
  fullName: string;
  addressLines: string[];
  email: string;
};

export type SalesOrderSummary = {
  subtotal: number;
  itemCount: number;
  shipping: number;
  shippingLabel: string;
  tax: number;
  grandTotal: number;
  paymentMethod: string;
};

export type SalesOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  productName: string;
  price: number;
  imageUri?: string;
  timestamp: string;
  orderDate: string;
  status: SalesOrderStatus;
  buyer: SalesOrderBuyer;
  items: SalesOrderItem[];
  summary: SalesOrderSummary;
  // Buyer-side fields (optional; unused by the seller screens).
  paymentStatus?: PaymentStatus;
  sellerName?: string;
  sellerId?: string;
};
