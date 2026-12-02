// Sign in, create an account, or sign out.
import { useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/state/account';
import { useTheme } from '@/state/look';
import { Button, Card, Field, H1, H2, Note, P, Seg } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

const MIN_PASSWORD = 10;

export default function AccountPage() {
  const t = useTheme();
  const account = useAccount();
  const [mode, setMode] = useState<'in' | 'new'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  if (!account.ready) return <Screen>{null}</Screen>;

  if (account.user) {
    return (
      <Screen>
        <Wrap max={560} style={{ paddingVertical: 40, gap: 20 }}>
          <H1>Your account</H1>
          <Card>
            <H2>Signed in</H2>
            <P>{account.user.email}</P>
            <Button kind="plain" label="Sign out" onPress={account.logout} style={{ alignSelf: 'flex-start' }} />
          </Card>
          {account.user.admin ? <Button label="Admin dashboard" href="/admin" /> : null}
          <Button kind={account.user.admin ? 'plain' : 'cta'} label="Build a cup" href="/build" />
        </Wrap>
      </Screen>
    );
  }

  const submit = async () => {
    const found: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = 'Enter an email address, like name@example.com.';
    if (!password) found.password = 'Enter your password.';
    else if (mode === 'new' && password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrors(found);
    if (found.email || found.password) return;
    setBusy(true);
    const problem = mode === 'new' ? await account.register(email.trim(), password) : await account.login(email.trim(), password);
    setBusy(false);
    if (problem) setErrors({ form: problem });
    else setPassword('');
  };

  return (
    <Screen>
      <Wrap max={560} style={{ paddingVertical: 40, gap: 20 }}>
        <H1>{mode === 'new' ? 'Create an account' : 'Sign in'}</H1>
        <Seg
          wide
          label="Sign in or create an account"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setErrors({});
          }}
          options={[
            { value: 'in' as const, label: 'Sign in' },
            { value: 'new' as const, label: 'Create account' },
          ]}
        />
        <Card>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            inputMode="email"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
            onSubmitEditing={submit}
          />
          {mode === 'new' ? <Note>At least {MIN_PASSWORD} characters. A few random words works well.</Note> : null}
          <View accessibilityLiveRegion="polite">
            {errors.form ? (
              <P strong color={t.c.error}>
                {errors.form}
              </P>
            ) : null}
          </View>
          <Button label={busy ? 'One moment…' : mode === 'new' ? 'Create account' : 'Sign in'} onPress={submit} disabled={busy} />
          {mode === 'in' ? <Button kind="plain" label="Forgot your password?" href="/forgot" style={{ alignSelf: 'flex-start' }} /> : null}
        </Card>
        <Note>You do not need an account to build a cup or check out.</Note>
      </Wrap>
    </Screen>
  );
}
