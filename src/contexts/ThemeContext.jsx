import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({
  theme: 'system',
  setTheme: () => {},
  isDark: false,
});

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('system');
  const [isDark, setIsDark] = useState(false);

  // Fonction pour appliquer le thème
  const applyTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    
    const root = document.documentElement;
    const body = document.body;
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldBeDark = newTheme === 'dark' || (newTheme === 'system' && prefersDark);
    
    // Appliquer la classe dark à la racine ET au body
    root.classList.toggle('dark', shouldBeDark);
    body.classList.toggle('dark', shouldBeDark);
    
    // S'assurer que la couleur de fond de base est correcte
    if (shouldBeDark) {
      body.style.backgroundColor = '#111827'; // gray-900
      body.style.color = '#f9fafb'; // gray-50
    } else {
      body.style.backgroundColor = '#ffffff';
      body.style.color = '#111827';
    }
    
    setIsDark(shouldBeDark);
  };

  // Initialiser le thème au chargement
  useEffect(() => {
    const stored = localStorage.getItem('theme') || 'system';
    applyTheme(stored);
  }, []);

  // Écouter les changements de préférence du système
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const value = {
    theme,
    setTheme: applyTheme,
    isDark,
    toggleTheme: () => {
      applyTheme(isDark ? 'light' : 'dark');
    },
    isSystemTheme: theme === 'system',
  };

  return (
    <ThemeContext.Provider value={value}>
      <div className={isDark ? 'dark' : ''}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
};
