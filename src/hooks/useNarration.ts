import { useState, useRef, useEffect, useCallback } from 'react';

// Configurações padrão para narração
const DEFAULT_SETTINGS = {
  enabled: false,
  voice: null as SpeechSynthesisVoice | null,
  rate: 1.0,
  pitch: 1.0,
  volume: 0.8,
  autoStart: true,
  pauseOnClick: false
};

interface NarrationSettings {
  enabled: boolean;
  voice: SpeechSynthesisVoice | null;
  rate: number;
  pitch: number;
  volume: number;
  autoStart: boolean;
  pauseOnClick: boolean;
}

interface UseNarrationReturn {
  // Estado
  isNarrating: boolean;
  settings: NarrationSettings;
  availableVoices: SpeechSynthesisVoice[];
  isSupported: boolean;
  error: string | null;
  
  // Ações
  startNarration: (text: string) => void;
  pauseNarration: () => void;
  resumeNarration: () => void;
  stopNarration: () => void;
  updateSettings: (settings: Partial<NarrationSettings>) => void;
}

export function useNarration(): UseNarrationReturn {
  const [settings, setSettings] = useState<NarrationSettings>(DEFAULT_SETTINGS);
  const [isNarrating, setIsNarrating] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Verificar suporte e carregar vozes
  useEffect(() => {
    if ('speechSynthesis' in window) {
      setIsSupported(true);
      
      const loadVoices = () => {
        const voices = speechSynthesis.getVoices();
        setAvailableVoices(voices);
        
        // Selecionar voz padrão em português se disponível
        if (!settings.voice && voices.length > 0) {
          const portugueseVoice = voices.find(voice => 
            voice.lang.startsWith('pt') || voice.lang.includes('BR')
          );
          if (portugueseVoice) {
            setSettings(prev => ({ ...prev, voice: portugueseVoice }));
          }
        }
      };
      
      // Carregar vozes imediatamente se já estiverem disponíveis
      const voices = speechSynthesis.getVoices();
      if (voices.length > 0) {
        loadVoices();
      } else {
        // Aguardar carregamento das vozes
        speechSynthesis.onvoiceschanged = loadVoices;
      }
    } else {
      setError('Navegador não suporta síntese de fala');
      setIsSupported(false);
    }

    // Cleanup
    return () => {
      if (speechSynthesis) {
        speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // Preprocessar texto para melhor síntese de fala
  const preprocessText = useCallback((text: string): string => {
    return text
      // Remover espaços excessivos
      .replace(/\s+/g, ' ')
      // Normalizar pontuação para melhor fala
      .replace(/\.\.\./, ', pausa longa,')
      .replace(/--/, ', pausa,')
      // Tratar abreviações comuns
      .replace(/\bDr\./g, 'Doutor')
      .replace(/\bSra?\./g, 'Senhora')
      .replace(/\bProf\./g, 'Professor')
      // Remover caracteres que podem causar problemas
      .replace(/[^\w\s.,!?;:()-]/g, '')
      .trim();
  }, []);

  const startNarration = useCallback((text: string) => {
    if (!settings.enabled || !text.trim() || !isSupported) return;

    try {
      // Cancelar narração anterior
      speechSynthesis.cancel();
      
      const processedText = preprocessText(text);
      const utterance = new SpeechSynthesisUtterance(processedText);
      
      // Aplicar configurações
      if (settings.voice) utterance.voice = settings.voice;
      utterance.rate = settings.rate;
      utterance.pitch = settings.pitch;
      utterance.volume = settings.volume;

      // Eventos
      utterance.onstart = () => {
        setIsNarrating(true);
        setError(null);
      };
      
      utterance.onend = () => {
        setIsNarrating(false);
        currentUtteranceRef.current = null;
      };
      
      utterance.onerror = (event) => {
        setError(`Erro na síntese de fala: ${event.error}`);
        setIsNarrating(false);
        currentUtteranceRef.current = null;
        console.error('Speech synthesis error:', event);
      };

      currentUtteranceRef.current = utterance;
      speechSynthesis.speak(utterance);
    } catch (err) {
      setError('Erro ao iniciar narração');
      setIsNarrating(false);
      console.error('Narration error:', err);
    }
  }, [settings, isSupported, preprocessText]);

  const pauseNarration = useCallback(() => {
    if (speechSynthesis.speaking && !speechSynthesis.paused) {
      speechSynthesis.pause();
      setIsNarrating(false);
    }
  }, []);

  const resumeNarration = useCallback(() => {
    if (speechSynthesis.paused) {
      speechSynthesis.resume();
      setIsNarrating(true);
    }
  }, []);

  const stopNarration = useCallback(() => {
    speechSynthesis.cancel();
    setIsNarrating(false);
    currentUtteranceRef.current = null;
  }, []);

  const updateSettings = useCallback((newSettings: Partial<NarrationSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
    
    // Se desabilitou a narração, parar imediatamente
    if (newSettings.enabled === false) {
      stopNarration();
    }
  }, [stopNarration]);

  // Limpar recursos ao desmontar o componente
  useEffect(() => {
    return () => {
      if (speechSynthesis && speechSynthesis.speaking) {
        speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    // Estado
    isNarrating,
    settings,
    availableVoices,
    isSupported,
    error,
    
    // Ações
    startNarration,
    pauseNarration,
    resumeNarration,
    stopNarration,
    updateSettings
  };
}