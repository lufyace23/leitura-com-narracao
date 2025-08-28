import { useState, useCallback, useEffect, useRef } from 'react';
import { SourceType } from './useFileProcessor';
import { SoundSourceType } from './useMetronomeSound';

// Chave para armazenamento no localStorage
const STORAGE_KEY = 'md-reader-progress';

// Interface básica para configurações de leitura
export interface ReadingSettings {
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

// Interface para sessão de leitura salva
export interface ReadingSession extends ReadingSettings {
  id: string;
  timestamp: number;
  fileName?: string;
}

// Armazenamento das sessões
interface ReadingProgressStorage {
  [key: string]: ReadingSession; // Cada chave é um hash do texto
}

// Tipo de parâmetros para salvar configurações
export type SaveProgressParams = ReadingSettings & {
  fileName?: string;
};

interface UseReadingProgressReturn {
  saveProgress: (params: SaveProgressParams) => void;
  loadProgress: (textHash: string) => ReadingSession | null;
  hasStoredProgress: (text: string) => boolean;
  getAllSessions: () => ReadingSession[];
  getTextHash: (text: string) => string;
  clearSession: (textHash: string) => void;
  clearAllSessions: () => void;
  loadMarkdownFiles: () => Promise<void>;
}

// Funções auxiliares para trabalhar com localStorage
const getStoredSessions = (): ReadingProgressStorage => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Erro ao ler localStorage:', error);
    // Tentar limpar o armazenamento corrompido
    try {
      localStorage.removeItem(STORAGE_KEY);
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

    // Serializar os dados
    const serialized = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, serialized);
    
    return true;
  } catch (error) {
    console.error('Erro ao salvar no localStorage:', error);
    return false;
  }
};

export function useReadingProgress(): UseReadingProgressReturn {
  // Estado local para armazenar as sessões em memória
  const [sessions, setSessions] = useState<ReadingProgressStorage>({});
  // Referência para o estado mais recente das sessões
  const sessionsRef = useRef<ReadingProgressStorage>({});

  // Carrega as sessões do localStorage na inicialização
  useEffect(() => {
    try {
      const storedSessions = getStoredSessions();
      setSessions(storedSessions);
      sessionsRef.current = storedSessions;
    } catch (error) {
      console.error('Erro ao inicializar hook de progresso:', error);
    }
  }, []);

  // Atualiza a referência das sessões sempre que o estado mudar
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  // Função para gerar um identificador para o texto
  const getTextHash = useCallback((text: string): string => {
    // Uma função de hash simples para textos
    let hash = 0;
    if (!text || text.length === 0) return hash.toString();
    
    const sample = text.slice(0, 1000); // Usar apenas os primeiros 1000 caracteres para criar o hash
    for (let i = 0; i < sample.length; i++) {
      const char = sample.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Converte para inteiro de 32 bits
    }
    
    return `${Math.abs(hash)}`;
  }, []);

  // Função para salvar o progresso de leitura
  const saveProgress = useCallback((params: SaveProgressParams): void => {
    // Não salvar se não houver texto
    if (!params.text || !params.text.trim()) {
      console.warn('Tentativa de salvar sessão sem texto');
      return;
    }

    try {
      const textHash = getTextHash(params.text);
      const timestamp = Date.now();
      
      // Criar ou atualizar a sessão
      const session: ReadingSession = {
        ...params,
        id: textHash,
        timestamp
      };

      // Atualizar o estado e a referência
      setSessions(prevSessions => {
        const newSessions = { 
          ...prevSessions,
          [textHash]: session 
        };
        
        // Salvar no localStorage
        saveStoredSessions(newSessions);
        
        return newSessions;
      });
    } catch (error) {
      console.error('Erro ao salvar progresso:', error);
    }
  }, [getTextHash]);

  // Função para carregar o progresso de uma sessão pelo hash do texto
  const loadProgress = useCallback((textHash: string): ReadingSession | null => {
    try {
      const stored = getStoredSessions();
      return stored[textHash] || null;
    } catch (error) {
      console.error('Erro ao carregar progresso:', error);
      return null;
    }
  }, []);

  // Função para verificar se existe progresso salvo para o texto
  const hasStoredProgress = useCallback((text: string): boolean => {
    if (!text) return false;
    
    try {
      const textHash = getTextHash(text);
      const stored = getStoredSessions();
      return !!stored[textHash];
    } catch (error) {
      console.error('Erro ao verificar progresso armazenado:', error);
      return false;
    }
  }, [getTextHash]);

  // Função para obter todas as sessões salvas
  const getAllSessions = useCallback((): ReadingSession[] => {
    try {
      const stored = getStoredSessions();
      return Object.values(stored).sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      console.error('Erro ao obter todas as sessões:', error);
      return [];
    }
  }, []);

  // Função para limpar uma sessão específica
  const clearSession = useCallback((textHash: string): void => {
    try {
      setSessions(prevSessions => {
        const newSessions = {...prevSessions};
        delete newSessions[textHash];
        
        // Atualizar localStorage
        saveStoredSessions(newSessions);
        
        return newSessions;
      });
    } catch (error) {
      console.error('Erro ao limpar sessão:', error);
    }
  }, []);

  // Função para limpar todas as sessões
  const clearAllSessions = useCallback((): void => {
    try {
      setSessions({});
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Erro ao limpar todas as sessões:', error);
    }
  }, []);

  // Exemplo de como carregar os arquivos Markdown existentes no projeto
  const loadMarkdownFiles = useCallback(async (): Promise<void> => {
    // Lista de arquivos markdown do projeto (neste caso, os arquivos foram pré-determinados)
    const markdownFiles = [
      { 
        name: 'Dicas para Desenvolvedores Seniores', 
        path: 'dicas_dev_senior.md',
        description: '200 dicas e boas práticas para desenvolvedores seniores'
      },
      { 
        name: 'Cadeia de Pensamentos', 
        path: 'cadeia_de_pensamentos.md',
        description: 'Metodologia para estruturar o raciocínio (Chain of Thought)'
      },
      { 
        name: 'Reflexão Avançada para IAs', 
        path: 'reflexao_avancada_para_ias.md',
        description: 'Técnicas e métodos de reflexão para sistemas de IA'
      }
    ];

    // Exemplo de como carregar um arquivo específico (apenas simulação)
    const fetchMarkdownContent = async (path: string): Promise<string> => {
      try {
        // Em uma implementação real, isso buscaria o conteúdo do arquivo
        // Aqui estamos apenas simulando para mostrar o conceito
        console.log(`Carregando arquivo: ${path}`);
        
        // Na implementação real, isso seria uma chamada fetch ou API
        // const response = await fetch(path);
        // return await response.text();
        
        return `Conteúdo simulado do arquivo ${path}`;
      } catch (error) {
        console.error(`Erro ao carregar arquivo ${path}:`, error);
        return '';
      }
    };

    // Exemplo de carregamento do primeiro arquivo
    if (markdownFiles.length > 0) {
      const content = await fetchMarkdownContent(markdownFiles[0].path);
      
      // Verifica se há progresso salvo para este conteúdo
      const hash = getTextHash(content);
      const session = loadProgress(hash);
      
      if (session) {
        console.log(`Progresso encontrado para ${markdownFiles[0].name}:`, {
          palavraAtual: session.currentWordIndex,
          totalPalavras: content.split(/\s+/).length
        });
      } else {
        console.log(`Nenhum progresso salvo para ${markdownFiles[0].name}`);
      }
    }
  }, [getTextHash, loadProgress]);

  return {
    saveProgress,
    loadProgress,
    hasStoredProgress,
    getAllSessions,
    getTextHash,
    clearSession,
    clearAllSessions,
    loadMarkdownFiles
  };
} 