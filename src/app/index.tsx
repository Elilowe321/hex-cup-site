// Welcome page.
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { defaultBuild, encodeBuild, PALETTE, tidy } from '@/lib/build';
import { money, PRICES, samplePrices } from '@/lib/prices';
import { useTheme } from '@/state/look';
import { CupView } from '@/ui/CupView';
import { Button, Card, H1, H2, Note, P, useWide } from '@/ui/kit';
import { Screen, Stage, Wrap } from '@/ui/Screen';

// The cup shown at the top of the page: the starting build with a few charms on it.
function heroBuild() {
  return tidy({ ...defaultBuild(), charms: { '2_1': 'star', '3_2': 'heart', '1_2': 'smile', '8_1': 'sun', '9_2': 'bolt', '7_2': 'flower' } });
}

const STEPS = [
  { n: '1', title: 'Pick a color', text: 'Six colors to start with. The whole cup and its parts come in the color you choose.' },
  { n: '2', title: 'Add attachments', text: 'Search the shop for attachments like a snack pocket or a tin holder, then drag them onto the cup where they suit your hand.' },
  { n: '3', title: 'Make it yours', text: 'Push charms into the hex holes, or fill the holes with smooth plugs for a clean look.' },
];

const PARTS = [
  { title: 'Snack pocket', text: 'Hangs on the side of the cup and holds a snack bar. It sits a little away from your drink so it is easy to grab.' },
  { title: 'Puck holder', text: 'Snaps under the base and holds a round tin. Pull it off any time.' },
  { title: 'Carry strap', text: 'A soft strap over the top. Carry the cup by it, then fold it down to drink.' },
  { title: 'Charms', text: 'Every hex hole takes a charm. Fill the whole cup or add just one.' },
  { title: 'Smooth plugs', text: 'Flush plugs for the holes you are not using. Pop one out whenever you want to add something there.' },
];

const QUESTIONS = [
  { q: 'Will my can fit?', a: 'The cup is sized for a standard 12 oz can. Slim cans and tall cans are not a snug fit.' },
  { q: 'Can I move the parts after it arrives?', a: 'Yes. Every part pushes in and pulls out by hand, so you can rearrange your cup whenever you like.' },
  { q: 'What is it made of?', a: 'A soft, flexible plastic that feels like rubber. Each cup is made to order.' },
];

export default function Home() {
  const t = useTheme();
  const wide = useWide(900);

  return (
    <Screen>
      {/* Hero */}
      <Wrap style={{ paddingTop: wide ? 40 : 20, paddingBottom: wide ? 56 : 32 }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch', gap: wide ? 40 : 20 }}>
          <View style={{ flex: wide ? 1 : undefined, gap: 16 }}>
            <H1 size={wide ? Math.round(t.h1 * 1.5) : t.h1}>The can cooler you build yourself</H1>
            <P color={t.c.muted} style={{ fontSize: 18, lineHeight: 27, maxWidth: 520 }}>
              Pick a color, snap on a snack pocket and a tin holder, then fill the hex holes with charms. Every part comes off
              and moves by hand.
            </P>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 4 }}>
              <Button label="Build your cup" href="/build" style={{ minWidth: 200 }} />
              <P strong>
                From {money(PRICES.cup)}
                {samplePrices() ? ' (sample price)' : ''}
              </P>
            </View>
          </View>
          <Stage
            style={{
              flex: wide ? 1.1 : undefined,
              height: wide ? 500 : 360,
              borderRadius: t.r.card,
              borderWidth: t.cardBorder,
              borderColor: t.c.line,
              ...(t.cardShadow ? { boxShadow: t.cardShadow } : null),
            }}>
            <CupView build={heroBuild()} interactive={false} />
          </Stage>
        </View>
      </Wrap>

      {/* How it works */}
      <Wrap style={{ paddingBottom: wide ? 56 : 32, gap: 20 }}>
        <H2 size={Math.round(t.h2 * 1.4)}>How it works</H2>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16 }}>
          {STEPS.map((s) => (
            <Card key={s.n} style={{ flex: wide ? 1 : undefined }}>
              <View
                style={{
                  width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: t.c.accent, borderWidth: t.id === 'pop' ? 3 : 0, borderColor: t.c.ink,
                }}>
                <Text style={{ fontFamily: t.font.display, fontSize: 20, color: t.id === 'beach' ? '#1D2B3A' : '#14181D' }}>{s.n}</Text>
              </View>
              <H2>{s.title}</H2>
              <P color={t.c.muted}>{s.text}</P>
            </Card>
          ))}
        </View>
      </Wrap>

      {/* What snaps on */}
      <Wrap style={{ paddingBottom: wide ? 56 : 32, gap: 20 }}>
        <H2 size={Math.round(t.h2 * 1.4)}>What snaps on</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {PARTS.map((p) => (
            <Card key={p.title} style={{ flexGrow: 1, flexBasis: wide ? '45%' : '100%' }}>
              <H2>{p.title}</H2>
              <P color={t.c.muted}>{p.text}</P>
            </Card>
          ))}
        </View>
      </Wrap>

      {/* Colors */}
      <Wrap style={{ paddingBottom: wide ? 56 : 32, gap: 20 }}>
        <H2 size={Math.round(t.h2 * 1.4)}>Start with a color</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {PALETTE.map((c) => (
            <Link key={c.id} href={{ pathname: '/build', params: { b: encodeBuild({ ...defaultBuild(), color: c.id }) } }} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Build a ${c.name} cup`}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 8, paddingRight: 16,
                  borderRadius: t.r.pill + 6, backgroundColor: t.c.card, borderWidth: Math.max(1, t.controlBorder), borderColor: t.c.lineStrong,
                  ...(t.controlShadow ? { boxShadow: t.controlShadow } : null),
                }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.hex, borderWidth: t.id === 'pop' ? 3 : 1, borderColor: t.id === 'pop' ? t.c.ink : t.c.lineStrong }} />
                <Text style={{ fontFamily: t.font.semi, fontSize: 16, color: t.c.ink }}>{c.name}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      </Wrap>

      {/* Questions */}
      <Wrap max={820} style={{ paddingBottom: wide ? 56 : 32, gap: 20 }}>
        <H2 size={Math.round(t.h2 * 1.4)}>Good to know</H2>
        <View style={{ gap: 12 }}>
          {QUESTIONS.map((x) => (
            <Card key={x.q}>
              <H2>{x.q}</H2>
              <P color={t.c.muted}>{x.a}</P>
            </Card>
          ))}
        </View>
      </Wrap>

      {/* Closing call to action */}
      <Wrap style={{ paddingBottom: wide ? 64 : 40 }}>
        <Card summary style={{ alignItems: 'center', paddingVertical: 36, gap: 16 }}>
          <H2 size={Math.round(t.h2 * 1.5)} color={t.c.summaryInk} style={{ textAlign: 'center' }}>
            Ready to build yours?
          </H2>
          <Note color={t.c.summaryNote} style={{ textAlign: 'center', fontSize: 16, lineHeight: 23 }}>
            See it in 3D as you go. Spin it, move the parts, add charms.
          </Note>
          <Button label="Open the builder" kind="buy" href="/build" style={{ minWidth: 220 }} />
          <Link href="/shop" asChild>
            <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Note color={t.c.summaryNote} style={{ textAlign: 'center', fontSize: 16, textDecorationLine: 'underline' }}>
                Already have a cup? Shop attachments and charms
              </Note>
            </Pressable>
          </Link>
        </Card>
      </Wrap>
    </Screen>
  );
}
