// The shopping cart. Saved on the visitor's device so it survives a refresh.
//
// A line in the cart is either a cup as built, or one attachment or charm
// bought without a cup (a "loose part").
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { attachment, buildTotal, CHARM_NAMES, colorOf, CUP, PALETTE, tidy, type Build } from '@/lib/build';
import { PRICES } from '@/lib/prices';

const KEY = 'hexCart.v1';

/** An attachment (in a colour) or a charm, bought without a cup. */
export type LoosePart = { kind: 'attachment' | 'charm'; id: string; color: string };

export type CartItem = {
  id: string;
  qty: number;
  build?: Build; // a cup
  thumb: string | null; // small picture of the build, taken when it was added
  part?: LoosePart; // or a loose part
};

/** The line's name as the customer sees it. */
export function itemName(i: CartItem): string {
  if (i.build) return `${CUP.name}, ${colorOf(i.build.color).name}`;
  if (i.part?.kind === 'charm') return `${CHARM_NAMES[i.part.id] ?? 'Charm'} charm`;
  return `${attachment(i.part?.id ?? '')?.name ?? 'Attachment'}, ${colorOf(i.part?.color ?? '').name}`;
}
/** The price of one, in cents. */
export function itemCents(i: CartItem): number {
  if (i.build) return buildTotal(i.build);
  if (i.part?.kind === 'charm') return PRICES.charms[i.part.id] ?? 0;
  return attachment(i.part?.id ?? '')?.cents ?? 0;
}
/** The cart in the form the server's checkout and shipping quote take. */
export function orderItems(items: CartItem[]): unknown[] {
  return items.map((i) => (i.build ? { build: i.build, qty: i.qty } : { part: i.part, qty: i.qty }));
}

type CartValue = {
  ready: boolean; // false until the saved cart has been read
  items: CartItem[];
  count: number;
  subtotal: number; // cents
  add: (build: Build, thumb: string | null) => void;
  addPart: (part: LoosePart) => void; // one more of it
  update: (id: string, build: Build, thumb: string | null) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

function looksLikeItems(v: unknown): v is CartItem[] {
  return Array.isArray(v) && v.every((i) => i && typeof i.id === 'string' && (i.build || i.part) && typeof i.qty === 'number');
}
/** A saved line, checked against what the shop sells now. Null if it is no longer sold. */
function stillSold(i: CartItem): CartItem | null {
  if (i.build) return { ...i, build: tidy(i.build) };
  const p = i.part;
  if (!p) return null;
  if (p.kind === 'charm') return CHARM_NAMES[p.id] ? i : null;
  return attachment(p.id) && PALETTE.some((c) => c.id === p.color) ? i : null;
}
function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
const samePart = (a: LoosePart | undefined, b: LoosePart) => !!a && a.kind === b.kind && a.id === b.id && a.color === b.color;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => {
        const saved: unknown = text ? JSON.parse(text) : [];
        if (looksLikeItems(saved)) setItems(saved.map(stillSold).filter((i): i is CartItem => i !== null));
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
  const clamp = (qty: number) => Math.max(1, Math.min(20, qty));

  const value: CartValue = {
    ready,
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal: items.reduce((sum, i) => sum + itemCents(i) * i.qty, 0),
    add: (build, thumb) => save([...items, { id: newId(), build, qty: 1, thumb }]),
    addPart: (part) => {
      // the same part in the same colour is one line with a higher quantity
      const have = items.find((i) => samePart(i.part, part));
      if (have) save(items.map((i) => (i === have ? { ...i, qty: clamp(i.qty + 1) } : i)));
      else save([...items, { id: newId(), part, qty: 1, thumb: null }]);
    },
    update: (id, build, thumb) => save(items.map((i) => (i.id === id ? { ...i, build, thumb } : i))),
    setQty: (id, qty) => save(items.map((i) => (i.id === id ? { ...i, qty: clamp(qty) } : i))),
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
