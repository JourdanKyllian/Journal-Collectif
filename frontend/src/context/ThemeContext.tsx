"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

const THEME_PREF_KEY = "jc_web_theme_dark_mode";

interface ThemeContextType {
  isDark: boolean;
  toggleDarkMode: (enable?: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleDarkMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(THEME_PREF_KEY);
    const shouldBeDark = saved === "true";
    const timer = setTimeout(() => {
      setIsDark(shouldBeDark);
      document.documentElement.classList.toggle("dark", shouldBeDark);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const toggleDarkMode = useCallback((enable?: boolean) => {
    setIsDark((prev) => {
      const next = enable !== undefined ? enable : !prev;
      localStorage.setItem(THEME_PREF_KEY, next ? "true" : "false");
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ isDark, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
