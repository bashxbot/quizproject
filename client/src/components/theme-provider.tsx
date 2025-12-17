import { useEffect } from 'react';
import { useQuizStore } from '@/lib/store';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isDarkMode = useQuizStore((state) => state.isDarkMode);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  return <>{children}</>;
}
