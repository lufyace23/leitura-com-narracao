import { useRef, useEffect, useCallback, useState } from 'react';

// URLs para arquivos de som (serão precarregados)
const SOUND_FILES = {
  click: '/sounds/click.mp3',
  beep: '/sounds/beep.mp3',
  ping: '/sounds/ping.mp3'
};

// Tipo de fonte de som
export type SoundSourceType = 'generated' | 'file';

interface UseMetronomeSoundProps {
  enabled: boolean;
  volume: number;
  soundType: 'click' | 'beep' | 'ping';
  soundSource?: SoundSourceType;
}

export function useMetronomeSound({
  enabled: initialEnabled = false,
  volume: initialVolume = 0.5,
  soundType: initialSoundType = 'click',
  soundSource: initialSoundSource = 'generated'
}: Partial<UseMetronomeSoundProps> = {}) {
  // Estados para controlar as configurações de som
  const [enabled, setEnabled] = useState(initialEnabled);
  const [volume, setVolume] = useState(initialVolume);
  const [soundType, setSoundType] = useState<'click' | 'beep' | 'ping'>(initialSoundType);
  const [soundSource, setSoundSource] = useState<SoundSourceType>(initialSoundSource);
  
  // Referências para áudio
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const audioElementsRef = useRef<Record<string, HTMLAudioElement>>({});
  
  // Precarregar os arquivos de áudio
  useEffect(() => {
    // Se estiver usando arquivos de som, precarregar os arquivos
    if (soundSource === 'file') {
      Object.entries(SOUND_FILES).forEach(([type, url]) => {
        if (!audioElementsRef.current[type]) {
          const audio = new Audio(url);
          audio.preload = 'auto';
          audio.volume = volume;
          audioElementsRef.current[type] = audio;
          
          // Carregar o áudio
          audio.load();
        }
      });
    }
    
    return () => {
      // Limpar os elementos de áudio
      Object.values(audioElementsRef.current).forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      audioElementsRef.current = {};
    };
  }, [soundSource]);
  
  // Atualizar o volume dos elementos de áudio quando mudar
  useEffect(() => {
    Object.values(audioElementsRef.current).forEach(audio => {
      audio.volume = volume;
    });
  }, [volume]);
  
  // Inicializar o contexto de áudio sob demanda
  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      gainNodeRef.current = audioContextRef.current.createGain();
      gainNodeRef.current.connect(audioContextRef.current.destination);
    }
    
    // Atualizar o volume
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
    
    return audioContextRef.current;
  }, [volume]);

  // Criar um som baseado no tipo selecionado
  const createSound = useCallback(() => {
    const audioContext = getAudioContext();
    const oscillator = audioContext.createOscillator();
    
    // Configurar o tipo de som
    switch (soundType) {
      case 'beep':
        oscillator.type = 'sine';
        oscillator.frequency.value = 880; // Frequência de 880Hz (Lá)
        break;
      case 'ping':
        oscillator.type = 'sine';
        oscillator.frequency.value = 1046.5; // Frequência de 1046.5Hz (Dó alto)
        break;
      case 'click':
      default:
        oscillator.type = 'square';
        oscillator.frequency.value = 330; // Frequência de 330Hz
    }
    
    return oscillator;
  }, [getAudioContext, soundType]);

  // Função para reproduzir o som do metrônomo
  const playSound = useCallback(() => {
    if (!enabled) return;
    
    try {
      if (soundSource === 'file') {
        // Usar elemento de áudio
        const audio = audioElementsRef.current[soundType];
        if (audio) {
          // Reiniciar a reprodução se já estiver tocando
          audio.currentTime = 0;
          audio.play().catch(err => {
            console.error('Erro ao reproduzir áudio:', err);
            // Fallback para som gerado em caso de erro
            playSoundGenerated();
          });
        } else {
          // Fallback para som gerado se o arquivo não estiver disponível
          playSoundGenerated();
        }
      } else {
        // Usar Web Audio API para gerar som
        playSoundGenerated();
      }
    } catch (error) {
      console.error('Erro ao reproduzir som do metrônomo:', error);
    }
  }, [enabled, soundSource, soundType]);
  
  // Função para reproduzir som gerado usando Web Audio API
  const playSoundGenerated = useCallback(() => {
    if (!enabled) return;
    
    try {
      const audioContext = getAudioContext();
      const oscillator = createSound();
      
      // Conectar ao nó de ganho para controle de volume
      oscillator.connect(gainNodeRef.current!);
      
      // Configurar duração curta para som percussivo
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.05);
    } catch (error) {
      console.error('Erro ao gerar som do metrônomo:', error);
    }
  }, [enabled, getAudioContext, createSound]);

  // Limpar recursos ao desmontar o componente
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  return {
    playSound,
    enabled,
    setEnabled,
    volume,
    setVolume,
    soundType,
    setSoundType,
    soundSource,
    setSoundSource
  };
} 