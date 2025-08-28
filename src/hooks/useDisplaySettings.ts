import { useState, useEffect } from 'react';

// Reutiliza os tipos definidos anteriormente
export type Theme = 'light' | 'dark' | 'sepia';
export type FontFamily = 'sans' | 'serif' | 'mono';

// Interface para o valor de retorno do hook
export interface DisplaySettings {
  theme: Theme;
  fontSize: number;
  fontFamily: FontFamily;
  handleThemeChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  handleFontSizeChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleFontFamilyChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
}

// Chaves para localStorage
const STORAGE_KEYS = {
  THEME: 'rsvp-reader-theme',
  FONT_SIZE: 'rsvp-reader-font-size',
  FONT_FAMILY: 'rsvp-reader-font-family'
};

// Valores padrão
const DEFAULT_VALUES = {
  THEME: 'light' as Theme,
  FONT_SIZE: 64,
  FONT_FAMILY: 'sans' as FontFamily
};

export function useDisplaySettings(): DisplaySettings {
  // Inicializa os estados com valores do localStorage ou valores padrão
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    return (savedTheme as Theme) || DEFAULT_VALUES.THEME;
  });
  
  const [fontSize, setFontSize] = useState<number>(() => {
    const savedFontSize = localStorage.getItem(STORAGE_KEYS.FONT_SIZE);
    return savedFontSize ? parseInt(savedFontSize, 10) : DEFAULT_VALUES.FONT_SIZE;
  });
  
  const [fontFamily, setFontFamily] = useState<FontFamily>(() => {
    const savedFontFamily = localStorage.getItem(STORAGE_KEYS.FONT_FAMILY);
    return (savedFontFamily as FontFamily) || DEFAULT_VALUES.FONT_FAMILY;
  });

  // Persiste as mudanças no localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FONT_SIZE, fontSize.toString());
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FONT_FAMILY, fontFamily);
  }, [fontFamily]);

  // Funções para lidar com mudanças nos inputs
  const handleThemeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setTheme(event.target.value as Theme);
  };

  const handleFontSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFontSize(parseInt(event.target.value, 10));
  };

  const handleFontFamilyChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFontFamily(event.target.value as FontFamily);
  };

  return {
    theme,
    fontSize,
    fontFamily,
    handleThemeChange,
    handleFontSizeChange,
    handleFontFamilyChange,
  };
} 