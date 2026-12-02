// Where the link in a "reset your password" email lands: choose a new password.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/state/account';
import { useTheme } from '@/state/look';
import { Button, Card, Field, H1, Note, P } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

const MIN_PASSWORD = 10;

export default function ResetPage() {
  const t = useTheme();
  const account = useAccount();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setError('');
    setProblem('');
    setBusy(true);
    const failed = await account.resetPassword(token ?? '', password);
    setBusy(false);
    if (failed) setProblem(failed);
    else setDone(true);
  };

  let body;
  if (done) {
    body = (
      <View accessibilityLiveRegion="polite" style={{ gap: 20 }}>
        <P>Your password is changed and you are signed in. Anywhere else you were signed in has been signed out.</P>
        <Button label="Build a cup" href="/build" />
      </View>
    );
  } else if (!token) {
    body = (
      <>
        <P>This link is missing its code. Open the link from your email again, or ask for a new one.</P>
        <Button label="Send me a new link" href="/forgot" style={{ alignSelf: 'flex-start' }} />
      </>
    );
  } else {
    body = (
      <>
        <Card>
          <Field
            label="New password"
            value={password}
            onChangeText={setPassword}
            error={error}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            onSubmitEditing={submit}
          />
          <Note>At least {MIN_PASSWORD} characters. A few random words works well.</Note>
          <View accessibilityLiveRegion="polite">
            {problem ? (
              <P strong color={t.c.error}>
                {problem}
              </P>
            ) : null}
          </View>
          <Button label={busy ? 'One moment…' : 'Save new password'} onPress={submit} disabled={busy} />
        </Card>
        {problem ? <Button kind="plain" label="Send me a new link" href="/forgot" style={{ alignSelf: 'flex-start' }} /> : null}
      </>
    );
  }

  return (
    <Screen>
      <Wrap max={560} style={{ paddingVertical: 40, gap: 20 }}>
        <H1>{done ? 'Password changed' : 'Choose a new password'}</H1>
        {body}
      </Wrap>
    </Screen>
  );
}
