import { useCallback, useRef } from 'react';
import { NotificationType } from '../types/NotificationTypes';

type SoundMap = {
  [key in NotificationType]: string;
};

const DEFAULT_SOUNDS: SoundMap = {
  success: '/sounds/success.mp3',
  error: '/sounds/error.mp3',
  warning: '/sounds/warning.mp3',
  info: '/sounds/info.mp3'
};

interface UseNotificationSoundOptions {
  enabled?: boolean;
  volume?: number;
  sounds?: Partial<SoundMap>;
}

export const useNotificationSound = (options: UseNotificationSoundOptions = {}) => {
  const {
    enabled = true,
    volume = 0.5,
    sounds = {}
  } = options;

  // Combinando sons padrão com os personalizados
  const soundMap = useRef<SoundMap>({
    ...DEFAULT_SOUNDS,
    ...sounds
  });

  // Cria e configura um elemento de áudio
  const createAudio = useCallback((src: string): HTMLAudioElement => {
    const audio = new Audio(src);
    audio.volume = Math.min(Math.max(volume, 0), 1); // Garante que o volume esteja entre 0 e 1
    return audio;
  }, [volume]);

  // Toca o som para o tipo de notificação
  const playSound = useCallback((type: NotificationType): void => {
    if (!enabled) return;

    try {
      const soundSrc = soundMap.current[type];
      if (soundSrc) {
        const audio = createAudio(soundSrc);
        audio.play().catch(error => {
          console.error('Erro ao reproduzir som de notificação:', error);
        });
      }
    } catch (error) {
      console.error('Erro ao processar som de notificação:', error);
    }
  }, [enabled, createAudio]);

  return { playSound };
}; 