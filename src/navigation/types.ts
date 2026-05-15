import { Listing } from '../features/products/types';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { email?: string } | undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  PublicProfile: { userProfileId: string };
};

export type WishlistStackParamList = {
  Wishlist: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
};

export type ProfileStackParamList = {
  Profile: undefined;
  Settings: undefined;
  EditProfile: undefined;
  EditAccount: undefined;
  PinAccessVerification: undefined;
  ConfigurePin: { password: string };
  SellerDashboard: undefined;
  SellerListings: undefined;
  SellerListingDetail: { listing: Listing };
  EditProduct: { listing: Listing };
  AddProduct: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  PublicProfile: { userProfileId: string };
};

export type CartStackParamList = {
  Cart: undefined;
  ProductDetail: { productId: string };
  Reviews: { productId: string };
  PublicProfile: { userProfileId: string };
};

export type AppTabParamList = {
  HomeStack: undefined;
  CartStack: undefined;
  WishlistStack: undefined;
  ProfileStack: undefined;
};
