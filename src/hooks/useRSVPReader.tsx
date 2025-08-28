import { useState, useCallback, useEffect, useRef } from 'react';
import { SourceType } from './useFileProcessor';
import { useMetronomeSound, SoundSourceType } from './useMetronomeSound';

interface UseRSVPReaderProps {
  onFocusModeChange?: (isFocus: boolean) => void;
}

// Definindo o que o hook vai retornar
interface UseRSVPReaderReturn {
  text: string;
  setText: React.Dispatch<React.SetStateAction<string>>;
  words: string[];
  currentWordIndex: number;
  setCurrentWordIndex: (index: number) => void;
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
  processText: (text: string, sourceType: SourceType, skipStart?: boolean) => void;
  togglePlay: () => void;
  stopAndClearTimer: () => void;
  calculateProgressPercentage: () => number;
  currentPageNumber: number;
  totalPages: number;
  metronomeEnabled: boolean;
  setMetronomeEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  metronomeVolume: number;
  setMetronomeVolume: React.Dispatch<React.SetStateAction<number>>;
  metronomeSoundType: string;
  setMetronomeSoundType: React.Dispatch<React.SetStateAction<string>>;
  metronomeSoundSource: SoundSourceType;
  setMetronomeSoundSource: React.Dispatch<React.SetStateAction<SoundSourceType>>;
}

export function useRSVPReader({ onFocusModeChange }: UseRSVPReaderProps = {}): UseRSVPReaderReturn {
  // Estados principais
  const [text, setText] = useState('');
  const [words, setWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Configurações
  const [wpm, setWpm] = useState(250);
  const [chunkSize, setChunkSize] = useState(1);
  const [sourceType, setSourceType] = useState<SourceType>('unknown');
  const [pageStartIndices, setPageStartIndices] = useState<number[]>([]);
  const [startWordInput, setStartWordInput] = useState('');
  const [lastPageSelected, setLastPageSelected] = useState<number | null>(null);

  // Configurações do metrônomo
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [metronomeVolume, setMetronomeVolume] = useState(0.5);
  const [metronomeSoundType, setMetronomeSoundType] = useState<string>('click');
  const [metronomeSoundSource, setMetronomeSoundSource] = useState<SoundSourceType>('file');

  // Dados calculados
  const [currentPageNumber, setCurrentPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Refs para lidar com timing e manter valores entre re-renders
  const timerIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const timeoutMsRef = useRef<number>(calculateTimeoutMs(wpm));
  
  // Ref para controlar se o componente está montado
  const isMountedRef = useRef(true);

  // Hook para controle do som do metrônomo
  const metronomeSound = useMetronomeSound({
    enabled: metronomeEnabled,
    volume: metronomeVolume,
    soundType: metronomeSoundType as 'click' | 'beep' | 'ping',
    soundSource: metronomeSoundSource
  });

  // Marca o componente como desmontado quando ele é destruído
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Calcula o atraso em ms com base no WPM
  function calculateTimeoutMs(wordsPerMinute: number): number {
    // Proteção contra valores inválidos
    if (wordsPerMinute <= 0) return 60000; // 1 minuto
    return 60000 / wordsPerMinute;
  }

  // Processa o texto, transformando-o em palavras
  const processText = useCallback((newText: string, newSourceType: SourceType, skipStart: boolean = false) => {
    console.log('Processando texto:', newText ? `${newText.substring(0, 20)}... (${newText.length} caracteres)` : 'vazio');
    console.log('Tipo de fonte:', newSourceType);
    
    if (!newText || !newText.trim()) {
      setWords([]);
      setCurrentWordIndex(0);
      setCurrentPageNumber(1);
      setTotalPages(1);
      return;
    }

    // Atualiza o tipo de fonte
    setSourceType(newSourceType);

    // Divide o texto em palavras
    const wordList = newText.trim().split(/\s+/).filter(word => word.length > 0);
    
    // Atualiza as palavras
    setWords(wordList);
    console.log(`Texto processado com ${wordList.length} palavras`);
    
    // Atualiza páginas totais para PDF ou DOCX
    if (newSourceType === 'pdf' || newSourceType === 'docx') {
      const newTotalPages = Math.max(1, pageStartIndices.length);
      setTotalPages(newTotalPages);
      console.log(`Total de páginas: ${newTotalPages}`);
    } else {
      setTotalPages(1);
    }

    // Se não for para pular a configuração inicial, processa o start word
    if (!skipStart) {
      setCurrentWordIndex(0);
      setCurrentPageNumber(1);
      setStartWordInput('');
    }
  }, [pageStartIndices]);

  // Avança para a próxima palavra
  const advanceWord = useCallback(() => {
    if (words.length === 0) return;

    // Verifica se chegou ao final do texto
    if (currentWordIndex >= words.length - chunkSize) {
      stopAndClearTimer();
      return;
    }

    // Toca o som do metrônomo, se ativado
    if (metronomeEnabled) {
      metronomeSound.playSound();
    }

    // Atualiza o índice da palavra
    setCurrentWordIndex(prevIndex => {
      const newIndex = prevIndex + chunkSize;
      
      // Atualiza a página atual para documentos paginados
      if (sourceType === 'pdf' || sourceType === 'docx') {
        const newPageNumber = calculateCurrentPage(newIndex);
        setCurrentPageNumber(newPageNumber);
      }
      
      return Math.min(newIndex, words.length - 1);
    });
  }, [words, currentWordIndex, chunkSize, sourceType, metronomeEnabled, metronomeSound]);

  // Calcula a página atual com base no índice da palavra
  const calculateCurrentPage = useCallback((wordIndex: number): number => {
    if (pageStartIndices.length === 0) return 1;
    
    // Encontra a página que contém a palavra atual
    for (let i = pageStartIndices.length - 1; i >= 0; i--) {
      if (wordIndex >= pageStartIndices[i]) {
        return i + 1;
      }
    }
    
    return 1;
  }, [pageStartIndices]);

  // Timer de animação para avanço das palavras
  const startTimer = useCallback(() => {
    if (timerIdRef.current !== null) return;
    
    const tick = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      
      const elapsed = timestamp - lastTimeRef.current;
      
      if (elapsed >= timeoutMsRef.current) {
        lastTimeRef.current = timestamp;
        advanceWord();
      }
      
      timerIdRef.current = requestAnimationFrame(tick);
    };
    
    timerIdRef.current = requestAnimationFrame(tick);
  }, [advanceWord]);

  // Para e limpa o timer
  const stopAndClearTimer = useCallback(() => {
    if (timerIdRef.current !== null) {
      cancelAnimationFrame(timerIdRef.current);
      timerIdRef.current = null;
    }
    lastTimeRef.current = 0;
    
    // Atualiza o metronomeEnabled diretamente no metronomeSound também
    if (metronomeEnabled) {
      metronomeSound.setEnabled(false);
    }
  }, [metronomeEnabled, metronomeSound]);

  // Inicia ou pausa a leitura
  const togglePlay = useCallback(() => {
    const newIsPlaying = !isPlaying;
    
    setIsPlaying(newIsPlaying);
    
    if (newIsPlaying) {
      startTimer();
    } else {
      stopAndClearTimer();
    }
    
    // Notifica a mudança do modo de foco, se houver callback
    if (onFocusModeChange) {
      onFocusModeChange(newIsPlaying);
    }
  }, [isPlaying, startTimer, stopAndClearTimer, onFocusModeChange]);

  // Atualiza o timeout quando o WPM muda
  useEffect(() => {
    timeoutMsRef.current = calculateTimeoutMs(wpm);
  }, [wpm]);

  // Calcula a porcentagem de progresso
  const calculateProgressPercentage = useCallback((): number => {
    if (words.length === 0) return 0;
    return Math.min(100, Math.round((currentWordIndex / words.length) * 100));
  }, [currentWordIndex, words.length]);

  // Processa o input de página inicial (para PDFs/DOCs)
  useEffect(() => {
    if (!startWordInput || (sourceType !== 'pdf' && sourceType !== 'docx')) return;
    
    const pageNumber = parseInt(startWordInput, 10);
    
    if (!isNaN(pageNumber) && pageNumber > 0 && pageNumber <= pageStartIndices.length) {
      const wordIndex = pageStartIndices[pageNumber - 1];
      setCurrentWordIndex(wordIndex);
      setCurrentPageNumber(pageNumber);
      setLastPageSelected(pageNumber);
    }
  }, [startWordInput, sourceType, pageStartIndices]);

  // Atualiza a página atual quando o índice da palavra muda
  useEffect(() => {
    if (sourceType === 'pdf' || sourceType === 'docx') {
      const newPageNumber = calculateCurrentPage(currentWordIndex);
      setCurrentPageNumber(newPageNumber);
    }
  }, [currentWordIndex, sourceType, calculateCurrentPage]);

  // Sincroniza as configurações de metrônomo
  useEffect(() => {
    metronomeSound.setEnabled(metronomeEnabled);
    metronomeSound.setVolume(metronomeVolume);
    metronomeSound.setSoundType(metronomeSoundType as 'click' | 'beep' | 'ping');
    metronomeSound.setSoundSource(metronomeSoundSource);
  }, [metronomeEnabled, metronomeVolume, metronomeSoundType, metronomeSoundSource, metronomeSound]);

  // Limpa o timer ao desmontar o componente
  useEffect(() => {
    return () => {
      if (timerIdRef.current !== null) {
        cancelAnimationFrame(timerIdRef.current);
      }
    };
  }, []);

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