import { motion } from 'motion/react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';

interface ThemeSwitchProps {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  variant?: 'segmented' | 'compact';
}

const OPTIONS: { id: ThemeMode; label: string; icon: typeof Monitor }[] = [
  { id: 'auto', label: 'Otomatis', icon: Monitor },
  { id: 'light', label: 'Siang', icon: Sun },
  { id: 'dark', label: 'Malam', icon: Moon },
];

export function ThemeSwitch({
  mode,
  onChange,
  variant = 'segmented',
}: ThemeSwitchProps) {
  if (variant === 'compact') {
    const nextMode: ThemeMode =
      mode === 'auto' ? 'dark' : mode === 'dark' ? 'light' : 'auto';
    const current = OPTIONS.find((o) => o.id === mode) || OPTIONS[0];
    const Icon = current.icon;

    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={() => onChange(nextMode)}
        aria-label={`Mode tampilan: ${current.label}. Ketuk untuk mengganti.`}
        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        <Icon className="w-3.5 h-3.5" />
        <span>{current.label}</span>
      </motion.button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Mode tampilan"
      className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-lg"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {active && (
              <motion.span
                layoutId="theme-switch-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
              />
            )}
            <Icon className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
