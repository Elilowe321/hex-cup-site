// The shopping cart. Saved on the visitor's device so it survives a refresh.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { buildTotal, tidy, type Build } from '@/lib/build';

const KEY = 'hexCart.v1';

export type CartItem = {
  id: string;
  build: Build;
  qty: number;
  thumb: string | null; // small picture of the build, taken when it was added
};

type CartValue = {
  ready: boolean; // false until the saved cart has been read
  items: CartItem[];
  count: number;
  subtotal: number; // cents
  add: (build: Build, thumb: string | null) => void;
  update: (id: string, build: Build, thumb: string | null) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

function looksLikeItems(v: unknown): v is CartItem[] {
  return Array.isArray(v) && v.every((i) => i && typeof i.id === 'string' && i.build && typeof i.qty === 'number');
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => {
        const saved: unknown = text ? JSON.parse(text) : [];
        if (looksLikeItems(saved)) setItems(saved.map((i) => ({ ...i, build: tidy(i.build) })));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  const save = (next: CartItem[]) => {
    setItems(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {
      // Storage full or blocked: try again without the pictures.
      AsyncStorage.setItem(KEY, JSON.stringify(next.map((i) => ({ ...i, thumb: null })))).catch(() => {});
    });
  };

  const value: CartValue = {
    ready,
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal: items.reduce((sum, i) => sum + buildTotal(i.build) * i.qty, 0),
    add: (build, thumb) =>
      save([...items, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), build, qty: 1, thumb }]),
    update: (id, build, thumb) => save(items.map((i) => (i.id === id ? { ...i, build, thumb } : i))),
    setQty: (id, qty) => save(items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(20, qty)) } : i))),
    remove: (id) => save(items.filter((i) => i.id !== id)),
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const v = useContext(CartContext);
  if (!v) throw new Error('useCart must be used inside CartProvider');
  return v;
}
