// Who is signed in. The sign-in itself is a cookie the server sets; page
// scripts (including this one) cannot read it, they can only ask "who am I".
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { api, ApiError } from '@/lib/api';

type User = { email: string; admin: boolean };
type AccountValue = {
  ready: boolean; // false until the server has answered "who am I"
  user: User | null;
  /** Each returns an error message to show, or null if it worked. */
  register: (email: string, password: string) => Promise<string | null>;
  login: (email: string, password: string) => Promise<string | null>;
  /** Uses the code from a reset email to set a new password, and signs in. */
  resetPassword: (token: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
};

const AccountContext = createContext<AccountValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<User>('/api/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const send = async (path: string, body: object): Promise<string | null> => {
    try {
      setUser(await api<User>(path, { body }));
      return null;
    } catch (e) {
      return e instanceof ApiError ? e.message : 'Something went wrong. Please try again.';
    }
  };

  const value: AccountValue = {
    ready,
    user,
    register: (email, password) => send('/api/auth/register', { email, password }),
    login: (email, password) => send('/api/auth/login', { email, password }),
    resetPassword: (token, password) => send('/api/auth/reset', { token, password }),
    logout: async () => {
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } finally {
        setUser(null);
      }
    },
  };

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const v = useContext(AccountContext);
  if (!v) throw new Error('useAccount must be used inside AccountProvider');
  return v;
}
