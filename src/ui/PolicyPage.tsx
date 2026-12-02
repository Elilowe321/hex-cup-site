// Lays out one policy page (Returns, Privacy, Terms) from the words in lib/policies.ts.
import { View } from 'react-native';

import { UPDATED, type Policy } from '@/lib/policies';
import { useTheme } from '@/state/look';

import { H1, H2, Note, P } from './kit';
import { Screen, Wrap } from './Screen';

export function PolicyPage({ policy }: { policy: Policy }) {
  const t = useTheme();
  return (
    <Screen>
      <Wrap max={720} style={{ paddingVertical: 40, gap: 24 }}>
        <View style={{ gap: 8 }}>
          <H1>{policy.title}</H1>
          <Note>Last updated {UPDATED}</Note>
        </View>
        <P>{policy.intro}</P>
        {policy.sections.map((s) => (
          <View key={s.heading} style={{ gap: 10 }}>
            <H2>{s.heading}</H2>
            {s.text?.map((line) => <P key={line}>{line}</P>)}
            {s.list ? (
              <View accessibilityRole="list" style={{ gap: 8 }}>
                {s.list.map((line) => (
                  <View key={line} accessibilityRole="listitem" style={{ flexDirection: 'row', gap: 10 }}>
                    <P aria-hidden color={t.c.muted}>
                      •
                    </P>
                    <P style={{ flex: 1 }}>{line}</P>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}
      </Wrap>
    </Screen>
  );
}
