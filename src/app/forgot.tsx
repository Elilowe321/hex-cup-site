// "Forgot your password": asks for the email and has the server send a reset link.
import { useState } from 'react';
import { View } from 'react-native';

import { api, ApiError } from '@/lib/api';
import { useTheme } from '@/state/look';
import { Button, Card, Field, H1, Note, P } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

export default function ForgotPage() {
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const submit = async () => {
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Enter an email address, like name@example.com.');
      return;
    }
    setError('');
    setProblem('');
    setBusy(true);
    try {
      await api('/api/auth/forgot', { body: { email: clean } });
      setSentTo(clean);
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
    }
    setBusy(false);
  };

  return (
    <Screen>
      <Wrap max={560} style={{ paddingVertical: 40, gap: 20 }}>
        <H1>{sentTo ? 'Check your email' : 'Forgot your password?'}</H1>
        {sentTo ? (
          <View accessibilityLiveRegion="polite" style={{ gap: 20 }}>
            <P>
              If there is an account for {sentTo}, we have sent it a link to choose a new password. The link works for one hour.
            </P>
            <Note>Nothing after a few minutes? Check your spam folder, and that the email address is the one you signed up with.</Note>
            <Button kind="plain" label="Back to sign in" href="/account" style={{ alignSelf: 'flex-start' }} />
          </View>
        ) : (
          <>
            <P color={t.c.muted}>Enter the email you signed up with and we will send you a link to choose a new password.</P>
            <Card>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                error={error}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                inputMode="email"
                onSubmitEditing={submit}
              />
              <View accessibilityLiveRegion="polite">
                {problem ? (
                  <P strong color={t.c.error}>
                    {problem}
                  </P>
                ) : null}
              </View>
              <Button label={busy ? 'One moment…' : 'Email me a link'} onPress={submit} disabled={busy} />
            </Card>
            <Button kind="plain" label="Back to sign in" href="/account" style={{ alignSelf: 'flex-start' }} />
          </>
        )}
      </Wrap>
    </Screen>
  );
}
