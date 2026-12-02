// Phone-app version of the cup preview. The live 3D preview is only built for
// the website so far (see CupView.web.tsx); the app shows a simple stand-in.
import type { Ref } from 'react';
import { Text, View } from 'react-native';

import { colorOf, type Build } from '@/lib/build';
import { useTheme } from '@/state/look';

export type CupHandle = {
  beginTrayDrag: (id: string, x: number, y: number) => void;
  snapshot: () => string | null;
};

type Props = {
  build: Build;
  interactive?: boolean;
  showProps?: boolean;
  armed?: string | null;
  onChange?: (change: Partial<Build>) => void;
  ref?: Ref<CupHandle>;
};

export function CupView({ build }: Props) {
  const theme = useTheme();
  const color = colorOf(build.color);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
      <View style={{ width: 120, height: 150, borderRadius: 18, backgroundColor: color.hex, borderWidth: 2, borderColor: theme.c.ink }} />
      <Text style={{ fontFamily: theme.font.body, fontSize: 16, color: theme.c.ink, textAlign: 'center' }}>
        {color.name}. The 3D preview is on the website.
      </Text>
    </View>
  );
}
