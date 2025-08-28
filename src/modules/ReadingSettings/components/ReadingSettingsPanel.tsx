import { useReadingSettingsContext } from '../ReadingSettingsModule';
import { Theme } from '../types/ReadingSettings';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const Slider = ({ label, value, min, max, step, onChange }: SliderProps) => (
  <div className="mb-4">
    <label className="block text-sm font-medium mb-1">{label}: {value}</label>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
    />
  </div>
);

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const Toggle = ({ label, checked, onChange }: ToggleProps) => (
  <div className="flex items-center mb-4">
    <label className="flex items-center cursor-pointer">
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div className={`block w-10 h-6 rounded-full ${checked ? 'bg-blue-600' : 'bg-gray-400'}`}></div>
        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition ${checked ? 'transform translate-x-4' : ''}`}></div>
      </div>
      <div className="ml-3 text-sm font-medium">{label}</div>
    </label>
  </div>
);

interface ThemeButtonProps {
  theme: Theme;
  currentTheme: Theme;
  onClick: (theme: Theme) => void;
}

const ThemeButton = ({ theme, currentTheme, onClick }: ThemeButtonProps) => {
  const bgColors = {
    light: 'bg-white border-gray-300',
    dark: 'bg-gray-800 border-gray-700',
    sepia: 'bg-amber-50 border-amber-200'
  };

  const textColors = {
    light: 'text-black',
    dark: 'text-white',
    sepia: 'text-amber-900'
  };

  return (
    <button
      className={`${bgColors[theme]} ${textColors[theme]} ${currentTheme === theme ? 'ring-2 ring-blue-500' : ''} 
                 p-3 rounded border flex items-center justify-center w-full`}
      onClick={() => onClick(theme)}
    >
      {theme.charAt(0).toUpperCase() + theme.slice(1)}
    </button>
  );
};

export const ReadingSettingsPanel = () => {
  const { settings, updateSettings, resetToDefaults } = useReadingSettingsContext();

  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md w-full max-w-md">
      <h2 className="text-xl font-bold mb-4 text-center">Configurações de Leitura</h2>
      
      <Slider 
        label="Palavras por Minuto"
        value={settings.wordsPerMinute}
        min={100}
        max={1000}
        step={10}
        onChange={(value) => updateSettings({ wordsPerMinute: value })}
      />
      
      <Slider 
        label="Tamanho da Fonte"
        value={settings.fontSize}
        min={12}
        max={48}
        step={1}
        onChange={(value) => updateSettings({ fontSize: value })}
      />
      
      <Slider 
        label="Tempo de Fixação (ms)"
        value={settings.fixationTime}
        min={30}
        max={200}
        step={5}
        onChange={(value) => updateSettings({ fixationTime: value })}
      />

      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">Tema</label>
        <div className="grid grid-cols-3 gap-2">
          <ThemeButton theme="light" currentTheme={settings.theme} onClick={(theme) => updateSettings({ theme })} />
          <ThemeButton theme="dark" currentTheme={settings.theme} onClick={(theme) => updateSettings({ theme })} />
          <ThemeButton theme="sepia" currentTheme={settings.theme} onClick={(theme) => updateSettings({ theme })} />
        </div>
      </div>
      
      <Toggle 
        label="Mostrar Barra de Progresso"
        checked={settings.showProgressBar}
        onChange={(checked) => updateSettings({ showProgressBar: checked })}
      />
      
      <Toggle 
        label="Habilitar Destaque"
        checked={settings.enableHighlighting}
        onChange={(checked) => updateSettings({ enableHighlighting: checked })}
      />
      
      <div className="mt-6">
        <button 
          className="w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          onClick={resetToDefaults}
        >
          Restaurar Padrões
        </button>
      </div>
    </div>
  );
}; 