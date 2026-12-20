import { NavigatorScreenParams } from '@react-navigation/native';
import { Listing } from '../features/products/types';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { email?: string } | undefined;
};

// ── Buyer-side stacks ─────────────────────────

export type HomeStackParamList = {
  Home: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  SellerReviews: { sellerId: string };
  SellerProducts: { sellerId: string };
  PublicProfile: { userProfileId: string };
};

export type WishlistStackParamList = {
  Wishlist: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  SellerReviews: { sellerId: string };
  SellerProducts: { sellerId: string };
  PublicProfile: { userProfileId: string };
};

export type OrdersStackParamList = {
  PurchaseHistory: undefined;
  BuyerOrderDetail: { orderId: number };
};

export type CartStackParamList = {
  Cart: undefined;
  Checkout: undefined;
  CheckoutSuccess: { orderId?: number } | undefined;
  CheckoutFailure: { orderId?: number } | undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  SellerReviews: { sellerId: string };
  SellerProducts: { sellerId: string };
  PublicProfile: { userProfileId: string };
};

// ── Seller-side stacks ────────────────────────

export type ListingsStackParamList = {
  SellerListings: undefined;
  SellerListingDetail: { listing: Listing };
  EditProduct: { listing: Listing };
};

export type SalesStackParamList = {
  SellerSalesHistory: undefined;
  SellerOrderDetail: { orderId: number };
};

// ── Shared ────────────────────────────────────

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  EditAccount: undefined;
  ChangeEmail: undefined;
  ChangePassword: undefined;
  PinAccessVerification: undefined;
  ConfigurePin: { password: string };
};

// ── Tab navigators (one per app mode) ─────────

export type BuyerTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined;
  WishlistTab: NavigatorScreenParams<WishlistStackParamList> | undefined;
  CartTab: undefined;
  OrdersTab: NavigatorScreenParams<OrdersStackParamList> | undefined;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type SellerTabParamList = {
  DashboardTab: undefined;
  ListingsTab: NavigatorScreenParams<ListingsStackParamList> | undefined;
  PublishTab: undefined;
  SalesTab: NavigatorScreenParams<SalesStackParamList> | undefined;
  /** Distinct from buyer ProfileTab so mode switches don't restore the profile tab index. */
  AccountTab: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

// ── Root stack (tabs + global modals) ─────────

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<BuyerTabParamList> | undefined;
  CartFlow: NavigatorScreenParams<CartStackParamList> | undefined;
  AddProduct: undefined;
  PublicProfile: { userProfileId: string };
};
