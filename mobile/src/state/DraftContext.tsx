import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getConfig } from '../config';
import { emptyForm, type ScheduleDraft, type ScheduleForm } from '../domain/schedule';

type DraftValue = {
  draft: ScheduleDraft;
  setDraft: (draft: ScheduleDraft) => void;
  updateForm: (form: ScheduleForm) => void;
  resetDraft: () => void;
};

const DraftContext = createContext<DraftValue | null>(null);

function startingDraft(): ScheduleDraft {
  return getConfig().initialDraft ?? {form: emptyForm, generatedMessage: ''};
}

export function DraftProvider({children}: {children: ReactNode}) {
  const [draft, setDraftState] = useState<ScheduleDraft>(startingDraft);

  const setDraft = useCallback((next: ScheduleDraft) => {
    setDraftState(next);
  }, []);

  const updateForm = useCallback((form: ScheduleForm) => {
    setDraftState(current => ({...current, form}));
  }, []);

  const resetDraft = useCallback(() => {
    setDraftState({form: emptyForm, generatedMessage: ''});
  }, []);

  const value = useMemo(
    () => ({draft, setDraft, updateForm, resetDraft}),
    [draft, setDraft, updateForm, resetDraft],
  );

  return (
    <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
  );
}

export function useDraft(): DraftValue {
  const value = useContext(DraftContext);
  if (!value) {
    throw new Error('useDraft must be used within DraftProvider');
  }
  return value;
}
