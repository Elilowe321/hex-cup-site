// Checkout: contact and shipping details, then off to the payment page.
// Cards are handled by Stripe's own page; this site never sees a card number.
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { api, ApiError } from '@/lib/api';
import { buildTotal, colorOf, CUP } from '@/lib/build';
import { money, PRICES } from '@/lib/prices';
import { useAccount } from '@/state/account';
import { useCart } from '@/state/cart';
import { useTheme } from '@/state/look';
import { Button, Card, Field, H1, H2, Note, P, useWide } from '@/ui/kit';
import { OrderSummary } from '@/ui/OrderSummary';
import { Screen, Wrap } from '@/ui/Screen';

type Form = { email: string; name: string; address1: string; address2: string; city: string; state: string; zip: string };
const EMPTY: Form = { email: '', name: '', address1: '', address2: '', city: '', state: '', zip: '' };

function check(f: Form): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter an email address, like name@example.com.';
  if (!f.name.trim()) e.name = 'Enter the name for the package.';
  if (!f.address1.trim()) e.address1 = 'Enter a street address.';
  if (!f.city.trim()) e.city = 'Enter a city.';
  if (!/^[A-Za-z]{2}$/.test(f.state.trim())) e.state = 'Use the two-letter state, like TX.';
  if (!/^\d{5}(-\d{4})?$/.test(f.zip.trim())) e.zip = 'Enter a 5-digit ZIP code.';
  return e;
}

export default function CheckoutPage() {
  const t = useTheme();
  const cart = useCart();
  const wide = useWide(900);
  const [typed, setForm] = useState<Form>(EMPTY);
  const [emailEdited, setEmailEdited] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const account = useAccount();
  const accountEmail = account.user?.email;
  // signed in: the email starts as the account's, until the customer types their own
  const form: Form = emailEdited ? typed : { ...typed, email: typed.email || accountEmail || '' };
  const set = (key: keyof Form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key === 'email') setEmailEdited(true);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  if (cart.ready && cart.items.length === 0) {
    return (
      <Screen>
        <Wrap max={640} style={{ paddingVertical: 64, gap: 16, alignItems: 'center' }}>
          <H1 style={{ textAlign: 'center' }}>Nothing to check out yet</H1>
          <P color={t.c.muted} style={{ textAlign: 'center' }}>
            Build a cup first, then come back here.
          </P>
          <Button label="Build your cup" href="/build" style={{ minWidth: 220 }} />
        </Wrap>
      </Screen>
    );
  }

  const submit = () => {
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length === 0) setStep('payment');
  };
  const errorCount = Object.values(errors).filter(Boolean).length;

  // The server works out the price itself, makes the order, and gives back the payment page's address.
  const pay = async () => {
    setPaying(true);
    setPayError('');
    try {
      const { url } = await api<{ url: string }>('/api/checkout', {
        body: {
          email: form.email.trim(),
          ship_to: { name: form.name, address1: form.address1, address2: form.address2, city: form.city, state: form.state, zip: form.zip },
          items: cart.items.map((i) => ({ build: i.build, qty: i.qty })),
        },
      });
      if (Platform.OS === 'web') window.location.assign(url);
      else await Linking.openURL(url);
    } catch (e) {
      setPayError(e instanceof ApiError ? e.message : 'Something went wrong. Nothing was charged. Please try again.');
      setPaying(false);
    }
  };

  const details = (
    <View style={{ gap: 16 }}>
      <Card>
        <H2>Contact</H2>
        <Field
          label="Email"
          value={form.email}
          onChangeText={set('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          inputMode="email"
        />
        <Note>We use this to contact you about your order.</Note>
      </Card>
      <Card>
        <H2>Ship to</H2>
        <Field label="Full name" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <Field label="Street address" value={form.address1} onChangeText={set('address1')} error={errors.address1} autoComplete="address-line1" />
        <Field label="Apartment, suite, unit" optional value={form.address2} onChangeText={set('address2')} autoComplete="address-line2" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Field label="City" value={form.city} onChangeText={set('city')} error={errors.city} style={{ flexGrow: 2, flexBasis: 200 }} />
          <Field
            label="State"
            value={form.state}
            onChangeText={set('state')}
            error={errors.state}
            autoCapitalize="characters"
            maxLength={2}
            style={{ flexGrow: 1, flexBasis: 90 }}
          />
          <Field
            label="ZIP code"
            value={form.zip}
            onChangeText={set('zip')}
            error={errors.zip}
            autoComplete="postal-code"
            inputMode="numeric"
            maxLength={10}
            style={{ flexGrow: 1, flexBasis: 120 }}
          />
        </View>
        <Note>Shipping within the United States only for now.</Note>
      </Card>
      {errorCount ? (
        <P color={t.c.error} strong>
          {errorCount === 1 ? 'One field needs fixing above.' : `${errorCount} fields need fixing above.`}
        </P>
      ) : null}
      <Button label="Continue to payment" onPress={submit} />
    </View>
  );

  const payment = (
    <View style={{ gap: 16 }}>
      <Card>
        <H2>Shipping to</H2>
        <P>
          {form.name}
          {'\n'}
          {form.address1}
          {form.address2 ? ', ' + form.address2 : ''}
          {'\n'}
          {form.city}, {form.state.toUpperCase()} {form.zip}
        </P>
        <Note>{form.email}</Note>
        <Button kind="plain" label="Change details" onPress={() => setStep('details')} style={{ alignSelf: 'flex-start' }} />
      </Card>
      <Card>
        <H2>Payment</H2>
        <P>You will pay on a secure page run by Stripe, then come straight back here.</P>
        <View accessibilityLiveRegion="polite">
          {payError ? (
            <P strong color={t.c.error}>
              {payError}
            </P>
          ) : null}
        </View>
        <Button kind="buy" label={paying ? 'Opening the payment page…' : `Pay ${money(cart.subtotal + PRICES.shipping)}`} onPress={pay} disabled={paying} />
        <Note>We never see or store your card details. By paying you agree to our terms and returns policy, linked at the bottom of this page.</Note>
      </Card>
    </View>
  );

  return (
    <Screen>
      <Wrap style={{ paddingVertical: wide ? 36 : 20, gap: 20 }}>
        <H1>Checkout</H1>
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch', gap: 20 }}>
          <View style={{ flex: wide ? 1 : undefined }}>{step === 'details' ? details : payment}</View>
          <View style={{ width: wide ? 380 : undefined, gap: 16 }}>
            <OrderSummary showShipping>
              <View style={{ gap: 6 }}>
                {cart.items.map((i) => (
                  <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                    <Note color={t.c.summaryNote} style={{ flex: 1 }}>
                      {i.qty} × {CUP.name}, {colorOf(i.build.color).name}
                    </Note>
                    <Note color={t.c.summaryNote}>{money(buildTotal(i.build) * i.qty)}</Note>
                  </View>
                ))}
              </View>
            </OrderSummary>
            <Button kind="plain" label="Back to cart" href="/cart" />
          </View>
        </View>
      </Wrap>
    </Screen>
  );
}
