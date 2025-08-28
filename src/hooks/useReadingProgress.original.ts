import { useState, useEffect, useCallback, useRef } from 'react';
import { SourceType } from './useFileProcessor';
import { SoundSourceType } from './useMetronomeSound';

// Função debounce simples (pode ser substituída por lodash.debounce se preferir)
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

  // Função para cancelar execuções pendentes
  debounced.cancel = () => {
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
  };

  return debounced;
}

// Chave para armazenamento no localStorage
const STORAGE_KEY = 'rsvp-reader-progress';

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

// Definindo um tipo específico para os parâmetros de saveProgress
export type SaveProgressParams = Omit<ReadingSession, 'id' | 'timestamp'>;

interface UseReadingProgressReturn {
  saveProgress: (params: SaveProgressParams) => void;
  loadProgress: (textHash: string) => ReadingSession | null;
  getRecentSessions: () => ReadingSession[];
  clearProgress: (sessionId?: string) => void;
  hasStoredProgress: (text: string) => boolean;
  getTextHash: (text: string) => string;
}

// Funções auxiliares para trabalhar diretamente com localStorage
const getStoredSessions = (): ReadingProgressStorage => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    console.log('Lendo localStorage:', data ? 'Dados encontrados' : 'Nenhum dado');
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Erro ao ler localStorage:', error);
    // Tentar limpar o armazenamento corrompido
    try {
      localStorage.removeItem(STORAGE_KEY);
      console.warn('Armazenamento possivelmente corrompido foi removido');
    } catch (clearError) {
      console.error('Não foi possível limpar o armazenamento:', clearError);
    }
  }
  return {};
};

const saveStoredSessions = (data: ReadingProgressStorage): boolean => {
  try {
    // Verificar se temos acesso ao localStorage
    if (typeof localStorage === 'undefined') {
      console.error('localStorage não está disponível');
      return false;
    }

    // Validar dados antes de salvar
    if (!data || typeof data !== 'object') {
      console.error('Dados inválidos para salvar:', data);
      return false;
    }

    // Tente serializar os dados primeiro para validar
    const serialized = JSON.stringify(data);
    if (!serialized) {
      console.error('Falha ao serializar dados');
      return false;
    }

    try {
      // Limpar o armazenamento antes de salvar pode reduzir problemas de corrupção
      localStorage.removeItem(STORAGE_KEY);
      
      // Tentativa de salvamento
      localStorage.setItem(STORAGE_KEY, serialized);
      
      // Verificação imediata de salvamento
      const verification = localStorage.getItem(STORAGE_KEY);
      if (!verification) {
        console.error('Falha na verificação do salvamento');
        return false;
      }
      
      console.log(`Salvando no localStorage: ${Object.keys(data).length} sessões`);
      return true;
    } catch (storageError) {
      // Trata erros específicos de armazenamento
      console.error('Erro específico ao salvar no localStorage:', storageError);
      
      // Verificar e relatar erros de quota excedida
      if (storageError instanceof DOMException && 
          (storageError.name === 'QuotaExceededError' || 
           storageError.code === 22 || 
           storageError.code === 1014)) {
        console.error('Quota de armazenamento excedida. Tentando reduzir o tamanho dos dados...');
        
        // Tentar novamente com menos sessões se for um erro de quota
        try {
          const entries = Object.entries(data);
          if (entries.length > 3) {
            // Manter apenas as 3 sessões mais recentes em caso de erro de quota
            entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
            const reducedData = Object.fromEntries(entries.slice(0, 3));
            
            // Limpar armazenamento corrompido
            localStorage.removeItem(STORAGE_KEY);
            
            // Tenta salvar dados reduzidos
            const reducedSerialized = JSON.stringify(reducedData);
            localStorage.setItem(STORAGE_KEY, reducedSerialized);
            
            console.log('Salvamento com dados reduzidos bem-sucedido');
            return true;
          }
        } catch (innerError) {
          console.error('Segunda tentativa de salvamento falhou:', innerError);
        }
      }
      
      return false;
    }
  } catch (error) {
    console.error('Erro geral ao salvar no localStorage:', error);
    return false;
  }
};

export function useReadingProgress({ limit = 15 }: UseReadingProgressProps = {}): UseReadingProgressReturn {
  // Estado local para armazenar as sessões em memória
  const [sessions, setSessions] = useState<ReadingProgressStorage>({});
  // Estado para rastrear se o localStorage está funcionando
  const [isLocalStorageWorking, setIsLocalStorageWorking] = useState<boolean>(true);
  // Referência para o estado mais recente das sessões, para usar nos event listeners
  const sessionsRef = useRef<ReadingProgressStorage>(sessions);
  
  // Referência para a função debounced de salvamento real
  const debouncedSaveRef = useRef<ReturnType<typeof debounce> | null>(null);

  // Verifica se o localStorage está disponível e funcionando
  useEffect(() => {
    try {
      // Teste simples para verificar se o localStorage funciona
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, '1');
      if (localStorage.getItem(testKey) === '1') {
        localStorage.removeItem(testKey);
        console.log('LocalStorage está funcionando normalmente');
        setIsLocalStorageWorking(true);
      } else {
        console.error('LocalStorage não está mantendo os valores corretamente');
        setIsLocalStorageWorking(false);
      }
    } catch (e) {
      console.error('Erro ao testar localStorage:', e);
      setIsLocalStorageWorking(false);
    }
  }, []);
  
  // Carrega as sessões do localStorage na inicialização
  useEffect(() => {
    // Só carregar se o localStorage estiver funcionando
    if (!isLocalStorageWorking) {
      console.log('Ignorando carregamento de dados - localStorage não está disponível');
      return;
    }
    
    try {
      const storedSessions = getStoredSessions();
      setSessions(storedSessions);
      console.log('Hook inicializado, sessões carregadas:', Object.keys(storedSessions).length);
    } catch (error) {
      console.error('Erro ao inicializar hook de progresso:', error);
    }
  }, [isLocalStorageWorking]); // Executa quando o status do localStorage mudar

  // Atualiza a referência das sessões sempre que o estado mudar
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  // Cria um hash simples para identificar o texto
  const getTextHash = useCallback((text: string): string => {
    try {
      let hash = 0;
      if (text.length === 0) return 'empty';
      
      // Usa apenas os primeiros 1000 caracteres para performance
      const sampleText = text.slice(0, 1000);
      
      for (let i = 0; i < sampleText.length; i++) {
        const char = sampleText.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Converte para inteiro de 32 bits
      }
      
      return hash.toString();
    } catch (error) {
      console.error('Erro ao gerar hash para texto:', error);
      // Retornar um hash baseado no timestamp para garantir unicidade
      return `fallback-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
  }, []);

  // Carrega o progresso de uma sessão pelo hash do texto
  const loadProgress = useCallback((textHash: string): ReadingSession | null => {
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando carregamento - localStorage não está disponível');
      return null;
    }
    
    try {
      const stored = getStoredSessions();
      const session = stored[textHash];
      console.log(`Carregando sessão: ${textHash}`, session ? 'Encontrada' : 'Não encontrada');
      return session || null;
    } catch (error) {
      console.error('Erro ao carregar progresso:', error);
      return null;
    }
  }, [isLocalStorageWorking]);

  // Retorna as sessões recentes ordenadas por timestamp
  const getRecentSessions = useCallback((): ReadingSession[] => {
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando busca de sessões - localStorage não está disponível');
      return [];
    }
    
    try {
      const stored = getStoredSessions();
      const sessionList = Object.values(stored).sort((a, b) => b.timestamp - a.timestamp);
      console.log(`Obtendo ${sessionList.length} sessões recentes`);
      return sessionList;
    } catch (error) {
      console.error('Erro ao obter sessões recentes:', error);
      return [];
    }
  }, [isLocalStorageWorking]);

  // Limpa o progresso de uma ou todas as sessões
  const clearProgress = useCallback((sessionId?: string): void => {
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando exclusão - localStorage não está disponível');
      return;
    }
    
    try {
      if (sessionId) {
        // Excluir uma sessão específica
        console.log(`Excluindo sessão: ${sessionId}`);
        const currentSessions = getStoredSessions();
        
        if (!currentSessions[sessionId]) {
          console.warn(`Sessão ${sessionId} não encontrada para exclusão`);
          return;
        }
        
        delete currentSessions[sessionId];
        
        const saved = saveStoredSessions(currentSessions);
        if (saved) {
          setSessions(currentSessions);
        }
      } else {
        // Excluir todas as sessões
        console.log('Excluindo todas as sessões');
        localStorage.removeItem(STORAGE_KEY);
        setSessions({});
      }
    } catch (error) {
      console.error('Erro ao limpar progresso:', error);
    }
  }, [isLocalStorageWorking]);

  // Verifica se existe progresso salvo para o texto
  const hasStoredProgress = useCallback((text: string): boolean => {
    if (!text) return false;
    
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando verificação - localStorage não está disponível');
      return false;
    }
    
    try {
      const textHash = getTextHash(text);
      const stored = getStoredSessions();
      return !!stored[textHash];
    } catch (error) {
      console.error('Erro ao verificar progresso armazenado:', error);
      return false;
    }
  }, [getTextHash, isLocalStorageWorking]);

  // Função interna REAL que faz o salvamento (lógica movida de saveProgress)
  const performSave = useCallback((params: SaveProgressParams): void => {
    // Não salvar se não houver texto
    if (!params.text || !params.text.trim()) {
      console.warn('Tentativa de salvar sessão sem texto (interno)');
      return;
    }
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando salvamento (interno) - localStorage não está disponível');
      return;
    }

    try {
      // Gerar hash para o texto para usar como identificador
      const hash = getTextHash(params.text);
      console.log(`INICIANDO salvamento REAL para sessão: ${hash}, índice: ${params.currentWordIndex}`);

      // Criar a sessão com timestamp atual
      const session: ReadingSession = {
        id: hash,
        timestamp: Date.now(),
        ...params
      };

      // Implementação robusta com tentativas múltiplas - A lógica complexa de retry agora está aqui
      const saveWithRetries = async () => {
        // Estratégia 1: Salvar diretamente ao objeto completo
        try {
          // Obter dados atuais
          const currentSessions = getStoredSessions();
          
          // Adicionar/atualizar a sessão
          currentSessions[hash] = session;
          
          // Limitar o número de sessões (manter apenas as mais recentes)
          const entries = Object.entries(currentSessions);
          const sortedEntries = entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
          const limitedEntries = sortedEntries.slice(0, limit);
          const limitedSessions = Object.fromEntries(limitedEntries);
          
          // Tentar salvar
          const result = saveStoredSessions(limitedSessions);
          if (result) {
            console.log(`Sessão [${hash}] salva com sucesso (Estratégia 1)`);
            setSessions(limitedSessions); // Atualiza estado interno
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 1 de salvamento:', error);
        }

        // Estratégia 2: Salvar apenas a sessão atual + algumas recentes
        try {
          // Garantir que o armazenamento esteja limpo
          localStorage.removeItem(STORAGE_KEY);
          
          // Obter sessões existentes e selecionar apenas algumas
          const existingSessions = getStoredSessions();
          const entries = Object.entries(existingSessions);
          const recentEntries = entries
            .filter(([key]) => key !== hash) // Remover a sessão atual
            .sort((a, b) => b[1].timestamp - a[1].timestamp)
            .slice(0, 5); // Manter apenas 5 sessões recentes
          
          // Adicionar a sessão atual
          const minimalSessions: ReadingProgressStorage = Object.fromEntries(recentEntries);
          minimalSessions[hash] = session;
          
          // Tentar salvar
          const result = saveStoredSessions(minimalSessions);
          if (result) {
            console.log(`Sessão [${hash}] salva com sucesso (Estratégia 2)`);
            setSessions(minimalSessions);
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 2 de salvamento:', error);
        }

        // Estratégia 3: Salvar apenas a sessão atual
        try {
          // Garantir que o armazenamento esteja limpo
          localStorage.removeItem(STORAGE_KEY);
          
          // Preparar objeto com apenas a sessão atual
          const singleSession: ReadingProgressStorage = {};
          singleSession[hash] = session;
          
          // Tentar salvar
          const result = saveStoredSessions(singleSession);
          if (result) {
            console.log(`Sessão [${hash}] salva com sucesso (Estratégia 3)`);
            // Atualiza estado interno apenas com a sessão salva
            setSessions(prev => {
              const newSessions = {...prev}; // Copia estado anterior
               // Garante que apenas a sessão atual exista, removendo outras se necessário
              const cleanedSessions: ReadingProgressStorage = {};
              cleanedSessions[hash] = session;
              return cleanedSessions;
            });
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 3 de salvamento:', error);
        }

        // Estratégia 4: Salvar uma versão reduzida da sessão atual
        try {
          // Limpar armazenamento e preparar versão reduzida
          localStorage.removeItem(STORAGE_KEY);
          
          // Criar versão minimalista da sessão
          const minimalSession: ReadingSession = {
            id: hash,
            timestamp: Date.now(),
            text: params.text.slice(0, 3000), // Reduzir tamanho do texto
            currentWordIndex: params.currentWordIndex,
            sourceType: params.sourceType,
            wpm: params.wpm,
            chunkSize: params.chunkSize,
            pageStartIndices: params.pageStartIndices.slice(0, 10) // Limitar número de índices
          };
          
          // Preparar objeto com apenas a sessão reduzida
          const emergencySession: ReadingProgressStorage = {};
          emergencySession[hash] = minimalSession;
          
          // Salvar diretamente sem usar a função auxiliar
          const serialized = JSON.stringify(emergencySession);
          localStorage.setItem(STORAGE_KEY, serialized);
          
          // Verificar se o salvamento funcionou
          const verification = localStorage.getItem(STORAGE_KEY);
          if (verification && verification.includes(hash)) {
            console.log(`Sessão [${hash}] salva com sucesso (Estratégia 4 - emergência)`);
            setSessions(emergencySession); // Atualiza estado interno
            return true;
          }
        } catch (error) {
          console.error('Falha na Estratégia 4 de salvamento:', error);
        }

        // Se chegou aqui, todas as estratégias falharam
        console.error('Todas as estratégias de salvamento falharam para a sessão:', hash);
        return false;
      };

      // Executar a função de salvamento
      saveWithRetries().then(success => {
        if (success) {
          console.log(`Salvamento da sessão [${hash}] REALMENTE concluído.`);
        } else {
          console.error(`Falha no salvamento da sessão [${hash}] REAL após múltiplas tentativas.`);
        }
      });
      
    } catch (error) {
      console.error('Erro GERAL ao iniciar salvamento REAL:', error);
    }
  }, [getTextHash, limit, isLocalStorageWorking, setSessions]); // Adicionar setSessions às dependências

  // Inicializa a função debounced uma vez
  useEffect(() => {
    // Define a função debounced para salvar periodicamente
    const debouncedSave = debounce(performSave, 1000); // 1000ms = 1 segundo de debounce
    debouncedSaveRef.current = debouncedSave;

    // Função para salvar imediatamente (usada no unload/hide)
    const saveImmediately = () => {
      // Cancela qualquer salvamento debounced pendente
      debouncedSave.cancel();
      // Obtém o estado mais recente das sessões da ref
      const latestSessions = sessionsRef.current;
      if (Object.keys(latestSessions).length > 0) {
        console.log('Tentando salvamento imediato devido a visibilitychange/pagehide...');
        // Chama saveStoredSessions diretamente para garantir sincronia
        const success = saveStoredSessions(latestSessions);
        if (success) {
          console.log('Salvamento imediato bem-sucedido.');
        } else {
          console.error('Falha no salvamento imediato.');
          // Considerar tentar uma estratégia de fallback aqui, se necessário
          // Exemplo: tentar salvar apenas a última sessão modificada
          const entries = Object.entries(latestSessions).sort((a, b) => b[1].timestamp - a[1].timestamp);
          if (entries.length > 0) {
             const emergencySaveData : ReadingProgressStorage = {};
             emergencySaveData[entries[0][0]] = entries[0][1];
             console.log("Tentando salvar apenas a última sessão...");
             saveStoredSessions(emergencySaveData);
          }
        }
      }
    };

    // Listener para visibilitychange - mais confiável que beforeunload
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveImmediately();
      }
    };

    // Adiciona o listener
    document.addEventListener('visibilitychange', handleVisibilityChange);
    // pagehide é um fallback para alguns navegadores/cenários
    window.addEventListener('pagehide', saveImmediately);

    // Limpar ao desmontar
    return () => {
      // Garante um último salvamento ao desmontar o hook (útil em SPAs)
      saveImmediately();
      // Remove os listeners
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', saveImmediately);
    };
  // A dependência performSave garante que a função debounced correta seja usada
  // sessionsRef não precisa ser dependência pois useRef não causa re-renderização
  }, [performSave]); // Adicionado performSave às dependências

  // Salva o progresso (agora apenas atualiza o estado e agenda o debounce)
  const saveProgress = useCallback((params: SaveProgressParams): void => {
    // Não salvar se não houver texto
    if (!params.text || !params.text.trim()) {
      console.warn('Tentativa de salvar sessão sem texto');
      return;
    }
    // Verifica se o localStorage está funcionando
    if (!isLocalStorageWorking) {
      console.warn('Ignorando salvamento - localStorage não está disponível');
      return;
    }

    try {
      const hash = getTextHash(params.text);
      console.log(`Agendando salvamento para sessão: ${hash}, índice: ${params.currentWordIndex}`);

      // Atualiza o estado INTERNO imediatamente
      setSessions(prevSessions => {
        const newSessions: ReadingProgressStorage = { ...prevSessions };
        newSessions[hash] = {
          id: hash,
          timestamp: Date.now(),
          ...params
        };

        // Aplica o limite aqui também para o estado interno
        const entries = Object.entries(newSessions);
        const sortedEntries = entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
        const limitedEntries = sortedEntries.slice(0, limit);
        return Object.fromEntries(limitedEntries);
      });

      // Agenda o salvamento REAL no localStorage usando a função debounced da ref
      // Passa os parâmetros para a função que será executada após o debounce
      debouncedSaveRef.current?.(params);

    } catch (error) {
      console.error('Erro ao agendar salvamento de progresso:', error);
    }
  }, [getTextHash, limit, isLocalStorageWorking, setSessions]); // Removido performSave daqui, pois é usado via ref

  return {
    saveProgress,
    loadProgress,
    getRecentSessions,
    clearProgress,
    hasStoredProgress,
    getTextHash
  };
} 