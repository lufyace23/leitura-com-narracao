export type Theme = 'light' | 'dark' | 'sepia';

export interface ReadingSettings {
  wordsPerMinute: number;
  fontSize: number;
  theme: Theme;
  fixationTime: number;
  showProgressBar: boolean;
  enableHighlighting: boolean;
}

export const DEFAULT_SETTINGS: ReadingSettings = {
  wordsPerMinute: 250,
  fontSize: 24,
  theme: 'light',
  fixationTime: 60,
  showProgressBar: true,
  enableHighlighting: true
}; 