import React, { useEffect } from 'react';
import { Theme, FontFamily } from '../../../hooks/useDisplaySettings';
import { SourceType } from '../../../hooks/useFileProcessor';
import { SoundSourceType } from '../../../hooks/useMetronomeSound';
import { useNotifications } from '../../../modules/Notifications';

interface RSVPControlsProps {
  onTextChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onWpmChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onChunkSizeChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  onStartWordChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onStartWordSubmit: () => void;
  text: string;
  isPlaying: boolean;
  togglePlay: () => void;
  wpm: number;
  chunkSize: number;
  startWordInput: string;
  isLoadingFile: boolean;
  displaySettings: {
    theme: Theme;
    fontSize: number;
    fontFamily: FontFamily;
    handleThemeChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
    handleFontSizeChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    handleFontFamilyChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  };
  wordsCount: number;
  currentWordIndex: number;
  sourceType: SourceType;
  playButtonText: string;
  progressPercentage: number;
  currentPageNumber: number | null;
  totalPages: number;
  onPageSelect: (page: number) => void;
  metronomeEnabled?: boolean;
  setMetronomeEnabled?: (enabled: boolean) => void;
  metronomeVolume?: number;
  setMetronomeVolume?: (volume: number) => void;
  metronomeSoundType?: 'click' | 'beep' | 'ping';
  setMetronomeSoundType?: (type: 'click' | 'beep' | 'ping') => void;
  metronomeSoundSource?: SoundSourceType;
  setMetronomeSoundSource?: (source: SoundSourceType) => void;
  narration?: {
    isNarrating: boolean;
    settings: {
      enabled: boolean;
      voice: SpeechSynthesisVoice | null;
      rate: number;
      pitch: number;
      volume: number;
      autoStart: boolean;
      pauseOnClick: boolean;
    };
    availableVoices: SpeechSynthesisVoice[];
    isSupported: boolean;
    error: string | null;
    updateSettings: (settings: any) => void;
  };
}

const RSVPControls: React.FC<RSVPControlsProps> = ({
  onTextChange,
  onFileChange,
  onWpmChange,
  onChunkSizeChange,
  onStartWordChange,
  onStartWordSubmit,
  text,
  isPlaying,
  togglePlay,
  wpm,
  chunkSize,
  startWordInput,
  isLoadingFile,
  displaySettings,
  wordsCount,
  currentWordIndex,
  sourceType,
  playButtonText,
  progressPercentage,
  currentPageNumber,
  totalPages,
  onPageSelect,
  metronomeEnabled,
  setMetronomeEnabled,
  metronomeVolume,
  setMetronomeVolume,
  metronomeSoundType,
  setMetronomeSoundType,
  metronomeSoundSource,
  setMetronomeSoundSource,
  narration
}) => {
  const { theme, fontSize, fontFamily, handleThemeChange, handleFontSizeChange, handleFontFamilyChange } = displaySettings;
  const { addNotification } = useNotifications();

  // Se não estiver no modo de reprodução, mostrar os controles completos
  if (!isPlaying) {
    return (
      <>
        <h2 className={`text-2xl font-bold mb-5 text-center ${theme === 'sepia' ? 'text-primary' : 'text-gray-800 dark:text-gray-200'}`}>
          Leitor RSVP
        </h2>

        {/* --- Controles de Aparência --- */}
        <div className="mb-6 p-4 border rounded-md bg-accent border-primary">
          <h3 className="text-lg font-semibold mb-3 text-primary border-b border-primary/50 pb-1">Aparência</h3>
          <div className="flex flex-wrap gap-4">
            {/* Tema */}
            <div className="flex-grow min-w-[150px]">
              <label htmlFor="theme-select" className="block mb-1 text-sm font-medium text-primary">Tema:</label>
              <select
                id="theme-select"
                value={theme}
                onChange={handleThemeChange}
                className="w-full p-2 border rounded-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
              >
                <option value="light">Claro</option>
                <option value="dark">Escuro</option>
                <option value="sepia">Sépia</option>
              </select>
            </div>
            
            {/* Família da Fonte */}
            <div className="flex-grow min-w-[150px]">
              <label htmlFor="font-family-select" className="block mb-1 text-sm font-medium text-primary">Fonte:</label>
              <select
                id="font-family-select"
                value={fontFamily}
                onChange={handleFontFamilyChange}
                className="w-full p-2 border rounded-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
              >
                <option value="sans">Sans-serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
            </div>
            
            {/* Tamanho da Fonte */}
            <div className="flex-grow min-w-[200px]">
              <label htmlFor="font-size-slider" className="block mb-1 text-sm font-medium text-primary">
                Tamanho ({fontSize}px):
              </label>
              <input
                id="font-size-slider"
                type="range"
                min="12"
                max="120"
                value={fontSize}
                onChange={handleFontSizeChange}
                className="w-full h-2 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* --- Controles de Leitura --- */}
        <div className="mb-6 p-4 border rounded-md bg-accent border-primary">
          <h3 className="text-lg font-semibold mb-3 text-primary border-b border-primary/50 pb-1">Leitura</h3>
          <div className="flex flex-wrap gap-4">
            {/* Palavras/Vez */}
            <div className="flex-grow min-w-[150px]">
              <label htmlFor="chunk-size-select" className="block mb-1 text-sm font-medium text-primary">Palavras/Vez:</label>
              <select
                id="chunk-size-select"
                value={chunkSize}
                onChange={onChunkSizeChange}
                className="w-full p-2 border rounded-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
              >
                <option value="1">1 palavra</option>
                <option value="2">2 palavras</option>
                <option value="3">3 palavras</option>
                <option value="4">4 palavras</option>
                <option value="5">5 palavras</option>
              </select>
            </div>
            
            {/* Velocidade (WPM) */}
            <div className="flex-grow min-w-[150px]">
              <label htmlFor="wpm-input" className="block mb-1 text-sm font-medium text-primary">Velocidade (WPM):</label>
              <input
                id="wpm-input"
                type="number"
                min="1"
                max="2000"
                value={wpm}
                onChange={onWpmChange}
                className="w-full p-2 border rounded-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            {/* Configurações de Metrônomo */}
            {setMetronomeEnabled && (
              <div className="flex-grow min-w-[150px]">
                <label className="flex items-center mb-1 text-sm font-medium text-primary">
                  <input
                    type="checkbox"
                    checked={metronomeEnabled || false}
                    onChange={(e) => setMetronomeEnabled(e.target.checked)}
                    className="mr-2"
                  />
                  Ativar Metrônomo
                </label>

                {metronomeEnabled && (
                  <div className="mt-2 space-y-2">
                    {/* Volume */}
                    {setMetronomeVolume && (
                      <div>
                        <label className="block text-xs text-primary">
                          Volume: {metronomeVolume}%
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={metronomeVolume || 50}
                          onChange={(e) => setMetronomeVolume(parseInt(e.target.value, 10))}
                          className="w-full h-1.5 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    )}

                    {/* Tipo de Som */}
                    {setMetronomeSoundType && (
                      <div>
                        <label className="block text-xs text-primary">Som:</label>
                        <select
                          value={metronomeSoundType || 'click'}
                          onChange={(e) => setMetronomeSoundType(e.target.value as 'click' | 'beep' | 'ping')}
                          className="w-full p-1 text-sm border rounded-md bg-primary text-primary border-primary"
                        >
                          <option value="click">Click</option>
                          <option value="beep">Beep</option>
                          <option value="ping">Ping</option>
                        </select>
                      </div>
                    )}

                    {/* Fonte de Som */}
                    {setMetronomeSoundSource && (
                      <div>
                        <label className="block text-xs text-primary">Fonte:</label>
                        <select
                          value={metronomeSoundSource || 'oscillator'}
                          onChange={(e) => setMetronomeSoundSource(e.target.value as SoundSourceType)}
                          className="w-full p-1 text-sm border rounded-md bg-primary text-primary border-primary"
                        >
                          <option value="oscillator">Oscilador</option>
                          <option value="sample">Amostra</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* --- Controles de Narração --- */}
        {narration && (
          <div className="mb-6 p-4 border rounded-md bg-accent border-primary">
            <h3 className="text-lg font-semibold mb-3 text-primary border-b border-primary/50 pb-1">Narração</h3>
            
            <div className="flex flex-wrap gap-4">
              {/* Habilitar Narração */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="narration-enabled"
                  checked={narration.settings.enabled}
                  onChange={(e) => narration.updateSettings({ enabled: e.target.checked })}
                  disabled={!narration.isSupported}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <label htmlFor="narration-enabled" className="text-sm font-medium text-primary">
                  🔊 Habilitar Narração
                </label>
                {!narration.isSupported && (
                  <span className="text-xs text-red-500">(Não suportado)</span>
                )}
              </div>

              {/* Seleção de Voz */}
              {narration.settings.enabled && narration.availableVoices.length > 0 && (
                <div className="flex-grow min-w-[200px]">
                  <label className="block mb-1 text-sm font-medium text-primary">
                    Voz:
                  </label>
                  <select
                    value={narration.settings.voice?.name || ''}
                    onChange={(e) => {
                      const voice = narration.availableVoices.find(v => v.name === e.target.value);
                      narration.updateSettings({ voice: voice || null });
                    }}
                    className="w-full p-2 border rounded-md bg-primary text-primary border-primary"
                  >
                    <option value="">Voz padrão do sistema</option>
                    {narration.availableVoices.map((voice) => (
                      <option key={voice.name} value={voice.name}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Controle de Velocidade */}
              {narration.settings.enabled && (
                <div className="flex-grow min-w-[150px]">
                  <label className="block mb-1 text-sm font-medium text-primary">
                    Velocidade: {narration.settings.rate.toFixed(1)}x
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={narration.settings.rate}
                    onChange={(e) => narration.updateSettings({ rate: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}

              {/* Controle de Volume */}
              {narration.settings.enabled && (
                <div className="flex-grow min-w-[150px]">
                  <label className="block mb-1 text-sm font-medium text-primary">
                    Volume: {Math.round(narration.settings.volume * 100)}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={narration.settings.volume}
                    onChange={(e) => narration.updateSettings({ volume: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}

              {/* Controle de Tom */}
              {narration.settings.enabled && (
                <div className="flex-grow min-w-[150px]">
                  <label className="block mb-1 text-sm font-medium text-primary">
                    Tom: {narration.settings.pitch.toFixed(1)}
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={narration.settings.pitch}
                    onChange={(e) => narration.updateSettings({ pitch: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-300 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Status da Narração */}
            {narration.settings.enabled && (
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    narration.isNarrating ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                  }`} />
                  <span className="text-sm text-primary">
                    {narration.isNarrating ? 'Narrando...' : 'Pronto para narrar'}
                  </span>
                </div>
                
                {/* Mostrar erro se houver */}
                {narration.error && (
                  <div className="text-xs text-red-500 max-w-xs truncate" title={narration.error}>
                    Erro: {narration.error}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* --- Controles de Conteúdo --- */}
        <div className="mb-6 p-4 border rounded-md bg-accent border-primary">
          <h3 className="text-lg font-semibold mb-3 text-primary border-b border-primary/50 pb-1">Conteúdo</h3>
          
          <div className="flex flex-wrap gap-4 mb-4">
            {/* Carregar Arquivo */}
            <div className="flex-grow min-w-[200px]">
              <label htmlFor="file-input" className="block mb-1 text-sm font-medium text-primary">
                Carregar Arquivo (.txt, .pdf, .docx):
              </label>
              <input
                id="file-input"
                type="file"
                accept=".txt,.pdf,.docx"
                onChange={onFileChange}
                disabled={isLoadingFile}
                className="w-full p-2 border rounded-md bg-primary text-primary border-primary"
              />
            </div>
            
            {/* Iniciar da Página */}
            {(sourceType === 'pdf' || sourceType === 'docx') && totalPages > 0 && (
              <div className="flex-grow min-w-[150px]">
                <label htmlFor="start-page-input" className="block mb-1 text-sm font-medium text-primary">
                  Iniciar da Página (1-{totalPages}):
                </label>
                <div className="flex">
                  <input
                    id="start-page-input"
                    type="number"
                    min="1"
                    max={totalPages}
                    value={startWordInput}
                    onChange={onStartWordChange}
                    className="w-full p-2 border-l border-t border-b rounded-l-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={onStartWordSubmit}
                    className="px-3 py-2 bg-blue-600 text-white rounded-r-md border-r border-t border-b border-blue-700 hover:bg-blue-700"
                  >
                    Ir
                  </button>
                </div>
              </div>
            )}

            {/* Iniciar da Palavra (para textos simples) */}
            {sourceType === 'txt' && wordsCount > 0 && (
              <div className="flex-grow min-w-[150px]">
                <label htmlFor="start-word-input" className="block mb-1 text-sm font-medium text-primary">
                  Iniciar da Palavra (1-{wordsCount}):
                </label>
                <div className="flex">
                  <input
                    id="start-word-input"
                    type="number"
                    min="1"
                    max={wordsCount}
                    value={startWordInput}
                    onChange={onStartWordChange}
                    className="w-full p-2 border-l border-t border-b rounded-l-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={onStartWordSubmit}
                    className="px-3 py-2 bg-blue-600 text-white rounded-r-md border-r border-t border-b border-blue-700 hover:bg-blue-700"
                  >
                    Ir
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {/* Área de Texto */}
          <div>
            <label htmlFor="text-input" className="block mb-1 text-sm font-medium text-primary">
              Texto para Leitura:
            </label>
            <textarea
              id="text-input"
              rows={6}
              value={text}
              onChange={onTextChange}
              placeholder="Cole ou digite seu texto aqui..."
              className="w-full p-2 border rounded-md bg-primary text-primary border-primary focus:ring-2 focus:ring-blue-500"
            ></textarea>
          </div>
        </div>

        {/* Barra de progresso */}
        {wordsCount > 0 && (
          <div className="w-full bg-gray-300 dark:bg-gray-700 h-2 rounded-full mb-5 overflow-hidden">
            <div 
              className="bg-blue-500 h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercentage}%` }}
              role="progressbar"
              aria-valuenow={progressPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
            ></div>
          </div>
        )}

        {/* Informações de Progresso */}
        {wordsCount > 0 && (
          <div className="mb-4 text-center text-sm text-primary">
            <span className="font-medium">Progresso:</span> {currentWordIndex} de {wordsCount} palavras 
            {(sourceType === 'pdf' || sourceType === 'docx') && currentPageNumber && (
              <span> | Página {currentPageNumber} de {totalPages}</span>
            )}
          </div>
        )}

        {/* Botão Iniciar */}
        <div className="flex justify-center mt-4">
          <button
            onClick={togglePlay}
            disabled={!text.trim() || isLoadingFile}
            className={`
              px-8 py-3 rounded-lg font-medium text-white 
              ${!text.trim() || isLoadingFile ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}
              transition-all
            `}
            aria-label={playButtonText}
          >
            {isLoadingFile ? 'Carregando...' : playButtonText}
          </button>
        </div>

        {/* Botão para testar notificações */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => addNotification('success', 'Isso é uma notificação de sucesso!')}
            className="py-2 px-4 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
          >
            Testar Sucesso
          </button>
          <button
            onClick={() => addNotification('error', 'Isso é uma notificação de erro!')}
            className="py-2 px-4 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            Testar Erro
          </button>
          <button
            onClick={() => addNotification('warning', 'Isso é uma notificação de aviso!', { duration: 10000 })}
            className="py-2 px-4 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors"
          >
            Testar Aviso (10s)
          </button>
          <button
            onClick={() => addNotification('info', 'Isso é uma notificação informativa!', { autoClose: false })}
            className="py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Testar Info (sem fechar)
          </button>
        </div>
      </>
    );
  }
  
  // Em modo de reprodução, mostrar controles mínimos
  return (
    <div className="mt-8 flex flex-col items-center space-y-4">
      {/* Informações de Progresso */}
      <div className="text-center text-sm text-primary">
        <span className="font-medium">Progresso:</span> {currentWordIndex} de {wordsCount} palavras 
        {(sourceType === 'pdf' || sourceType === 'docx') && currentPageNumber && (
          <span> | Página {currentPageNumber} de {totalPages}</span>
        )}
      </div>
      
      {/* Botão Pausar */}
      <button
        onClick={togglePlay}
        className="px-8 py-3 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 transition-all"
        aria-label={playButtonText}
      >
        {playButtonText}
      </button>
    </div>
  );
};

export default RSVPControls; 