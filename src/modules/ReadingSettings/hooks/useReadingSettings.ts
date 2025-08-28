import { useState, useCallback, useEffect } from 'react';
import { ReadingSettings, DEFAULT_SETTINGS } from '../types/ReadingSettings';
import { saveSettings, loadSettings } from '../services/settingsStorage';

export const useReadingSettings = (initialSettings?: Partial<ReadingSettings>) => {
  // Carrega as configurações do localStorage ou usa as padrão
  const [settings, setSettings] = useState<ReadingSettings>(() => {
    const storedSettings = loadSettings();
    return {
      ...storedSettings,
      ...initialSettings
    };
  });

  // Salva as configurações no localStorage sempre que mudarem
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Função para atualizar configurações parcialmente
  const updateSettings = useCallback((newSettings: Partial<ReadingSettings>) => {
    setSettings(currentSettings => ({
      ...currentSettings,
      ...newSettings
    }));
  }, []);

  // Função para restaurar as configurações padrão
  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  // Retorna o estado e as funções para manipulá-lo
  return {
    settings,
    updateSettings,
    resetToDefaults
  };
}; 