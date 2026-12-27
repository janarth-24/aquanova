import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Product } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';

export interface LocalCartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: LocalCartItem[];
  itemCount: number;
  estimatedSubtotal: number;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getUnitPrice: (item: LocalCartItem) => { unitPrice: number; tier: 'retail' | 'wholesale' };
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isApprovedDealer } = useMobileAuth();
  const [items, setItems] = useState<LocalCartItem[]>([]);

  const getUnitPrice = (item: LocalCartItem): { unitPrice: number; tier: 'retail' | 'wholesale' } => {
    const qualifiesWholesale =
      isApprovedDealer && item.quantity >= item.product.minBulkQuantity;
    return qualifiesWholesale
      ? { unitPrice: item.product.wholesalePrice, tier: 'wholesale' }
      : { unitPrice: item.product.retailPrice, tier: 'retail' };
  };

  const addItem = (product: Product, quantity = 1) => {
    if (quantity <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(i.product.stock, quantity) }
          : i
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setItems([]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const estimatedSubtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const { unitPrice } = getUnitPrice(item);
        return sum + unitPrice * item.quantity;
      }, 0),
    [items, isApprovedDealer]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        estimatedSubtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getUnitPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside a CartProvider.');
  }
  return context;
}
