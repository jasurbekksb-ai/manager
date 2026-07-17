import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { Appearance } from 'react-native';
import translations, { Language, TranslationKey } from '@/constants/i18n';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Task {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  isBreak: boolean;
  alarmEnabled: boolean;
}

export interface ScheduledTask extends Task {
  startMinutes: number; // minutes from midnight
  endMinutes: number;
}

export interface Profile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  goal: string;
}

export type Theme = 'auto' | 'light' | 'dark';
export type AlarmSound = 'vibration' | 'bell' | 'chime' | 'silent';

interface AppContextValue {
  isReady: boolean;
  hasSelectedLanguage: boolean;
  profile: Profile | null;
  language: Language;
  theme: Theme;
  alarmSound: AlarmSound;
  tasks: Task[];
  dayStartHour: number;
  dayStartMinute: number;
  googleAccount: string | null;
  taskDurationOverrides: Record<string, number>;
  scheduledTasks: ScheduledTask[];
  setLanguage: (lang: Language) => void;
  markLanguageSelected: () => void;
  setProfile: (profile: Profile) => void;
  setTheme: (theme: Theme) => void;
  setAlarmSound: (sound: AlarmSound) => void;
  setDayStart: (hour: number, minute: number) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  moveTaskUp: (id: string) => void;
  moveTaskDown: (id: string) => void;
  setGoogleAccount: (email: string | null) => void;
  addTimeOverride: (taskId: string, extraMinutes: number) => void;
  resetOverrides: () => void;
  t: (key: TranslationKey) => string;
}

// ── Default tasks (24h plan) ─────────────────────────────────────────────────

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).slice(2, 9);
}

const DEFAULT_TASKS: Task[] = [
  { id: 'dt1', name: 'Wake Up & Freshen Up', description: 'Brush teeth, wash face, make your bed', durationMinutes: 60, isBreak: false, alarmEnabled: true },
  { id: 'dt2', name: 'Breakfast', description: 'Have a nutritious breakfast', durationMinutes: 30, isBreak: true, alarmEnabled: true },
  { id: 'dt3', name: 'Morning Workout', description: 'Exercise or stretching session', durationMinutes: 45, isBreak: false, alarmEnabled: true },
  { id: 'dt4', name: 'Work / Study', description: 'Deep focus session — eliminate distractions', durationMinutes: 120, isBreak: false, alarmEnabled: true },
  { id: 'dt5', name: 'Short Break', description: 'Rest your eyes, stretch, hydrate', durationMinutes: 15, isBreak: true, alarmEnabled: false },
  { id: 'dt6', name: 'Work / Study', description: 'Continue your productive work', durationMinutes: 120, isBreak: false, alarmEnabled: true },
  { id: 'dt7', name: 'Lunch', description: 'Have lunch, step away from screens', durationMinutes: 60, isBreak: true, alarmEnabled: true },
  { id: 'dt8', name: 'Afternoon Work', description: 'Wrap up tasks for the day', durationMinutes: 90, isBreak: false, alarmEnabled: true },
  { id: 'dt9', name: 'Break', description: 'Short walk or light rest', durationMinutes: 15, isBreak: true, alarmEnabled: false },
  { id: 'dt10', name: 'Evening Activity', description: 'Walk, hobby, or light sport', durationMinutes: 45, isBreak: false, alarmEnabled: false },
  { id: 'dt11', name: 'Dinner', description: 'Enjoy dinner with family or friends', durationMinutes: 60, isBreak: true, alarmEnabled: true },
  { id: 'dt12', name: 'Personal Time', description: 'Read, relax, or spend time with loved ones', durationMinutes: 120, isBreak: true, alarmEnabled: false },
  { id: 'dt13', name: 'Wind Down', description: 'Prepare for sleep — no screens', durationMinutes: 60, isBreak: false, alarmEnabled: false },
  { id: 'dt14', name: 'Sleep', description: 'Rest and recover for tomorrow', durationMinutes: 600, isBreak: false, alarmEnabled: true },
];

// ── Storage helpers ──────────────────────────────────────────────────────────

const STORAGE_KEY = '@dayflow/state';

interface PersistedState {
  hasSelectedLanguage: boolean;
  profile: Profile | null;
  language: Language;
  theme: Theme;
  alarmSound: AlarmSound;
  tasks: Task[];
  dayStartHour: number;
  dayStartMinute: number;
  googleAccount: string | null;
}

const DEFAULT_STATE: PersistedState = {
  hasSelectedLanguage: false,
  profile: null,
  language: 'en',
  theme: 'auto',
  alarmSound: 'vibration',
  tasks: DEFAULT_TASKS,
  dayStartHour: 6,
  dayStartMinute: 0,
  googleAccount: null,
};

// ── Schedule computation ─────────────────────────────────────────────────────

export function computeSchedule(
  tasks: Task[],
  overrides: Record<string, number>,
  dayStartHour: number,
  dayStartMinute: number,
): ScheduledTask[] {
  let cur = dayStartHour * 60 + dayStartMinute;
  return tasks.map((task) => {
    const extra = overrides[task.id] ?? 0;
    const duration = task.durationMinutes + extra;
    const start = cur;
    const end = start + duration;
    cur = end;
    return { ...task, durationMinutes: duration, startMinutes: start, endMinutes: end };
  });
}

// ── Context ──────────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [taskDurationOverrides, setTaskDurationOverrides] = useState<Record<string, number>>({});

  // Load from storage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved: Partial<PersistedState> = JSON.parse(raw);
          setState((prev) => ({ ...prev, ...saved }));
          // Apply theme
          const theme = saved.theme ?? 'auto';
          if (typeof Appearance.setColorScheme === 'function') {
            Appearance.setColorScheme(theme === 'auto' ? null : theme);
          }
        }
      } catch (e) {
        // ignore
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  // Persist on change
  const persist = useCallback((s: PersistedState) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(s)).catch(() => {});
  }, []);

  const update = useCallback((partial: Partial<PersistedState>) => {
    setState((prev) => {
      const next = { ...prev, ...partial };
      persist(next);
      return next;
    });
  }, [persist]);

  // Scheduled tasks (with overrides applied)
  const scheduledTasks = useMemo(
    () => computeSchedule(state.tasks, taskDurationOverrides, state.dayStartHour, state.dayStartMinute),
    [state.tasks, taskDurationOverrides, state.dayStartHour, state.dayStartMinute],
  );

  // Translation function
  const t = useCallback(
    (key: TranslationKey): string => {
      const lang = state.language;
      return (translations[lang] as Record<string, string>)[key] ?? (translations.en as Record<string, string>)[key] ?? key;
    },
    [state.language],
  );

  const value = useMemo<AppContextValue>(() => ({
    isReady,
    hasSelectedLanguage: state.hasSelectedLanguage,
    profile: state.profile,
    language: state.language,
    theme: state.theme,
    alarmSound: state.alarmSound,
    tasks: state.tasks,
    dayStartHour: state.dayStartHour,
    dayStartMinute: state.dayStartMinute,
    googleAccount: state.googleAccount,
    taskDurationOverrides,
    scheduledTasks,
    t,

    setLanguage(lang) { update({ language: lang }); },
    markLanguageSelected() { update({ hasSelectedLanguage: true }); },

    setProfile(profile) { update({ profile }); },

    setTheme(theme) {
      update({ theme });
      if (typeof Appearance.setColorScheme === 'function') {
        Appearance.setColorScheme(theme === 'auto' ? null : theme);
      }
    },

    setAlarmSound(alarmSound) { update({ alarmSound }); },

    setDayStart(hour, minute) { update({ dayStartHour: hour, dayStartMinute: minute }); },

    addTask(task) {
      const newTask = { ...task, id: genId() };
      // Insert before last task (sleep) if tasks exist
      setState((prev) => {
        const list = [...prev.tasks];
        const insertAt = list.length > 0 ? list.length - 1 : 0;
        list.splice(insertAt, 0, newTask);
        const next = { ...prev, tasks: list };
        persist(next);
        return next;
      });
    },

    updateTask(id, updates) {
      setState((prev) => {
        const tasks = prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t));
        const next = { ...prev, tasks };
        persist(next);
        return next;
      });
    },

    deleteTask(id) {
      setState((prev) => {
        const tasks = prev.tasks.filter((t) => t.id !== id);
        const next = { ...prev, tasks };
        persist(next);
        return next;
      });
    },

    moveTaskUp(id) {
      setState((prev) => {
        const tasks = [...prev.tasks];
        const idx = tasks.findIndex((t) => t.id === id);
        if (idx <= 0) return prev;
        [tasks[idx - 1], tasks[idx]] = [tasks[idx], tasks[idx - 1]];
        const next = { ...prev, tasks };
        persist(next);
        return next;
      });
    },

    moveTaskDown(id) {
      setState((prev) => {
        const tasks = [...prev.tasks];
        const idx = tasks.findIndex((t) => t.id === id);
        if (idx < 0 || idx >= tasks.length - 1) return prev;
        [tasks[idx], tasks[idx + 1]] = [tasks[idx + 1], tasks[idx]];
        const next = { ...prev, tasks };
        persist(next);
        return next;
      });
    },

    setGoogleAccount(email) { update({ googleAccount: email }); },

    addTimeOverride(taskId, extraMinutes) {
      setTaskDurationOverrides((prev) => ({
        ...prev,
        [taskId]: (prev[taskId] ?? 0) + extraMinutes,
      }));
    },

    resetOverrides() { setTaskDurationOverrides({}); },
  }), [isReady, state, taskDurationOverrides, scheduledTasks, t, update, persist]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
