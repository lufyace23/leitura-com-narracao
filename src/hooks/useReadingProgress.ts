import { useState, useEffect, useCallback, useRef } from 'react';
import { SourceType } from './useFileProcessor';
import { SoundSourceType } from './useMetronomeSound';

// Função debounce simples
function debounce<T extends (...args: any[]) => void>(func: T, wait: number) {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<T>): void => {
    if (timeout !== null) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => {
      timeout = null;
      func(...args);
    }, wait);
  };

  debounced.cancel = () => {
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
  };

  return debounced;
}

// Chaves para armazenamento com redundância
const STORAGE_KEY = 'rsvp-reader-progress';
const BACKUP_KEY = 'rsvp-reader-progress-backup';
const SESSION_STORAGE_KEY = 'rsvp-reader-progress-session';

export interface ReadingSession {
  id: string;
  timestamp: number;
  text: string;
  currentWordIndex: number;
  sourceType: SourceType;
  wpm: number;
  chunkSize: number;
  pageStartIndices: number[];
  lastPageSelected?: number;
  metronomeEnabled?: boolean;
  metronomeVolume?: number;
  metronomeSoundType?: 'click' | 'beep' | 'ping';
  metronomeSoundSource?: SoundSourceType;
}

interface ReadingProgressStorage {
  [key: string]: ReadingSession; // Cada chave é um hash do texto
}

interface UseReadingProgressProps {
  limit?: number; // Limite de sessões armazenadas
}

export type SaveProgressParams = Omit<ReadingSession, 'id' | 'timestamp'>;

interface UseReadingProgressReturn {
  saveProgress: (params: SaveProgressParams) => void;
  loadProgress: (textHash: string) => ReadingSession | null;
  getRecentSessions: () => ReadingSession[];
  clearProgress: (sessionId?: string) => void;
  hasStoredProgress: (text: string) => boolean;
  getTextHash: (text: string) => string;
}

// Verificar disponibilidade de armazenamento
function isStorageAvailable(type: 'localStorage' | 'sessionStorage'): boolean {
  try {
    const storage = window[type];
    const testKey = `__storage_test__${Math.random()}`;
    storage.setItem(testKey, '1');
    const result = storage.getItem(testKey) === '1';
    storage.removeItem(testKey);
    return result;
  } catch (e) {
    return false;
  }
}

// Funções de armazenamento com sistema duplo e backup
const getStoredSessions = (): ReadingProgressStorage => {
  try {
    // Tentar localStorage primeiro
    if (isStorageAvailable('localStorage')) {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        try {
          return JSON.parse(data);
        } catch (parseError) {
          console.error('Erro ao analisar dados do localStorage:', parseError);
          
          // Tentar backup
          const backupData = localStorage.getItem(BACKUP_KEY);
          if (backupData) {
            try {
              return JSON.parse(backupData);
            } catch (backupError) {
              console.error('Erro ao analisar backup:', backupError);
            }
          }
        }
      }
    }
    
    // Tentar sessionStorage como fallback
    if (isStorageAvailable('sessionStorage')) {
      const sessionData = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (sessionData) {
        try {
          return JSON.parse(sessionData);
        } catch (parseError) {
          console.error('Erro ao analisar dados do sessionStorage:', parseError);
        }
      }
    }
  } catch (error) {
    console.error('Erro ao acessar armazenamento:', error);
  }
  
  return {};
};

// Salvar com redundância e backup
const saveStoredSessions = (data: ReadingProgressStorage): boolean => {
  let savedAnywhere = false;
  
  try {
    // Validar dados
    if (!data || typeof data !== 'object') {
      console.error('Dados inválidos para salvar');
      return false;
    }
    
    const serialized = JSON.stringify(data);
    
    // Tentar localStorage
    if (isStorageAvailable('localStorage')) {
      try {
        // Backup dos dados anteriores
        const prevData = localStorage.getItem(STORAGE_KEY);
        if (prevData) {
          localStorage.setItem(BACKUP_KEY, prevData);
        }
        
        localStorage.setItem(STORAGE_KEY, serialized);
        savedAnywhere = true;
      } catch (localError) {
        console.error('Erro ao salvar no localStorage:', localError);
      }
    }
    
    // Salvar também no sessionStorage para redundância
    if (isStorageAvailable('sessionStorage')) {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
        savedAnywhere = true;
      } catch (sessionError) {
        console.error('Erro ao salvar no sessionStorage:', sessionError);
      }
    }
    
    return savedAnywhere;
  } catch (error) {
    console.error('Erro geral ao salvar dados:', error);
    return false;
  }
};

export function useReadingProgress({ limit = 15 }: UseReadingProgressProps = {}): UseReadingProgressReturn {
  // Estado e referências
  const [sessions, setSessions] = useState<ReadingProgressStorage>({});
  const sessionsRef = useRef<ReadingProgressStorage>({});
  const debouncedSaveRef = useRef<ReturnType<typeof debounce> | null>(null);
  
  // Carregar sessões na inicialização
  useEffect(() => {
    try {
      const storedSessions = getStoredSessions();
      setSessions(storedSessions);
      sessionsRef.current = storedSessions;
      console.log(`${Object.keys(storedSessions).length} sessões carregadas`);
    } catch (error) {
      console.error('Erro ao inicializar sessões:', error);
    }
    
    // Verificar e alertar sobre disponibilidade de armazenamento
    const hasLocalStorage = isStorageAvailable('localStorage');
    const hasSessionStorage = isStorageAvailable('sessionStorage');
    
    if (!hasLocalStorage && !hasSessionStorage) {
      console.error('Nenhum método de armazenamento disponível!');
      alert('Aviso: O armazenamento está desativado em seu navegador. Suas sessões não serão salvas.');
    }
  }, []);
  
  // Manter referência atualizada
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);
  
  // Função para gerar hash de texto
  const getTextHash = useCallback((text: string): string => {
    let hash = 0;
    if (!text || text.length === 0) return hash.toString();
    
    const sample = text.slice(0, 1000);
    for (let i = 0; i < sample.length; i++) {
      const char = sample.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return `${Math.abs(hash)}`;
  }, []);
  
  // Função que realmente executa o salvamento com múltiplas estratégias
  const performSave = useCallback((params: SaveProgressParams): void => {
    if (!params.text || !params.text.trim()) {
      console.warn('Tentativa de salvar sessão sem texto');
      return;
    }
    
    try {
      const hash = getTextHash(params.text);
      const session: ReadingSession = {
        id: hash,
        timestamp: Date.now(),
        ...params
      };
      
      // Implementar salvamento com retentativas e estratégias
      const saveWithRetries = async () => {
        // Estratégia 1: Salvar todas as sessões
        try {
          const currentSessions = {...sessionsRef.current};
          currentSessions[hash] = session;
          
          // Limitar número de sessões
          const entries = Object.entries(currentSessions)
            .sort((a, b) => b[1].timestamp - a[1].timestamp)
            .slice(0, limit);
          const limitedSessions = Object.fromEntries(entries);
          
          if (saveStoredSessions(limitedSessions)) {
            setSessions(limitedSessions);
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 1:', error);
        }
        
        // Estratégia 2: Salvar apenas sessão atual + algumas recentes
        try {
          const recentEntries = Object.entries(sessionsRef.current)
            .filter(([key]) => key !== hash)
            .sort((a, b) => b[1].timestamp - a[1].timestamp)
            .slice(0, 5);
          
          const minimalSessions = Object.fromEntries(recentEntries);
          minimalSessions[hash] = session;
          
          if (saveStoredSessions(minimalSessions)) {
            setSessions(prev => ({...prev, ...minimalSessions}));
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 2:', error);
        }
        
        // Estratégia 3: Salvar apenas a sessão atual
        try {
          const singleSession = {[hash]: session};
          
          if (saveStoredSessions(singleSession)) {
            setSessions(prev => ({...prev, [hash]: session}));
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 3:', error);
        }
        
        // Estratégia 4: Versão reduzida da sessão
        try {
          const minimalSession: ReadingSession = {
            id: hash,
            timestamp: Date.now(),
            text: params.text.slice(0, 3000),
            currentWordIndex: params.currentWordIndex,
            sourceType: params.sourceType,
            wpm: params.wpm,
            chunkSize: params.chunkSize,
            pageStartIndices: params.pageStartIndices.slice(0, 10)
          };
          
          const emergencySession = {[hash]: minimalSession};
          
          if (saveStoredSessions(emergencySession)) {
            setSessions(prev => ({...prev, [hash]: minimalSession}));
            return true;
          }
          
          // Última tentativa: dados críticos como texto
          if (isStorageAvailable('sessionStorage')) {
            const criticalData = JSON.stringify({
              index: params.currentWordIndex,
              wpm: params.wpm
            });
            sessionStorage.setItem(`emergency-${hash}`, criticalData);
            console.log('Salvou dados críticos como último recurso');
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 4:', error);
        }
        
        return false;
      };
      
      saveWithRetries();
    } catch (error) {
      console.error('Erro geral ao salvar:', error);
    }
  }, [getTextHash, limit]);
  
  // Configurar salvamento automático e listeners de eventos
  useEffect(() => {
    const debouncedSave = debounce(performSave, 1000);
    debouncedSaveRef.current = debouncedSave;
    
    // Função para salvar imediatamente antes de sair
    const saveImmediately = () => {
      if (debouncedSaveRef.current) {
        debouncedSaveRef.current.cancel();
      }
      
      const latestSessions = sessionsRef.current;
      if (Object.keys(latestSessions).length > 0) {
        console.log('Salvamento de emergência...');
        saveStoredSessions(latestSessions);
      }
    };
    
    // Adicionar listeners para eventos de saída
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        saveImmediately();
      }
    });
    
    window.addEventListener('pagehide', saveImmediately);
    window.addEventListener('beforeunload', saveImmediately);
    
    // Salvamento periódico a cada minuto
    const intervalId = setInterval(() => {
      if (Object.keys(sessionsRef.current).length > 0) {
        saveStoredSessions(sessionsRef.current);
      }
    }, 60000);
    
    return () => {
      // Limpar ao desmontar
      saveImmediately();
      
      document.removeEventListener('visibilitychange', saveImmediately);
      window.removeEventListener('pagehide', saveImmediately);
      window.removeEventListener('beforeunload', saveImmediately);
      
      clearInterval(intervalId);
      
      if (debouncedSaveRef.current) {
        debouncedSaveRef.current.cancel();
      }
    };
  }, []);
  
  // API pública
  const saveProgress = useCallback((params: SaveProgressParams): void => {
    if (!params.text || !params.text.trim()) return;
    
    if (debouncedSaveRef.current) {
      debouncedSaveRef.current(params);
    } else {
      performSave(params);
    }
  }, [performSave]);
  
  const loadProgress = useCallback((textHash: string): ReadingSession | null => {
    try {
      // Tentar memória primeiro
      if (sessions[textHash]) {
        return sessions[textHash];
      }
      
      // Caso contrário, buscar do armazenamento
      const stored = getStoredSessions();
      return stored[textHash] || null;
    } catch (error) {
      console.error('Erro ao carregar progresso:', error);
      return null;
    }
  }, [sessions]);
  
  const hasStoredProgress = useCallback((text: string): boolean => {
    if (!text) return false;
    
    try {
      const textHash = getTextHash(text);
      
      // Verificar em memória
      if (sessions[textHash]) {
        return true;
      }
      
      // Verificar em armazenamento
      const stored = getStoredSessions();
      return !!stored[textHash];
    } catch (error) {
      console.error('Erro ao verificar progresso:', error);
      return false;
    }
  }, [getTextHash, sessions]);
  
  const getRecentSessions = useCallback((): ReadingSession[] => {
    try {
      // Combinar dados em memória com armazenados
      const stored = getStoredSessions();
      const allSessions = {...stored, ...sessions};
      
      return Object.values(allSessions)
        .sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      console.error('Erro ao obter sessões:', error);
      return [];
    }
  }, [sessions]);
  
  const clearProgress = useCallback((sessionId?: string): void => {
    try {
      if (sessionId) {
        // Limpar uma sessão específica
        setSessions(prev => {
          const newSessions = {...prev};
          delete newSessions[sessionId];
          
          // Atualizar armazenamento
          saveStoredSessions(newSessions);
          
          return newSessions;
        });
      } else {
        // Limpar todas as sessões
        setSessions({});
        
        // Limpar todos os armazenamentos
        if (isStorageAvailable('localStorage')) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(BACKUP_KEY);
        }
        
        if (isStorageAvailable('sessionStorage')) {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
    } catch (error) {
      console.error('Erro ao limpar progresso:', error);
    }
  }, []);
  
  return {
    saveProgress,
    loadProgress,
    getRecentSessions,
    clearProgress,
    hasStoredProgress,
    getTextHash
  };
} 