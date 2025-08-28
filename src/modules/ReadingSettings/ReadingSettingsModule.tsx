import { useState, createContext, useContext, ReactNode } from 'react';
import { ReadingSettingsPanel } from './components/ReadingSettingsPanel';
import { useReadingSettings } from './hooks/useReadingSettings';
import { ReadingSettings, Theme } from './types/ReadingSettings';

// Context para as configurações
const ReadingSettingsContext = createContext<{
  settings: ReadingSettings;
  updateSettings: (settings: Partial<ReadingSettings>) => void;
  resetToDefaults: () => void;
} | undefined>(undefined);

// Hook para acessar o contexto
export const useReadingSettingsContext = () => {
  const context = useContext(ReadingSettingsContext);
  if (context === undefined) {
    throw new Error('useReadingSettingsContext deve ser usado dentro de um ReadingSettingsProvider');
  }
  return context;
};

// Props para o Provider
interface ReadingSettingsProviderProps {
  children: ReactNode;
  initialSettings?: Partial<ReadingSettings>;
}

// Provider para as configurações
export const ReadingSettingsProvider = ({ children, initialSettings }: ReadingSettingsProviderProps) => {
  const { settings, updateSettings, resetToDefaults } = useReadingSettings(initialSettings);

  return (
    <ReadingSettingsContext.Provider value={{ settings, updateSettings, resetToDefaults }}>
      {children}
    </ReadingSettingsContext.Provider>
  );
};

// Exportando os componentes e utilidades do módulo
export { ReadingSettingsPanel };
export type { ReadingSettings, Theme }; 