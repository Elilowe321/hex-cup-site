// Remembers which look (Clean, Pop, Night, Beach) the visitor picked.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { LOOK_IDS, THEMES, type LookId, type Theme } from '@/lib/themes';

const KEY = 'hexLook';
type LookValue = { look: LookId; theme: Theme; setLook: (id: LookId) => void };
const LookContext = createContext<LookValue>({ look: 'clean', theme: THEMES.clean, setLook: () => {} });

function isLook(v: unknown): v is LookId {
  return typeof v === 'string' && (LOOK_IDS as string[]).includes(v);
}

// A link can force a look: any page with ?look=night
function lookFromLink(): LookId | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('look');
  return isLook(v) ? v : null;
}

export function LookProvider({ children }: { children: ReactNode }) {
  const [look, setLookState] = useState<LookId>(() => lookFromLink() ?? 'clean');

  useEffect(() => {
    if (lookFromLink()) return;
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (isLook(saved)) setLookState(saved);
      })
      .catch(() => {});
  }, []);

  const setLook = (id: LookId) => {
    setLookState(id);
    AsyncStorage.setItem(KEY, id).catch(() => {});
  };

  return <LookContext.Provider value={{ look, theme: THEMES[look], setLook }}>{children}</LookContext.Provider>;
}

export function useLook(): LookValue {
  return useContext(LookContext);
}
export function useTheme(): Theme {
  return useContext(LookContext).theme;
}
