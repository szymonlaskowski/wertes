"use client";

import { createContext, type ReactNode, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  addCartLine,
  applyCoupon,
  type Cart,
  type CartLine,
  type CartResponse,
  changeCartItemQuantity,
  readCart,
  removeCartItem,
  removeCoupon,
  selectShippingCountry,
  selectShippingRate,
} from "@/lib/cart";
import { type OrderRequest, placeOrder, type PlaceOrderResult } from "@/lib/checkout";
import { CONNECTION_ERROR } from "@/lib/connection-error";

const CART_TOKEN_KEY = "wertes-cart-token";

type CartContextValue = {
  cart: Cart | null;
  isLoadingStoredCart: boolean;
  isOpen: boolean;
  isUpdating: boolean;
  errorMessage: string | null;
  openCart: () => void;
  closeCart: () => void;
  addLine: (line: CartLine) => Promise<CartResponse>;
  changeQuantity: (key: string, quantity: number) => Promise<boolean>;
  removeItem: (key: string) => Promise<boolean>;
  chooseShippingRate: (packageId: number, rateId: string) => Promise<boolean>;
  chooseShippingCountry: (country: string) => Promise<boolean>;
  addCoupon: (code: string) => Promise<boolean>;
  dropCoupon: (code: string) => Promise<boolean>;
  submitOrder: (order: OrderRequest) => Promise<PlaceOrderResult>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoadingStoredCart, setIsLoadingStoredCart] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const storedCartLoad = useRef<Promise<string | null> | null>(null);
  const startingCartToken = useRef<Promise<string> | null>(null);

  const startLoadingStoredCart = useEffectEvent(() => {
    storedCartLoad.current = loadStoredCart();
  });

  useEffect(() => {
    startLoadingStoredCart();
  }, []);

  async function loadStoredCart() {
    const storedToken = localStorage.getItem(CART_TOKEN_KEY);
    try {
      if (storedToken === null) {
        return null;
      }
      const response = await readCart(storedToken);
      if (!response.ok) {
        localStorage.removeItem(CART_TOKEN_KEY);
        return null;
      }
      applyResponse(response);
      return response.token;
    } catch (error) {
      console.error(error);
      setToken(storedToken);
      setErrorMessage(CONNECTION_ERROR);
      return storedToken;
    } finally {
      setIsLoadingStoredCart(false);
    }
  }

  function applyResponse(response: CartResponse) {
    if (!response.ok) {
      setErrorMessage(response.message);
      return;
    }
    setErrorMessage(null);
    setCart(response.cart);
    setToken(response.token);
    localStorage.setItem(CART_TOKEN_KEY, response.token);
  }

  async function obtainToken() {
    if (token !== null) {
      return token;
    }
    const storedToken = await storedCartLoad.current;
    if (storedToken !== null) {
      return storedToken;
    }
    if (startingCartToken.current === null) {
      startingCartToken.current = startEmptyCart().catch((error: unknown) => {
        startingCartToken.current = null;
        throw error;
      });
    }
    return startingCartToken.current;
  }

  async function addLine(line: CartLine) {
    const response = await addCartLine(await obtainToken(), line);
    if (response.ok) {
      applyResponse(response);
      setIsOpen(true);
    }
    return response;
  }

  async function updateWith(request: (currentToken: string) => Promise<CartResponse>) {
    if (token === null) {
      return false;
    }
    setIsUpdating(true);
    try {
      const response = await request(token);
      applyResponse(response);
      return response.ok;
    } catch (error) {
      console.error(error);
      setErrorMessage(CONNECTION_ERROR);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }

  async function submitOrder(order: OrderRequest): Promise<PlaceOrderResult> {
    if (token === null) {
      return { ok: false, message: "Koszyk jest pusty." };
    }
    setIsUpdating(true);
    try {
      return await placeOrder(token, order);
    } finally {
      setIsUpdating(false);
    }
  }

  const value: CartContextValue = {
    cart,
    isLoadingStoredCart,
    isOpen,
    isUpdating,
    errorMessage,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addLine,
    changeQuantity: (key, quantity) =>
      updateWith((currentToken) => changeCartItemQuantity(currentToken, key, quantity)),
    removeItem: (key) => updateWith((currentToken) => removeCartItem(currentToken, key)),
    chooseShippingRate: (packageId, rateId) =>
      updateWith((currentToken) => selectShippingRate(currentToken, packageId, rateId)),
    chooseShippingCountry: (country) => updateWith((currentToken) => selectShippingCountry(currentToken, country)),
    addCoupon: (code) => updateWith((currentToken) => applyCoupon(currentToken, code)),
    dropCoupon: (code) => updateWith((currentToken) => removeCoupon(currentToken, code)),
    submitOrder,
  };

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const cartContext = useContext(CartContext);
  if (!cartContext) {
    throw new Error("useCart needs a CartProvider in the root layout");
  }
  return cartContext;
}

async function startEmptyCart() {
  const emptyCart = await readCart(null);
  if (!emptyCart.ok) {
    throw new Error(`Store API refused to start a cart: ${emptyCart.message}`);
  }
  return emptyCart.token;
}
