// The shop page: attachments and charms on their own, for someone who already
// has a cup. Each attachment is bought in a colour picked on its card.
// (Adding things to a cup you are building happens in the builder instead.)
import { useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';

import { colorOf, PALETTE } from '@/lib/build';
import { searchCatalog, type CatalogItem, type CatalogKind } from '@/lib/catalog';
import { money, samplePrices } from '@/lib/prices';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';
import { attachmentImage, charmImage } from '@/three/charms';
import { Button, Card, Field, H1, H2, Note, P, Seg, useWide, webBackground } from '@/ui/kit';
import { AttachmentPreview } from '@/ui/Marketplace';
import { Screen, Wrap } from '@/ui/Screen';

function Swatches({ value, onChange, name }: { value: string; onChange: (id: string) => void; name: string }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={`${name} color`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginHorizontal: -6 }}>
      {PALETTE.map((c) => {
        const on = c.id === value;
        return (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            accessibilityLabel={c.name}
            aria-checked={on}
            onPress={() => onChange(c.id)}
            style={{
              width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
              borderWidth: on ? 3 : 0, borderColor: t.id === 'pop' ? '#FF5A3C' : t.id === 'night' ? t.c.accent : t.c.ink,
            }}>
            <View
              style={{
                width: 30, height: 30, borderRadius: 15, backgroundColor: c.hex,
                borderWidth: t.id === 'pop' ? 3 : 1, borderColor: t.id === 'pop' ? t.c.ink : t.c.lineStrong,
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

function ShopCard({
  item,
  color,
  onColor,
  onPreview,
}: {
  item: CatalogItem;
  color: string;
  onColor: (id: string) => void;
  onPreview: () => void;
}) {
  const t = useTheme();
  const wide = useWide(700);
  const cart = useCart();
  const isCharm = item.kind === 'charm';
  const picture = isCharm ? charmImage(item.id) : attachmentImage(item.id, colorOf(color).hex);
  // how many of this are in the cart already, in any colour
  const inCart = cart.items.reduce((n, i) => n + (i.part?.kind === item.kind && i.part.id === item.id ? i.qty : 0), 0);
  const add = () => cart.addPart({ kind: item.kind, id: item.id, color: isCharm ? '' : color });

  return (
    <Card style={{ flexGrow: 1, flexBasis: wide ? 260 : 150, maxWidth: wide ? 340 : '48.5%', padding: wide ? 18 : 12 }}>
      <View
        style={[
          { height: wide ? 130 : 100, borderRadius: Math.min(t.r.card, 14), alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.stage, overflow: 'hidden' },
          webBackground(t.stageImage),
        ]}>
        {picture ? <Image source={{ uri: picture }} style={{ width: wide ? 96 : 76, height: wide ? 96 : 76 }} accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={{ gap: 2, flexGrow: 1 }}>
        <H2>{isCharm ? `${item.name} charm` : item.name}</H2>
        <P strong>{money(item.cents)}</P>
        {item.about ? <Note>{item.about}</Note> : null}
      </View>
      {isCharm ? null : (
        <View style={{ gap: 2 }}>
          <Note>Color: {colorOf(color).name}</Note>
          <Swatches value={color} onChange={onColor} name={item.name} />
        </View>
      )}
      <View style={{ gap: 8 }}>
        <Button label="Add to cart" onPress={add} />
        {isCharm ? null : <Button kind="plain" label="Preview on cup" onPress={onPreview} />}
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 20 }}>
        {inCart ? <Note>{inCart} in your cart</Note> : null}
      </View>
    </Card>
  );
}

export default function ShopPage() {
  const t = useTheme();
  const wide = useWide(900);
  const cart = useCart();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<CatalogKind | 'all'>('all');
  // the colour picked on each attachment's card; one not picked yet uses the first colour
  const [colors, setColors] = useState<Record<string, string>>({});
  const [previewing, setPreviewing] = useState<CatalogItem | null>(null);
  const colorFor = (id: string) => colors[id] ?? PALETTE[0]?.id ?? '';
  const found = searchCatalog(query, kind);

  return (
    <Screen>
      <Wrap style={{ paddingVertical: wide ? 36 : 20, gap: 20 }}>
        <View style={{ gap: 6 }}>
          <H1>Shop attachments and charms</H1>
          <P color={t.c.muted} style={{ maxWidth: 640 }}>
            Already have a cup? Buy attachments and charms on their own. Every one fits every cup, and you pick the color of each
            attachment.
          </P>
          {samplePrices() ? <Note>Prices shown are samples.</Note> : null}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <Button kind="plain" label="Building a new cup? Open the builder" href="/build" />
          {cart.count ? <Button kind="buy" label={`View cart (${cart.count})`} href="/cart" /> : null}
        </View>

        <View style={{ gap: 12, maxWidth: 640 }}>
          <Field
            label="Search attachments and charms"
            value={query}
            onChangeText={setQuery}
            placeholder="Try snack, tin, star…"
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="search"
          />
          <Seg
            label="Show"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'all' as const, label: 'All' },
              { value: 'attachment' as const, label: 'Attachments' },
              { value: 'charm' as const, label: 'Charms' },
            ]}
          />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: wide ? 16 : 10 }}>
          {found.map((item) => (
            <ShopCard
              key={item.kind + item.id}
              item={item}
              color={colorFor(item.id)}
              onColor={(id) => setColors((c) => ({ ...c, [item.id]: id }))}
              onPreview={() => setPreviewing(item)}
            />
          ))}
        </View>
        <View accessibilityLiveRegion="polite">
          {found.length === 0 ? <P>Nothing in the shop matches “{query.trim()}” yet.</P> : null}
        </View>
      </Wrap>

      <Modal visible={!!previewing} transparent animationType="fade" onRequestClose={() => setPreviewing(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(10, 14, 18, 0.6)', padding: wide ? 32 : 0, alignItems: 'center' }}>
          <View
            accessibilityViewIsModal
            accessibilityLabel="Preview"
            style={{
              flex: 1, width: '100%', maxWidth: 1080, overflow: 'hidden', backgroundColor: t.c.ground,
              borderRadius: wide ? t.r.card : 0, borderWidth: wide ? t.cardBorder : 0, borderColor: t.c.line,
            }}>
            {previewing ? (
              <AttachmentPreview
                item={previewing}
                color={colorFor(previewing.id)}
                action={{
                  kind: 'cta',
                  label: `Add to cart in ${colorOf(colorFor(previewing.id)).name}`,
                  onPress: () => {
                    cart.addPart({ kind: 'attachment', id: previewing.id, color: colorFor(previewing.id) });
                    setPreviewing(null);
                  },
                }}
                onClose={() => setPreviewing(null)}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
