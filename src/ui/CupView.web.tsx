// The live 3D cup, for the website.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Text, View } from 'react-native';

import type { Build } from '@/lib/build';
import { useTheme } from '@/state/look';
import { createCupScene, loadParts, type CupScene } from '@/three/cupScene';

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

export function CupView({ build, interactive = true, showProps = true, armed = null, onChange, ref }: Props) {
  const theme = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CupScene | null>(null);
  const onChangeRef = useRef(onChange);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    loadParts()
      .then((parts) => {
        if (cancelled || !canvasRef.current) return;
        sceneRef.current = createCupScene(canvasRef.current, parts, {
          interactive,
          onChange: (c) => onChangeRef.current?.(c),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [interactive]);

  useEffect(() => {
    if (status === 'ready') sceneRef.current?.setBuild(build, showProps);
  }, [status, build, showProps]);

  useEffect(() => {
    if (status === 'ready') sceneRef.current?.setArmed(armed);
  }, [status, armed]);

  useImperativeHandle(ref, () => ({
    beginTrayDrag: (id, x, y) => sceneRef.current?.beginTrayDrag(id, x, y),
    snapshot: () => sceneRef.current?.snapshot() ?? null,
  }));

  return (
    <View style={{ flex: 1 }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <canvas
          ref={canvasRef}
          aria-label={interactive ? 'Your cup in 3D. Drag to spin it.' : 'The cup, turning slowly.'}
          role="img"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            touchAction: interactive ? 'none' : 'auto',
            cursor: interactive ? 'grab' : 'default',
          }}
        />
      </div>
      {status !== 'ready' && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontFamily: theme.font.body, fontSize: 16, color: theme.c.ink, textAlign: 'center' }}>
            {status === 'loading' ? 'Loading the 3D preview…' : 'The 3D preview could not start in this browser.'}
          </Text>
        </View>
      )}
    </View>
  );
}
