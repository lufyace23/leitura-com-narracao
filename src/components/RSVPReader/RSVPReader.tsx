import React, { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { useFileProcessor } from '../../hooks/useFileProcessor';
import { useRSVPReader } from '../../hooks/useRSVPReader';
import { useReadingProgress } from '../../hooks/useReadingProgress';
import { useBookLibrary } from '../../hooks/useBookLibrary';
import { useNarration } from '../../hooks/useNarration';
import RSVPControls from './components/RSVPControls';
import RSVPDisplay from './components/RSVPDisplay';
import { BookLibrary } from '../BookLibrary';
import { useReadingSettingsContext } from '../../modules/ReadingSettings';
import { useNotifications } from '../../modules/Notifications';

interface RSVPReaderProps {
  onFocusModeChange?: (isFocus: boolean) => void;
}

const RSVPReader: React.FC<RSVPReaderProps> = ({ onFocusModeChange }) => {
  // Estado para mostrar mensagem de confirmação ao carregar sessão
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [pendingSession, setPendingSession] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  
  // Hooks personalizados
  const displaySettings = useDisplaySettings();
  const { theme, fontSize, fontFamily } = displaySettings;

  const fileProcessor = useFileProcessor();
  const { isLoadingFile, processFile, processTextInput } = fileProcessor;

  const rsvpReader = useRSVPReader({ onFocusModeChange });
  const { 
    text, setText, 
    words, 
    currentWordIndex, setCurrentWordIndex,
    isPlaying,
    wpm, setWpm,
    chunkSize, setChunkSize,
    sourceType, setSourceType,
    pageStartIndices, setPageStartIndices,
    startWordInput, setStartWordInput,
    lastPageSelected, setLastPageSelected,
    processText, togglePlay, stopAndClearTimer,
    calculateProgressPercentage,
    currentPageNumber, totalPages,
    metronomeEnabled, setMetronomeEnabled,
    metronomeVolume, setMetronomeVolume,
    metronomeSoundType, setMetronomeSoundType,
    metronomeSoundSource, setMetronomeSoundSource
  } = rsvpReader;

  const readingProgress = useReadingProgress();
  const { 
    saveProgress, loadProgress, hasStoredProgress, getTextHash
  } = readingProgress;

  const bookLibrary = useBookLibrary();
  const {
    currentBook,
    addBook,
    selectBook,
    updateBookSession,
    removeBook,
    getBooksList,
    getBookProgress,
    updateReadingTime
  } = bookLibrary;

  const readingSettings = useReadingSettingsContext();
  const { settings } = readingSettings;

  const { addNotification } = useNotifications();

  // Hook de narração
  const narration = useNarration();
  const { startNarration, pauseNarration, settings: narrationSettings } = narration;

  // Ref para controlar tempo de leitura
  const readingStartTime = useRef<number | null>(null);

  // Handlers para eventos de controle
  const handleTextChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = event.target.value;
    setText(newText);
    stopAndClearTimer();
    
    const result = processTextInput(newText);
    processText(result.text, result.sourceType);
    
    // Adicionar à biblioteca se for texto colado significativo
    if (newText.trim().length > 100) {
      const title = `Texto colado - ${new Date().toLocaleDateString()}`;
      addBook(title, newText, result.sourceType);
    }
  }, [setText, stopAndClearTimer, processTextInput, processText, addBook]);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const fileInput = event.target;
    
    if (!file) return;

    setText('');
    stopAndClearTimer();
    setSourceType('unknown');
    setPageStartIndices([]);
    setStartWordInput('');

    try {
      const result = await processFile(file);
      setText(result.text);
      setSourceType(result.sourceType);
      setPageStartIndices(result.pageStartIndices);
      processText(result.text, result.sourceType);
      
      // Adicionar livro à biblioteca
      const title = file.name.replace(/\.[^/.]+$/, ''); // Remove extensão
      const pageCount = result.sourceType === 'pdf' || result.sourceType === 'docx' 
        ? result.pageStartIndices.length + 1 
        : undefined;
      
      const bookId = addBook(title, result.text, result.sourceType, file.name, pageCount);
      
      // Notificação de sucesso
      addNotification('success', `Livro "${title}" adicionado à biblioteca.`);
      
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
      
      // Notificação de erro em vez de alert
      addNotification('error', `Não foi possível processar o arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      if (fileInput) fileInput.value = '';
    }
  }, [setText, stopAndClearTimer, setSourceType, setPageStartIndices, setStartWordInput, processFile, processText, addBook, addNotification]);

  const handleWpmChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value === '') {
      setWpm(0);
    } else {
      const newWpm = parseInt(value, 10);
      if (!isNaN(newWpm)) {
        setWpm(newWpm);
      }
    }
  }, [setWpm]);

  const handleChunkSizeChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const size = parseInt(event.target.value, 10);
    if (!isNaN(size) && size > 0) {
      setChunkSize(size);
      // ✅ Apenas para o timer, mas mantém a posição atual
      // O useEffect do timer vai recomeçar automaticamente com o novo chunk size
    }
  }, [setChunkSize]);

  const handleStartWordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setStartWordInput(event.target.value);
  }, [setStartWordInput]);

  // Handlers para biblioteca de livros
  const handleSelectBook = useCallback((bookId: string) => {
    const book = selectBook(bookId);
    if (book) {
      setText(book.content);
      setSourceType(book.metadata.sourceType);
      setPageStartIndices(book.session.pageStartIndices);
      processText(book.content, book.metadata.sourceType);
      
      // Carregar configurações da sessão do livro
      setCurrentWordIndex(book.session.currentWordIndex);
      setWpm(book.session.wpm);
      setChunkSize(book.session.chunkSize);
      if (book.session.lastPageSelected) {
        setLastPageSelected(book.session.lastPageSelected);
      }
      if (book.session.metronomeEnabled !== undefined) {
        setMetronomeEnabled(book.session.metronomeEnabled);
      }
      if (book.session.metronomeVolume !== undefined) {
        setMetronomeVolume(book.session.metronomeVolume);
      }
      if (book.session.metronomeSoundType) {
        setMetronomeSoundType(book.session.metronomeSoundType);
      }
      if (book.session.metronomeSoundSource) {
        setMetronomeSoundSource(book.session.metronomeSoundSource);
      }
      
      setShowLibrary(false);
      addNotification('success', `Livro "${book.metadata.title}" carregado.`);
    }
  }, [selectBook, setText, setSourceType, setPageStartIndices, processText, 
      setCurrentWordIndex, setWpm, setChunkSize, setLastPageSelected,
      setMetronomeEnabled, setMetronomeVolume, setMetronomeSoundType, 
      setMetronomeSoundSource, addNotification]);

  const handleRemoveBook = useCallback((bookId: string) => {
    removeBook(bookId);
    addNotification('info', 'Livro removido da biblioteca.');
  }, [removeBook, addNotification]);

  // Função para lidar com a resposta do usuário ao diálogo de sessão
  const handleSessionResponse = useCallback((confirm: boolean) => {
    if (confirm && pendingSession) {
      // Carregar a sessão salva
      const session = loadProgress(pendingSession);
      if (session) {
        setCurrentWordIndex(session.currentWordIndex);
        setWpm(session.wpm);
        setChunkSize(session.chunkSize);
        setPageStartIndices(session.pageStartIndices);
        if (session.lastPageSelected) {
          setLastPageSelected(session.lastPageSelected);
        }
        if (session.metronomeEnabled !== undefined) {
          setMetronomeEnabled(session.metronomeEnabled);
        }
        if (session.metronomeVolume !== undefined) {
          setMetronomeVolume(session.metronomeVolume);
        }
        if (session.metronomeSoundType) {
          setMetronomeSoundType(session.metronomeSoundType);
        }
        if (session.metronomeSoundSource) {
          setMetronomeSoundSource(session.metronomeSoundSource);
        }
      }
    }
    
    // Limpar a mensagem e a sessão pendente
    setSessionMessage(null);
    setPendingSession(null);
  }, [pendingSession, loadProgress, setCurrentWordIndex, setWpm, setChunkSize, 
      setPageStartIndices, setLastPageSelected, setMetronomeEnabled, 
      setMetronomeVolume, setMetronomeSoundType, setMetronomeSoundSource]);

  // Controle de tempo de leitura
  useEffect(() => {
    if (isPlaying) {
      readingStartTime.current = Date.now();
    } else if (readingStartTime.current && currentBook) {
      // Calcular tempo lido e atualizar
      const timeRead = Date.now() - readingStartTime.current;
      updateReadingTime(currentBook.metadata.id, timeRead);
      readingStartTime.current = null;
    }
  }, [isPlaying, currentBook, updateReadingTime]);

  // Sincronizar narração com leitura RSVP
  useEffect(() => {
    if (narrationSettings.enabled && isPlaying && words.length > 0) {
      const currentWords = words.slice(currentWordIndex, currentWordIndex + chunkSize);
      const text = currentWords.join(' ');
      startNarration(text);
    } else if (!isPlaying) {
      pauseNarration();
    }
  }, [currentWordIndex, words, isPlaying, chunkSize, narrationSettings.enabled, startNarration, pauseNarration]);

  // Salvamento automático da sessão do livro atual
  useEffect(() => {
    if (!currentBook || !text.trim() || words.length === 0) return;
    
    // Salva a sessão do livro atual
    const saveCurrentBookSession = () => {
      if (currentBook && text.trim() && words.length > 0) {
        updateBookSession(currentBook.metadata.id, {
          currentWordIndex,
          wpm,
          chunkSize,
          pageStartIndices,
          lastPageSelected: lastPageSelected || undefined,
          metronomeEnabled,
          metronomeVolume,
          metronomeSoundType: metronomeSoundType as 'click' | 'beep' | 'ping',
          metronomeSoundSource,
          lastUpdated: Date.now()
        });
      }
    };
    
    // Configurar salvamento periódico a cada 30 segundos
    const saveInterval = setInterval(saveCurrentBookSession, 30000);
    
    // Salvar ao desmontar
    return () => {
      clearInterval(saveInterval);
      saveCurrentBookSession();
    };
  }, [
    currentBook, text, currentWordIndex, wpm, chunkSize, 
    pageStartIndices, lastPageSelected, words.length,
    metronomeEnabled, metronomeVolume, metronomeSoundType, metronomeSoundSource,
    updateBookSession
  ]);

  // Adicionar um handler para o evento beforeunload para salvar o progresso antes de sair
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (text && words.length > 0) {
        saveProgress({
          text,
          currentWordIndex,
          sourceType,
          wpm,
          chunkSize,
          pageStartIndices,
          lastPageSelected: lastPageSelected || undefined,
          metronomeEnabled,
          metronomeVolume,
          metronomeSoundType: metronomeSoundType as 'click' | 'beep' | 'ping',
          metronomeSoundSource
        });
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [text, words.length, currentWordIndex, sourceType, wpm, chunkSize, 
    pageStartIndices, lastPageSelected, saveProgress,
    metronomeEnabled, metronomeVolume, metronomeSoundType, metronomeSoundSource]);

  // Classes para aplicar com base no tema e no modo de leitura
  const containerClasses = `RSVPReader bg-white dark:bg-gray-900 
                           rounded-lg shadow-md transition-all duration-200 ease-in-out
                           ${isPlaying ? 'p-6 md:p-8' : 'p-4 md:p-6'} 
                           ${isPlaying ? 'w-full max-w-4xl mx-auto' : 'w-full'}`;

  // Texto para o botão principal
  const playButtonText = isPlaying ? 'Pausar' : 'Iniciar';

  // Também adicionar um useEffect para sincronizar quando as configurações mudarem
  useEffect(() => {
    setWpm(settings.wordsPerMinute);
    // Outros ajustes de estado baseados nas configurações
  }, [settings]);

  return (
    <div className={containerClasses}>
      {/* Componente principal do RSVP */}
      <div className="flex flex-col space-y-4">
        {/* Area de visualização da palavra atual */}
        {words.length > 0 && (
          <RSVPDisplay
            words={words}
            currentWordIndex={currentWordIndex}
            fontSize={fontSize}
            fontFamily={fontFamily}
            isPlaying={isPlaying}
            chunkSize={chunkSize}
          />
        )}

        {/* Botão da Biblioteca - Apenas quando não está tocando */}
        {!isPlaying && (
          <div className="flex justify-center mb-4">
            <button
              onClick={() => setShowLibrary(true)}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg 
                       font-medium transition-colors flex items-center gap-2"
            >
              📚 Minha Biblioteca
              {getBooksList().length > 0 && (
                <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                  {getBooksList().length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Informações do livro atual */}
        {currentBook && (
          <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">📖</span>
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {currentBook.metadata.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Progresso: {getBookProgress(currentBook.metadata.id)}% • 
                    {currentBook.metadata.wordCount.toLocaleString()} palavras
                  </p>
                </div>
              </div>
              <div className="text-right text-sm text-gray-600 dark:text-gray-400">
                {currentBook.metadata.totalReadingTime > 0 && (
                  <p>
                    Tempo lido: {Math.floor(currentBook.metadata.totalReadingTime / 60000)}min
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Controles do RSVP */}
        <RSVPControls
          onTextChange={handleTextChange}
          onFileChange={handleFileChange}
          onWpmChange={handleWpmChange}
          onChunkSizeChange={handleChunkSizeChange}
          onStartWordChange={handleStartWordChange}
          onStartWordSubmit={() => {
            const index = parseInt(startWordInput, 10);
            if (!isNaN(index) && index >= 0 && index < words.length) {
              setCurrentWordIndex(index);
            }
          }}
          text={text}
          isPlaying={isPlaying}
          togglePlay={togglePlay}
          wpm={wpm}
          chunkSize={chunkSize}
          startWordInput={startWordInput}
          isLoadingFile={isLoadingFile}
          displaySettings={displaySettings}
          wordsCount={words.length}
          currentWordIndex={currentWordIndex}
          sourceType={sourceType}
          playButtonText={playButtonText}
          progressPercentage={calculateProgressPercentage()}
          currentPageNumber={currentPageNumber}
          totalPages={totalPages}
          onPageSelect={(pageNum: number) => {
            if (pageStartIndices.length > 0 && pageNum > 0 && pageNum <= pageStartIndices.length + 1) {
              setLastPageSelected(pageNum);
              const pageIndex = pageNum - 1;
              if (pageIndex < pageStartIndices.length) {
                setCurrentWordIndex(pageStartIndices[pageIndex]);
              }
            }
          }}
          metronomeEnabled={metronomeEnabled}
          setMetronomeEnabled={setMetronomeEnabled}
          metronomeVolume={metronomeVolume}
          setMetronomeVolume={setMetronomeVolume}
          metronomeSoundType={metronomeSoundType}
          setMetronomeSoundType={setMetronomeSoundType}
          metronomeSoundSource={metronomeSoundSource}
          setMetronomeSoundSource={setMetronomeSoundSource}
          narration={narration}
        />
      </div>

      {/* Modal da Biblioteca */}
      {showLibrary && (
        createPortal(
          <BookLibrary
            books={getBooksList()}
            currentBookId={currentBook?.metadata.id}
            onSelectBook={handleSelectBook}
            onRemoveBook={handleRemoveBook}
            getBookProgress={getBookProgress}
            onClose={() => setShowLibrary(false)}
          />,
          document.body
        )
      )}

      {/* Diálogo de confirmação para carregar sessão salva */}
      {sessionMessage && (
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full shadow-xl">
              <h3 className="text-lg font-medium mb-4 dark:text-white">Continuar leitura</h3>
              <p className="mb-6 dark:text-gray-300">{sessionMessage}</p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => handleSessionResponse(false)}
                  className="px-4 py-2 bg-gray-300 hover:bg-gray-400 dark:bg-gray-700 dark:hover:bg-gray-600 rounded dark:text-white"
                >
                  Não
                </button>
                <button
                  onClick={() => handleSessionResponse(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded"
                >
                  Sim
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      )}
    </div>
  );
};

export default RSVPReader; 