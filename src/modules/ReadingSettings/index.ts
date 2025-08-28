/**
 * Módulo de Configurações de Leitura
 * 
 * Este módulo encapsula todas as funcionalidades relacionadas
 * às configurações de leitura da aplicação.
 */

// Exportações principais
export {
  ReadingSettingsProvider,
  ReadingSettingsPanel,
  useReadingSettingsContext
} from './ReadingSettingsModule';

// Exportação dos tipos
export type { ReadingSettings, Theme } from './types/ReadingSettings';

// Exportação dos hooks
export { useReadingSettings } from './hooks/useReadingSettings';

// Exportação dos serviços
export { loadSettings, saveSettings } from './services/settingsStorage'; 