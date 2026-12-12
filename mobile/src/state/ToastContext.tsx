import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme/tokens';
import { type } from '../theme/type';

type ToastTone = 'success' | 'error';

type ToastItem = {
  id: number;
  message: string;
  tone: ToastTone;
};

type ToastValue = {
  showToast: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({children}: {children: ReactNode}) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      setToast({id: Date.now(), message, tone});
      timer.current = setTimeout(() => {
        setToast(null);
        timer.current = null;
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const value = useMemo(() => ({showToast}), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.host}>
        {children}
        {toast ? (
          <Pressable
            accessibilityRole="alert"
            onPress={dismiss}
            style={[
              styles.toast,
              {top: insets.top + space.sm},
              toast.tone === 'error' ? styles.error : styles.success,
            ]}>
            <Text style={styles.message}>{toast.message}</Text>
          </Pressable>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return value;
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
  toast: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderLeftWidth: 3,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    zIndex: 20,
  },
  success: {
    borderLeftColor: colors.sage,
  },
  error: {
    borderLeftColor: colors.danger,
  },
  message: {
    ...type.medium,
    color: colors.ink,
  },
});
