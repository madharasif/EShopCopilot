import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { shopApi } from "./api";
import type { Product } from "./types";

export interface CartLine {
  product: Product;
  quantity: number;
}

interface ShopState {
  cart: CartLine[];
  counter: number;
}

const initialState: ShopState = { cart: [], counter: 0 };

const shopSlice = createSlice({
  name: "shop",
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<Product>) {
      const line = state.cart.find(({ product }) => product.id === action.payload.id);
      if (line) line.quantity += 1;
      else state.cart.push({ product: action.payload, quantity: 1 });
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.cart = state.cart.filter(({ product }) => product.id !== action.payload);
    },
    increaseQuantity(state, action: PayloadAction<number>) {
      const line = state.cart.find(({ product }) => product.id === action.payload);
      if (line) line.quantity += 1;
    },
    decreaseQuantity(state, action: PayloadAction<number>) {
      const line = state.cart.find(({ product }) => product.id === action.payload);
      if (!line) return;
      if (line.quantity <= 1) state.cart = state.cart.filter(({ product }) => product.id !== action.payload);
      else line.quantity -= 1;
    },
    clearCart(state) {
      state.cart = [];
    },
    incrementCounter(state) {
      state.counter += 1;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  clearCart,
  incrementCounter,
} = shopSlice.actions;

export const store = configureStore({
  reducer: {
    shop: shopSlice.reducer,
    [shopApi.reducerPath]: shopApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(shopApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
