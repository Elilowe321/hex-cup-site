// The dark "order summary" card used on the cart and checkout pages.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { money, samplePrices } from '@/lib/prices';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';

import { Card, H2, Note, P } from './kit';

/**
 * `shipping` is the cost in cents once the server has worked it out from the
 * address. Leave it out before then: the card shows a subtotal instead of a total.
 */
export function OrderSummary({ children, shipping }: { children?: ReactNode; shipping?: number | null }) {
  const t = useTheme();
  const cart = useCart();
  const known = typeof shipping === 'number';
  const line = (label: string, value: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <P color={t.c.summaryInk}>{label}</P>
      <P color={t.c.summaryInk}>{value}</P>
    </View>
  );
  return (
    <Card summary>
      <H2 color={t.c.summaryInk}>Order summary</H2>
      <View style={{ gap: 8 }}>
        {line(cart.count === 1 ? '1 item' : `${cart.count} items`, money(cart.subtotal))}
        {line('Shipping', known ? money(shipping) : 'Worked out from your address')}
      </View>
      <View
        style={{
          flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 12,
          borderTopWidth: t.id === 'pop' ? 3 : 1, borderTopColor: t.c.summaryLine,
        }}>
        <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
          {known ? 'Total' : 'Subtotal'}
        </P>
        <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
          {money(cart.subtotal + (known ? shipping : 0))}
        </P>
      </View>
      {children}
      {samplePrices() ? <Note color={t.c.summaryNote}>Prices shown are samples.</Note> : null}
    </Card>
  );
}
