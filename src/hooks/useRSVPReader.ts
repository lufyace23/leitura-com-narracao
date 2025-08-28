import { useState, useRef, useEffect, useCallback } from 'react';
import { SourceType } from './useFileProcessor';
import { useMetronomeSound, SoundSourceType } from './useMetronomeSound';

interface UseRSVPReaderProps {
  onFocusModeChange?: (isFocus: boolean) => void;
}

interface UseRSVPReaderReturn {
  text: string;
  setText: React.Dispatch<React.SetStateAction<string>>;
  words: string[];
  currentWordIndex: number;
  setCurrentWordIndex: React.Dispatch<React.SetStateAction<number>>;
  isPlaying: boolean;
  wpm: number;
  setWpm: React.Dispatch<React.SetStateAction<number>>;
  chunkSize: number;
  setChunkSize: React.Dispatch<React.SetStateAction<number>>;
  sourceType: SourceType;
  setSourceType: React.Dispatch<React.SetStateAction<SourceType>>;
  pageStartIndices: number[];
  setPageStartIndices: React.Dispatch<React.SetStateAction<number[]>>;
  startWordInput: string;
  setStartWordInput: React.Dispatch<React.SetStateAction<string>>;
  lastPageSelected: number | null;
  setLastPageSelected: React.Dispatch<React.SetStateAction<number | null>>;
  processText: (inputText: string, currentSource?: SourceType, preserveIndex?: boolean) => void;
  togglePlay: () => void;
  stopAndClearTimer: () => void;
  calculateProgressPercentage: () => number;
  currentPageNumber: number | null;
  totalPages: number;
  metronomeEnabled: boolean;
  setMetronomeEnabled: (value: boolean) => void;
  metronomeVolume: number;
  setMetronomeVolume: (value: number) => void;
  metronomeSoundType: 'click' | 'beep' | 'ping';
  setMetronomeSoundType: (value: 'click' | 'beep' | 'ping') => void;
  metronomeSoundSource: SoundSourceType;
  setMetronomeSoundSource: (value: SoundSourceType) => void;
}

export function useRSVPReader({ onFocusModeChange }: UseRSVPReaderProps = {}): UseRSVPReaderReturn {
  const [text, setText] = useState<string>('');
  const [words, setWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [wpm, setWpm] = useState<number>(300); // Palavras por minuto
  const [chunkSize, setChunkSize] = useState<number>(1);
  const [sourceType, setSourceType] = useState<SourceType>('unknown');
  const [pageStartIndices, setPageStartIndices] = useState<number[]>([]);
  const [startWordInput, setStartWordInput] = useState<string>('');
  const [lastPageSelected, setLastPageSelected] = useState<number | null>(null);
  
  // Hook de som do metrônomo
  const { 
    playSound: playMetronomeSound, 
    enabled: metronomeEnabled, 
    setEnabled: setMetronomeEnabled,
    volume: metronomeVolume,
    setVolume: setMetronomeVolume,
    soundType: metronomeSoundType,
    setSoundType: setMetronomeSoundType,
    soundSource: metronomeSoundSource,
    setSoundSource: setMetronomeSoundSource
  } = useMetronomeSound({ enabled: false, volume: 0.5, soundType: 'click', soundSource: 'generated' });
  
  const timerRef = useRef<number | null>(null);

  // Função para dividir o texto em palavras
  const processText = useCallback((inputText: string, currentSource: SourceType = 'unknown', preserveIndex: boolean = false) => {
    // Divide o texto em palavras
    const processedWords = inputText.trim().split(/\s+/).filter((word: string) => word.length > 0);
    setWords(processedWords);
    
    // Só reseta o índice da palavra atual se não for para preservar
    if (!preserveIndex) {
      setCurrentWordIndex(0);
    }
    
    // Reseta paginação se não for PDF/DOCX que está sendo processado
    if (currentSource !== 'pdf' && currentSource !== 'docx') {
      setPageStartIndices([]);
      setSourceType(currentSource === 'unknown' && inputText.trim() ? 'paste' : currentSource);
    }
  }, []);

  // Função de limpeza centralizada
  const stopAndClearTimer = useCallback(() => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onFocusModeChange?.(false);
  }, [onFocusModeChange]);

  // Função para alternar entre reprodução e pausa
  const togglePlay = useCallback(() => {
    if (!text.trim()) return;
    const currentlyPlaying = !isPlaying;

    if (currentlyPlaying) {
      // Por padrão, começar da posição atual da palavra
      let startIndex = currentWordIndex;

      // Verificações para casos especiais
      const isAtEnd = words.length > 0 && currentWordIndex >= words.length - chunkSize;
      const wantsSpecificPage = (sourceType === 'pdf' || sourceType === 'docx') && startWordInput.trim() !== '';

      if (isAtEnd) {
        // Se estiver no final, reinicie do início quando o play for pressionado novamente
        startIndex = 0;
      } else if (wantsSpecificPage) {
        // Se o usuário digitou um número de página, tente pular para lá
        const desiredPageNum = parseInt(startWordInput, 10);
        if (!isNaN(desiredPageNum) && desiredPageNum > 0 && desiredPageNum <= pageStartIndices.length) {
          startIndex = pageStartIndices[desiredPageNum - 1];
          setLastPageSelected(desiredPageNum); // Salva a página selecionada
          setStartWordInput(''); // Limpa o input após usá-lo para o salto
        }
      }

      // Garante que startIndex seja válido após possíveis modificações
      if (words.length === 0 || startIndex < 0 || startIndex >= words.length) {
        startIndex = 0; // Fallback de segurança
      }
      
      // Define o índice atual
      setCurrentWordIndex(startIndex);

      // Fallback seguro: Processa o texto se words estiver vazio mas text não
      if (words.length === 0 && text.trim()) {
        processText(text.trim(), sourceType, true); // Adicionado true para preservar o índice
      }

      setIsPlaying(true);
      onFocusModeChange?.(true);
    } else {
      stopAndClearTimer();
    }
  }, [text, isPlaying, currentWordIndex, words, chunkSize, sourceType, startWordInput, pageStartIndices, lastPageSelected, onFocusModeChange, processText, stopAndClearTimer]);

  // Controle do timer RSVP
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (isPlaying && wpm > 0 && words.length > 0 && currentWordIndex < words.length) {
      const interval = (60 * 1000 * chunkSize) / wpm;
      
      // Tocar o som do metrônomo quando uma nova palavra é exibida
      if (metronomeEnabled) {
        playMetronomeSound();
      }
      
      timerRef.current = setTimeout(() => {
        setCurrentWordIndex((prevIndex: number) => {
          const nextIndex = prevIndex + chunkSize;
          if (nextIndex >= words.length) {
            stopAndClearTimer();
            return prevIndex; // Mantém o último índice visível
          }
          return nextIndex;
        });
      }, interval);
    } else if (currentWordIndex >= words.length && isPlaying) {
      stopAndClearTimer();
    }

    return () => { 
      if (timerRef.current) clearTimeout(timerRef.current); 
    };
  }, [isPlaying, wpm, words, currentWordIndex, chunkSize, stopAndClearTimer, metronomeEnabled, playMetronomeSound]);

  // Calcula o número da página atual
  const currentPageNumber = (() => {
    if (sourceType !== 'pdf' && sourceType !== 'docx') return null;
    if (pageStartIndices.length === 0) return 1;

    // Encontra o índice do maior start index menor ou igual ao word index atual
    let pageIndex = pageStartIndices.findIndex((startIndex: number, index: number) => {
      const nextStartIndex = pageStartIndices[index + 1] ?? Infinity;
      return currentWordIndex >= startIndex && currentWordIndex < nextStartIndex;
    });
    
    return pageIndex !== -1 ? pageIndex + 1 : 1;
  })();

  // Calcula o número total de páginas
  const totalPages = (() => {
    if ((sourceType === 'pdf' || sourceType === 'docx') && pageStartIndices.length > 0) {
      return pageStartIndices.length;
    } else {
      return words.length > 0 ? 1 : 0; // Retorna 0 se não houver palavras
    }
  })();

  // Calcula a porcentagem de progresso
  const calculateProgressPercentage = useCallback(() => {
    if (words.length === 0) return 0;
    return Math.min(100, Math.round((currentWordIndex / words.length) * 100));
  }, [currentWordIndex, words.length]);

  return {
    text,
    setText,
    words,
    currentWordIndex,
    setCurrentWordIndex,
    isPlaying,
    wpm,
    setWpm,
    chunkSize,
    setChunkSize,
    sourceType,
    setSourceType,
    pageStartIndices,
    setPageStartIndices,
    startWordInput,
    setStartWordInput,
    lastPageSelected,
    setLastPageSelected,
    processText,
    togglePlay,
    stopAndClearTimer,
    calculateProgressPercentage,
    currentPageNumber,
    totalPages,
    metronomeEnabled,
    setMetronomeEnabled,
    metronomeVolume,
    setMetronomeVolume,
    metronomeSoundType,
    setMetronomeSoundType,
    metronomeSoundSource,
    setMetronomeSoundSource
  };
} 