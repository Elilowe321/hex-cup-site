// The cart.
import { Image, Text, View } from 'react-native';

import { buildLines, colorOf } from '@/lib/build';
import { money } from '@/lib/prices';
import { itemCents, itemName, useCart, type CartItem } from '@/state/cart';
import { attachmentImage, charmImage } from '@/three/charms';
import { useTheme } from '@/state/look';
import { Button, Card, H1, H2, Note, P, Stepper, useWide } from '@/ui/kit';
import { OrderSummary } from '@/ui/OrderSummary';
import { Screen, Stage, Wrap } from '@/ui/Screen';

function ItemCard({ item }: { item: CartItem }) {
  const t = useTheme();
  const cart = useCart();
  const color = colorOf(item.build?.color ?? item.part?.color ?? '');
  const extras = item.build ? buildLines(item.build).slice(1) : [];
  // a loose part shows its shop picture; a cup shows the snapshot taken when it was added
  const partPicture = item.part ? (item.part.kind === 'charm' ? charmImage(item.part.id) : attachmentImage(item.part.id, color.hex)) : '';
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Stage style={{ width: 96, height: 96, borderRadius: Math.min(t.r.card, 16), borderWidth: t.cardBorder, borderColor: t.c.line }}>
          {item.part ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              {partPicture ? <Image source={{ uri: partPicture }} style={{ width: 68, height: 68 }} accessibilityIgnoresInvertColors /> : null}
            </View>
          ) : item.thumb ? (
            <Image source={{ uri: item.thumb }} style={{ width: '100%', height: '100%' }} accessibilityLabel={`Your ${color.name} cup`} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 40, height: 52, borderRadius: 8, backgroundColor: color.hex }} />
            </View>
          )}
        </Stage>
        <View style={{ flex: 1, gap: 4 }}>
          <H2>{itemName(item)}</H2>
          {item.part ? (
            <Note>On its own, without a cup</Note>
          ) : extras.length ? (
            extras.map((l) => <Note key={l.label}>{l.label}</Note>)
          ) : (
            <Note>Cup only</Note>
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Stepper
          text={`Qty ${item.qty}`}
          minText={60}
          lessLabel="One fewer"
          moreLabel="One more"
          onLess={() => cart.setQty(item.id, item.qty - 1)}
          onMore={() => cart.setQty(item.id, item.qty + 1)}
        />
        <Text style={{ fontFamily: t.font.semi, fontSize: 18, color: t.c.ink }}>{money(itemCents(item) * item.qty)}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {item.build ? <Button kind="plain" label="Edit" href={{ pathname: '/build', params: { edit: item.id } }} /> : null}
        <Button kind="plain" label="Remove" onPress={() => cart.remove(item.id)} />
      </View>
    </Card>
  );
}

export default function CartPage() {
  const t = useTheme();
  const cart = useCart();
  const wide = useWide(900);

  if (cart.ready && cart.items.length === 0) {
    return (
      <Screen>
        <Wrap max={640} style={{ paddingVertical: 64, gap: 16, alignItems: 'center' }}>
          <H1 style={{ textAlign: 'center' }}>Your cart is empty</H1>
          <P color={t.c.muted} style={{ textAlign: 'center' }}>
            Build a cup and it will show up here. Already have one? Buy attachments and charms on their own.
          </P>
          <Button label="Build your cup" href="/build" style={{ minWidth: 220 }} />
          <Button kind="plain" label="Shop attachments" href="/shop" style={{ minWidth: 220 }} />
        </Wrap>
      </Screen>
    );
  }

  return (
    <Screen>
      <Wrap style={{ paddingVertical: wide ? 36 : 20, gap: 20 }}>
        <H1>Your cart</H1>
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch', gap: 20 }}>
          <View style={{ flex: wide ? 1 : undefined, gap: 16 }}>
            {cart.items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Button kind="plain" label="Build another cup" href="/build" />
              <Button kind="plain" label="Shop attachments" href="/shop" />
            </View>
          </View>
          <View style={{ width: wide ? 380 : undefined }}>
            <OrderSummary>
              <Button kind="buy" label="Checkout" href="/checkout" />
            </OrderSummary>
          </View>
        </View>
      </Wrap>
    </Screen>
  );
}
