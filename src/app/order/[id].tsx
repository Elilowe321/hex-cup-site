// The page a customer lands on after paying. The server checks with the
// payment service whether the money arrived; this page only shows the answer.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { api } from '@/lib/api';
import { money } from '@/lib/prices';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';
import { Button, Card, H1, H2, Note, P, Row } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

type Order = {
  id: string;
  status: 'pending' | 'paid' | 'shipped';
  tracking: string;
  items: { name: string; qty: number; cents: number; lines: string[] }[];
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
};

export default function OrderPage() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api<Order>(`/api/orders/${encodeURIComponent(id)}`)
      .then((o) => {
        if (cancelled) return;
        setOrder(o);
        setState('ready');
      })
      .catch(() => !cancelled && setState('failed'));
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  // Once it is paid for, the cart is done with.
  const shipped = order?.status === 'shipped';
  const paid = order?.status === 'paid' || shipped;
  useEffect(() => {
    if (paid && ready) clear();
  }, [paid, ready, clear]);

  const again = () => {
    setState('loading');
    setAttempt((n) => n + 1);
  };

  let body;
  if (state === 'loading') {
    body = <P>Checking your order…</P>;
  } else if (state === 'failed' || !order) {
    body = (
      <>
        <H1>We could not find that order</H1>
        <P color={t.c.muted}>Check the link, or try again in a moment.</P>
        <Button label="Try again" onPress={again} style={{ alignSelf: 'flex-start' }} />
      </>
    );
  } else {
    body = (
      <>
        <H1>{shipped ? 'Your order is on its way' : paid ? 'Thank you. Your order is in.' : 'Payment not finished'}</H1>
        <View accessibilityLiveRegion="polite">
          {shipped ? (
            <P color={t.c.muted}>{order.tracking ? `We have shipped your order. Tracking number: ${order.tracking}` : 'We have shipped your order.'}</P>
          ) : paid ? (
            <P color={t.c.muted}>Your payment went through and we are making your order. We have emailed you a confirmation and will email again when it ships.</P>
          ) : (
            <P color={t.c.muted}>We have not received payment for this order, so nothing has been charged. If you just paid, check again in a moment.</P>
          )}
        </View>
        <Card>
          <H2>{paid ? 'What you ordered' : 'Your order'}</H2>
          {order.items.map((item, n) => (
            <View key={n} style={{ gap: 4 }}>
              <Row>
                <P strong style={{ flex: 1 }}>
                  {item.qty} × {item.name}
                </P>
                <P strong>{money(item.cents * item.qty)}</P>
              </Row>
              {item.lines.map((line) => (
                <Note key={line}>{line}</Note>
              ))}
            </View>
          ))}
          <View style={{ gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.c.line }}>
            <Row>
              <P>Shipping</P>
              <P>{money(order.shipping_cents)}</P>
            </Row>
            <Row>
              <P strong>{paid ? 'Total paid' : 'Total'}</P>
              <P strong>{money(order.total_cents)}</P>
            </Row>
          </View>
        </Card>
        {paid ? (
          <View style={{ gap: 12 }}>
            <Button label="Build another cup" href="/build" />
            <Button kind="plain" label="Shop attachments" href="/shop" />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Button label="Check again" onPress={again} />
            <Button kind="plain" label="Back to checkout" href="/checkout" />
          </View>
        )}
      </>
    );
  }

  return (
    <Screen>
      <Wrap max={640} style={{ paddingVertical: 40, gap: 20 }}>
        {body}
      </Wrap>
    </Screen>
  );
}
