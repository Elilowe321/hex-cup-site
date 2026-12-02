import { useTheme } from '@/state/look';
import { Button, H1, P } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

export default function NotFound() {
  const t = useTheme();
  return (
    <Screen>
      <Wrap max={640} style={{ paddingVertical: 64, gap: 16, alignItems: 'center' }}>
        <H1 style={{ textAlign: 'center' }}>That page is not here</H1>
        <P color={t.c.muted} style={{ textAlign: 'center' }}>
          The link may be old or mistyped.
        </P>
        <Button label="Go to the home page" href="/" style={{ minWidth: 220 }} />
      </Wrap>
    </Screen>
  );
}
