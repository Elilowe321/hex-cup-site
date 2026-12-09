// The frame every page sits in: header (brand, links, cart, look switcher),
// the page content, and the footer.
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import { BRAND } from '@/lib/build';
import { LOOK_IDS, THEMES } from '@/lib/themes';
import { useAccount } from '@/state/account';
import { useCart } from '@/state/cart';
import { useLook, useTheme } from '@/state/look';

import { Note, Option, useWide, webBackground } from './kit';

type Path = '/' | '/build' | '/shop' | '/cart' | '/account' | '/admin' | '/returns' | '/privacy' | '/terms';

function NavLink({ href, label }: { href: Path; label: string }) {
  const t = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
        <Text style={{ fontFamily: t.font.semi, fontSize: 16, color: t.c.ink }}>{label}</Text>
      </Pressable>
    </Link>
  );
}

export function LookSwitcher() {
  const { look, setLook } = useLook();
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Page look" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <Text style={{ fontFamily: t.font.semi, fontSize: 14, color: t.c.ink, marginRight: 4 }}>Look:</Text>
      {LOOK_IDS.map((id) => (
        <Option key={id} label={THEMES[id].name} selected={id === look} onPress={() => setLook(id)} pill minWidth={0} />
      ))}
    </View>
  );
}

export function Header() {
  const t = useTheme();
  const cart = useCart();
  const account = useAccount();
  const wide = useWide(900);
  const roomy = useWide(480); // on a narrow phone the mark stands alone, to leave room for the links
  const brand = (
    <Link href="/" asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`${BRAND} home`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        {/* the same mark that is on the cup; the file is white, tinted here to suit each look */}
        <Image aria-hidden source={require('../../assets/images/logo-mark.png')} style={{ width: 30, height: 30, tintColor: t.c.ink }} />
        {roomy ? <Text style={{ fontFamily: t.font.display, fontSize: 21, color: t.c.ink, letterSpacing: 0.4 }}>{BRAND}</Text> : null}
      </Pressable>
    </Link>
  );
  const links = (
    <View accessibilityRole="navigation" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <NavLink href="/build" label="Build" />
      <NavLink href="/shop" label="Shop" />
      <NavLink href="/cart" label={cart.count ? `Cart (${cart.count})` : 'Cart'} />
      {account.user?.admin ? <NavLink href="/admin" label="Admin" /> : null}
      <NavLink href="/account" label={account.user ? 'Account' : 'Sign in'} />
    </View>
  );
  return (
    <View
      style={{
        backgroundColor: t.c.card,
        borderBottomWidth: t.id === 'pop' ? 3 : 1,
        borderBottomColor: t.c.line,
        paddingHorizontal: wide ? 24 : 16,
        paddingVertical: 8,
        gap: 8,
        zIndex: 2,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        {brand}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
          {wide ? <LookSwitcher /> : null}
          {links}
        </View>
      </View>
      {wide ? null : <LookSwitcher />}
    </View>
  );
}

function FootLink({ href, label }: { href: Path; label: string }) {
  const t = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
        <Text style={{ fontFamily: t.font.semi, fontSize: 15, color: t.c.ink, textDecorationLine: 'underline' }}>{label}</Text>
      </Pressable>
    </Link>
  );
}

export function Footer() {
  const t = useTheme();
  return (
    <View style={{ borderTopWidth: t.id === 'pop' ? 3 : 1, borderTopColor: t.c.line, backgroundColor: t.c.card, padding: 24, gap: 6, alignItems: 'center' }}>
      <Text style={{ fontFamily: t.font.display, fontSize: 17, color: t.c.ink }}>{BRAND}</Text>
      <Note style={{ textAlign: 'center' }}>Made to order. Every part snaps on and off by hand.</Note>
      <View accessibilityRole="navigation" accessibilityLabel="Policies" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        <FootLink href="/returns" label="Returns" />
        <FootLink href="/privacy" label="Privacy" />
        <FootLink href="/terms" label="Terms" />
      </View>
      <Note style={{ textAlign: 'center' }}>© 2026 {BRAND}</Note>
    </View>
  );
}

/** Page frame. `fixed` pages (the builder on a big screen) manage their own scrolling. */
export function Screen({ children, fixed }: { children: ReactNode; fixed?: boolean }) {
  const t = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: t.c.ground }, webBackground(t.groundImage)]}>
      <Header />
      {fixed ? (
        <View style={{ flex: 1 }}>{children}</View>
      ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ flexGrow: 1 }}>{children}</View>
          <Footer />
        </ScrollView>
      )}
    </View>
  );
}

/** Centres page content and stops it getting too wide. */
export function Wrap({ children, max = 1120, style }: { children: ReactNode; max?: number; style?: object }) {
  const wide = useWide(900);
  return <View style={[{ width: '100%', maxWidth: max, alignSelf: 'center', paddingHorizontal: wide ? 24 : 16 }, style]}>{children}</View>;
}

/** The backdrop behind a 3D cup. */
export function Stage({ children, style }: { children: ReactNode; style?: object }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.c.stage, overflow: 'hidden' }, webBackground(t.stageImage), style]}>{children}</View>;
}
