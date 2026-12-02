// Shared building blocks. Each one styles itself from the current look.
import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import type { Theme } from '@/lib/themes';
import { useTheme } from '@/state/look';

/** A CSS background picture. Only the website can draw these. */
export function webBackground(image: string | undefined): ViewStyle | null {
  if (!image || Platform.OS !== 'web') return null;
  return { backgroundImage: image } as unknown as ViewStyle;
}

export function useWide(min = 920): boolean {
  return useWindowDimensions().width >= min;
}

// ---------- Text ----------
type TextProps = { children: ReactNode; style?: StyleProp<TextStyle>; color?: string };

export function H1({ children, style, color, size }: TextProps & { size?: number }) {
  const t = useTheme();
  const fontSize = size ?? t.h1;
  return (
    <Text
      accessibilityRole="header"
      aria-level={1}
      style={[
        { fontFamily: t.font.display, fontSize, lineHeight: fontSize * 1.1, color: color ?? t.c.ink },
        t.upper && { textTransform: 'uppercase' },
        style,
      ]}>
      {children}
    </Text>
  );
}
export function H2({ children, style, color, size }: TextProps & { size?: number }) {
  const t = useTheme();
  const fontSize = size ?? t.h2;
  return (
    <Text
      accessibilityRole="header"
      aria-level={2}
      style={[
        { fontFamily: t.font.heading, fontSize, lineHeight: fontSize * 1.2, color: color ?? t.c.ink },
        t.upper && { textTransform: 'uppercase' },
        style,
      ]}>
      {children}
    </Text>
  );
}
export function P({ children, style, color, strong }: TextProps & { strong?: boolean }) {
  const t = useTheme();
  return (
    <Text style={[{ fontFamily: strong ? t.font.semi : t.font.body, fontSize: 16, lineHeight: 23, color: color ?? t.c.ink }, style]}>
      {children}
    </Text>
  );
}
export function Note({ children, style, color }: TextProps) {
  const t = useTheme();
  return <Text style={[{ fontFamily: t.font.body, fontSize: 14, lineHeight: 20, color: color ?? t.c.muted }, style]}>{children}</Text>;
}

// ---------- Card ----------
export function Card({ children, summary, style }: { children: ReactNode; summary?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: summary ? t.c.summaryBg : t.c.card,
          borderWidth: t.cardBorder,
          borderColor: summary && t.id !== 'pop' ? t.c.summaryBg : t.c.line,
          borderRadius: t.r.card,
          padding: 18,
          gap: 12,
        },
        t.cardShadow ? { boxShadow: t.cardShadow } : null,
        style,
      ]}>
      {children}
    </View>
  );
}

// ---------- Buttons ----------
type ButtonKind = 'cta' | 'buy' | 'plain';
type ButtonProps = {
  label: string;
  kind?: ButtonKind;
  onPress?: () => void;
  href?: Href;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

function buttonLook(t: Theme, kind: ButtonKind) {
  if (kind === 'plain') {
    return { bg: t.c.control, ink: t.c.ink, border: t.controlBorder, borderColor: t.c.lineStrong, shadow: t.controlShadow, radius: t.r.control, height: 44, font: t.font.semi, size: 16, upper: false };
  }
  const bg = kind === 'buy' ? t.c.buyBg : t.c.ctaBg;
  const ink = kind === 'buy' ? t.c.buyInk : t.c.ctaInk;
  return { bg, ink, border: t.id === 'pop' ? 3 : 0, borderColor: t.c.ink, shadow: t.buttonShadow, radius: t.r.button, height: 52, font: t.font.button, size: 17, upper: t.upper };
}

export function Button({ label, kind = 'cta', onPress, href, disabled, style }: ButtonProps) {
  const t = useTheme();
  const k = buttonLook(t, kind);
  const look = (pressed: boolean): StyleProp<ViewStyle> => [
    {
      minHeight: k.height,
      paddingHorizontal: 20,
      borderRadius: k.radius,
      backgroundColor: k.bg,
      borderWidth: k.border,
      borderColor: k.borderColor,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: disabled ? 0.5 : 1,
    },
    k.shadow && !pressed ? { boxShadow: k.shadow } : null,
    pressed && t.pressShift ? { transform: [{ translateX: t.pressShift }, { translateY: t.pressShift }] } : null,
    pressed && !t.pressShift ? { opacity: 0.85 } : null,
    style,
  ];
  const body = (
    <Pressable
      accessibilityRole={href ? 'link' : 'button'}
      disabled={disabled}
      onPress={onPress}
      // A link wraps this button and can only pass on a plain style, not a "pressed" function.
      style={href ? StyleSheet.flatten(look(false)) : ({ pressed }) => look(pressed)}>
      <Text style={[{ fontFamily: k.font, fontSize: k.size, color: k.ink, textAlign: 'center' }, k.upper && { textTransform: 'uppercase' }]}>
        {label}
      </Text>
    </Pressable>
  );
  return href ? (
    <Link href={href} asChild>
      {body}
    </Link>
  ) : (
    body
  );
}

/** One option button: used by Seg, the stepper arrows and the look switcher. */
export function Option({
  label,
  selected,
  onPress,
  pill,
  grow,
  minWidth = 76,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  pill?: boolean;
  grow?: boolean;
  minWidth?: number;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-pressed={selected === undefined ? undefined : selected}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minWidth,
          minHeight: 44,
          paddingHorizontal: 14,
          borderRadius: pill ? t.r.pill : t.r.control,
          borderWidth: t.controlBorder,
          borderColor: selected ? t.c.selectedBorder : t.c.lineStrong,
          backgroundColor: selected ? t.c.selectedBg : t.c.control,
          alignItems: 'center',
          justifyContent: 'center',
        },
        grow && { flexGrow: 1, flexBasis: 140, minHeight: 48 },
        t.controlShadow && !selected && !pressed ? { boxShadow: t.controlShadow } : null,
        t.pressShift && (selected || pressed) ? { transform: [{ translateX: t.pressShift }, { translateY: t.pressShift }] } : null,
        pressed && !t.pressShift ? { opacity: 0.8 } : null,
      ]}>
      <Text style={{ fontFamily: t.font.semi, fontSize: 16, color: selected ? t.c.selectedInk : t.c.ink, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export function Seg<V extends string | number>({
  options,
  value,
  onChange,
  wide,
  label,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  wide?: boolean;
  label: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Option key={String(o.value)} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} grow={wide} />
      ))}
    </View>
  );
}

export function Stepper({
  text,
  onLess,
  onMore,
  lessLabel,
  moreLabel,
  minText = 92,
}: {
  text: string;
  onLess: () => void;
  onMore: () => void;
  lessLabel: string;
  moreLabel: string;
  minText?: number;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Option label="‹" minWidth={44} onPress={onLess} accessibilityLabel={lessLabel} />
      <Text aria-live="polite" style={{ minWidth: minText, textAlign: 'center', fontFamily: t.font.semi, fontSize: 16, color: t.c.ink }}>
        {text}
      </Text>
      <Option label="›" minWidth={44} onPress={onMore} accessibilityLabel={moreLabel} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, style]}>
      {children}
    </View>
  );
}

// ---------- Form field ----------
export function Field({
  label,
  error,
  optional,
  style,
  ...input
}: TextInputProps & { label: string; error?: string; optional?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      <Text style={{ fontFamily: t.font.semi, fontSize: 15, color: t.c.ink }}>
        {label}
        {optional ? <Text style={{ fontFamily: t.font.body, color: t.c.muted }}> (optional)</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        aria-invalid={error ? true : undefined}
        placeholderTextColor={t.c.muted}
        {...input}
        style={{
          minHeight: 48,
          paddingHorizontal: 14,
          borderRadius: t.id === 'beach' ? 14 : t.r.control,
          borderWidth: Math.max(t.controlBorder, error ? 2 : 1),
          borderColor: error ? t.c.error : t.c.lineStrong,
          backgroundColor: t.c.control,
          color: t.c.ink,
          fontFamily: t.font.body,
          fontSize: 16,
        }}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: t.font.medium, fontSize: 14, color: t.c.error }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
