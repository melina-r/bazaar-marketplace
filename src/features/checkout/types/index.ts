
import { CartItem } from '../../cart/types';

export type CreateCheckoutRequest = {
    shippingAddress: string;
};

export type CreateCheckoutResponse = {
    orderId: number;
    paymentLink: string;
};

export type CartItemWithSeller = CartItem & {
    sellerName?: string;
    seller?: string;
    sellerId?: string;
    vendor?: string;
};

export type SellerGroup = {
    sellerKey: string;
    sellerLabel: string;
    items: CartItemWithSeller[];
};

export type AddressSuggestion = {
    properties: {
        street?: string;
        name?: string;
        housenumber?: string;
        city?: string;
        state?: string;
        postcode?: string;
    };
};
