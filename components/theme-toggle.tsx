'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTheme } from '../lib/theme-context';
import { SPRING_SNAPPY } from './motion-primitives';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && theme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={(e) => toggleTheme(e)}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.9 }}
      transition={SPRING_SNAPPY}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`theme-toggle-btn inline-flex items-center justify-center w-9 h-9 rounded-full border border-stone-200 bg-white text-zinc-700 hover:text-zinc-900 hover:border-stone-300 shadow-xs transition-colors duration-200 overflow-hidden ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -70, opacity: 0, scale: 0.55 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 70, opacity: 0, scale: 0.55 }}
            transition={{ duration: 0.22 }}
            className="flex items-center justify-center"
          >
            <Sun className="w-4 h-4 text-amber-400" />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 70, opacity: 0, scale: 0.55 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -70, opacity: 0, scale: 0.55 }}
            transition={{ duration: 0.22 }}
            className="flex items-center justify-center"
          >
            <Moon className="w-4 h-4 text-zinc-700" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
