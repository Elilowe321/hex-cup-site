// The custom builder: live 3D cup on one side, options on the other.
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Switch, Text, useWindowDimensions, View } from 'react-native';

import { applyChange, buildLines, buildTotal, colorOf, decodeBuild, PALETTE, type Build } from '@/lib/build';
import { money, samplePrices } from '@/lib/prices';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';
import { CupView, type CupHandle } from '@/ui/CupView';
import { Button, Card, H1, H2, Note, P, Row, Seg, useWide } from '@/ui/kit';
import { AttachmentsSection, Shop } from '@/ui/Marketplace';
import { Footer, Screen, Stage } from '@/ui/Screen';

export default function BuildPage() {
  const params = useLocalSearchParams<{ b?: string; edit?: string }>();
  const cart = useCart();
  // Wait for the saved cart, so "edit" can find its item.
  if (!cart.ready) return <Screen fixed>{null}</Screen>;
  const editing = cart.items.find((i) => i.id === params.edit && i.build);
  return <Builder key={editing?.id ?? params.b ?? 'new'} initial={editing?.build ?? decodeBuild(params.b)} editId={editing?.id} />;
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme();
  const on = t.id === 'night' ? t.c.accent : t.c.ink;
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: t.c.lineStrong, true: on }}
      thumbColor={t.id === 'night' && value ? '#14181D' : '#FFFFFF'}
      {...(Platform.OS === 'web' ? ({ activeThumbColor: t.id === 'night' ? '#14181D' : '#FFFFFF' } as object) : null)}
    />
  );
}

function Builder({ initial, editId }: { initial: Build; editId?: string }) {
  const t = useTheme();
  const cart = useCart();
  const wide = useWide(920);
  const { height } = useWindowDimensions();
  const cup = useRef<CupHandle>(null);

  const [build, setBuildRaw] = useState<Build>(initial);
  const [showProps, setShowProps] = useState(true);
  const [shopOpen, setShopOpen] = useState(false);
  const change = (patch: Partial<Build>) => setBuildRaw((b) => applyChange(b, patch));

  const color = colorOf(build.color);
  const lines = buildLines(build);

  const addToCart = () => {
    const thumb = cup.current?.snapshot() ?? null;
    if (editId) cart.update(editId, build, thumb);
    else cart.add(build, thumb);
    router.push('/cart');
  };

  const stage = (
    <Stage
      style={[
        wide ? { flex: 1 } : { height: Math.max(320, Math.round(height * 0.52)) },
        wide && t.id === 'pop' ? { borderRightWidth: 3, borderRightColor: t.c.ink } : null,
      ]}>
      <CupView ref={cup} build={build} showProps={showProps} onChange={change} />
      <Text
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', pointerEvents: 'none',
          fontFamily: t.id === 'pop' ? t.font.semi : t.font.body, fontSize: 14,
          color: t.id === 'night' ? t.c.muted : t.id === 'clean' ? t.c.muted : t.c.ink,
        }}>
        Drag to spin. Scroll or pinch to zoom.
      </Text>
    </Stage>
  );

  const panel = (
    <View style={{ padding: wide ? 24 : 16, paddingTop: wide ? 24 : 20, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <H1>{editId ? 'Edit your cup' : 'Build your cup'}</H1>
        <P color={t.c.muted}>Pick a color, add attachments and charms, and move them where you like.</P>
      </View>

      <Card>
        <Row>
          <H2>1. Color</H2>
          <Note>{color.name}</Note>
        </Row>
        <View accessibilityRole="radiogroup" accessibilityLabel="Cup color" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {PALETTE.map((c) => {
            const on = c.id === build.color;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="radio"
                accessibilityLabel={c.name}
                aria-checked={on}
                onPress={() => change({ color: c.id })}
                style={{
                  width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
                  borderWidth: on ? 3 : 0, borderColor: t.id === 'pop' ? '#FF5A3C' : t.id === 'night' ? t.c.accent : t.c.ink,
                }}>
                <View
                  style={{
                    width: 38, height: 38, borderRadius: 19, backgroundColor: c.hex,
                    borderWidth: t.id === 'pop' ? 3 : 1, borderColor: t.id === 'pop' ? t.c.ink : t.c.lineStrong,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <AttachmentsSection build={build} colorHex={color.hex} change={change} onOpenShop={() => setShopOpen(true)} />
      <Shop open={shopOpen} onClose={() => setShopOpen(false)} build={build} colorHex={color.hex} change={change} />

      <Card>
        <H2>3. The hex holes</H2>
        <Seg
          wide
          label="Hex holes"
          value={build.plugs ? 1 : 0}
          onChange={(v) => change({ plugs: v === 1 })}
          options={[
            { value: 0, label: 'Leave them open' },
            { value: 1, label: 'Fill them smooth' },
          ]}
        />
        <Note>Smooth plugs sit flush in every empty hole. Pop one out whenever you want to add an attachment or a charm there.</Note>
      </Card>

      <Card>
        <Row>
          <P strong>Show a drink and what goes inside</P>
          <Toggle label="Show a drink and what goes inside" value={showProps} onChange={setShowProps} />
        </Row>
      </Card>

      <Card summary>
        <H2 color={t.c.summaryInk}>Your build</H2>
        <View style={{ gap: 8 }}>
          {lines.map((l) => (
            <View key={l.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <P color={t.c.summaryInk} style={{ flex: 1 }}>
                {l.label}
              </P>
              <P color={t.c.summaryInk}>{money(l.cents)}</P>
            </View>
          ))}
        </View>
        <View
          style={{
            flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 12,
            borderTopWidth: t.id === 'pop' ? 3 : 1, borderTopColor: t.c.summaryLine,
          }}>
          <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
            Total
          </P>
          <P strong color={t.c.summaryInk} style={{ fontSize: 18 }}>
            {money(buildTotal(build))}
          </P>
        </View>
        <Button kind="buy" label={editId ? 'Update cart' : 'Add to cart'} onPress={addToCart} />
        <Note color={t.c.summaryNote}>
          Every part snaps on and off by hand, so you can rearrange your cup after it arrives.
          {samplePrices() ? ' Prices shown are samples.' : ''}
        </Note>
      </Card>
    </View>
  );

  if (wide) {
    return (
      <Screen fixed>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {stage}
          <ScrollView style={{ flexGrow: 0, flexShrink: 0, width: 470 }}>{panel}</ScrollView>
        </View>
      </Screen>
    );
  }
  return (
    <Screen fixed>
      <ScrollView>
        {stage}
        {panel}
        <Footer />
      </ScrollView>
    </Screen>
  );
}
