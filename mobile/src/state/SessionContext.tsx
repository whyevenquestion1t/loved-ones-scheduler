import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getConfig } from '../config';

const EMAIL_KEY = 'lovedones.email';

type SessionValue = {
  email: string | null;
  ready: boolean;
  setEmail: (email: string) => Promise<void>;
  clearEmail: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({children}: {children: ReactNode}) {
  const initial = getConfig().initialEmail;
  const [email, setEmailState] = useState<string | null>(
    initial === undefined ? null : initial,
  );
  const [ready, setReady] = useState(initial !== undefined);

  useEffect(() => {
    if (initial !== undefined) {
      const persist = initial
        ? AsyncStorage.setItem(EMAIL_KEY, initial)
        : AsyncStorage.removeItem(EMAIL_KEY);
      persist.catch(() => undefined);
      return;
    }

    let cancelled = false;
    AsyncStorage.getItem(EMAIL_KEY)
      .then(value => {
        if (!cancelled) {
          setEmailState(value);
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  const setEmail = useCallback(async (value: string) => {
    const next = value.trim();
    await AsyncStorage.setItem(EMAIL_KEY, next);
    setEmailState(next);
  }, []);

  const clearEmail = useCallback(async () => {
    await AsyncStorage.removeItem(EMAIL_KEY);
    setEmailState(null);
  }, []);

  const value = useMemo(
    () => ({email, ready, setEmail, clearEmail}),
    [email, ready, setEmail, clearEmail],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return value;
}
