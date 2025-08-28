import { ReadingSettings, DEFAULT_SETTINGS } from '../types/ReadingSettings';

const STORAGE_KEY = 'reading-settings';

/**
 * Salva as configurações de leitura no localStorage
 */
export const saveSettings = (settings: ReadingSettings): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Erro ao salvar configurações:', error);
  }
};

/**
 * Carrega as configurações de leitura do localStorage
 */
export const loadSettings = (): ReadingSettings => {
  try {
    const storedSettings = localStorage.getItem(STORAGE_KEY);
    if (storedSettings) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(storedSettings) };
    }
  } catch (error) {
    console.error('Erro ao carregar configurações:', error);
  }
  
  return DEFAULT_SETTINGS;
}; 