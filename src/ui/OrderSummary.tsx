// The dark "order summary" card used on the cart and checkout pages.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { money, PRICES, samplePrices } from '@/lib/prices';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';

import { Card, H2, Note, P } from './kit';

export function OrderSummary({ children, showShipping }: { children?: ReactNode; showShipping?: boolean }) {
  const t = useTheme();
  const cart = useCart();
  const total = cart.subtotal + (showShipping ? PRICES.shipping : 0);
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
        {line(cart.count === 1 ? '1 cup' : `${cart.count} cups`, money(cart.subtotal))}
        {line('Shipping', showShipping ? money(PRICES.shipping) : 'Added at checkout')}
      </View>
      <View
        style={{
          flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 12,
          borderTopWidth: t.id === 'pop' ? 3 : 1, borderTopColor: t.c.summaryLine,
        }}>
        <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
          {showShipping ? 'Total' : 'Subtotal'}
        </P>
        <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
          {money(total)}
        </P>
      </View>
      {children}
      {samplePrices() ? <Note color={t.c.summaryNote}>Prices shown are samples.</Note> : null}
    </Card>
  );
}
