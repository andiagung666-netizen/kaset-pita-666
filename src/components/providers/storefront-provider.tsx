"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import type { ProductCardItem } from "@/features/catalog/types";
import {
  isSupportedCurrency,
  type DisplayCurrency,
} from "@/lib/currency";

export interface CartEntry {
  product: ProductCardItem;
  quantity: number;
}

interface StorefrontContextValue {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
  cartItems: CartEntry[];
  cartCount: number;
  subtotalIdr: number;
  addToCart: (product: ProductCardItem) => void;
  removeFromCart: (productId: string) => void;
  isInCart: (productId: string) => boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  inspectedProduct: ProductCardItem | null;
  setInspectedProduct: (product: ProductCardItem | null) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

const CURRENCY_STORAGE_KEY = "kp666_display_currency";

export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("IDR");
  const [cartItems, setCartItems] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] =
    useState<ProductCardItem | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && isSupportedCurrency(saved) && saved !== "IDR") {
        const id = requestAnimationFrame(() => setCurrencyState(saved));
        return () => cancelAnimationFrame(id);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, []);

  const setCurrency = useCallback((next: DisplayCurrency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const addToCart = useCallback((product: ProductCardItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        // Unique secondhand cassettes default to 1 unit; never exceed stockQuantity
        if (existing.quantity >= product.stockQuantity) {
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.product.id !== productId)
    );
  }, []);

  const isInCart = useCallback(
    (productId: string) =>
      cartItems.some((item) => item.product.id === productId),
    [cartItems]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const subtotalIdr = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.sellingPriceIdr * item.quantity,
        0
      ),
    [cartItems]
  );

  const value = useMemo<StorefrontContextValue>(
    () => ({
      currency,
      setCurrency,
      cartItems,
      cartCount,
      subtotalIdr,
      addToCart,
      removeFromCart,
      isInCart,
      isCartOpen,
      setIsCartOpen,
      isSearchOpen,
      setIsSearchOpen,
      inspectedProduct,
      setInspectedProduct,
    }),
    [
      currency,
      setCurrency,
      cartItems,
      cartCount,
      subtotalIdr,
      addToCart,
      removeFromCart,
      isInCart,
      isCartOpen,
      isSearchOpen,
      inspectedProduct,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <StorefrontContext.Provider value={value}>
        {children}
      </StorefrontContext.Provider>
    </MotionConfig>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}
