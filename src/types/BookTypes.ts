/**
 * Tipos relacionados ao sistema de livros e sessões
 */

import { SourceType } from '../hooks/useFileProcessor';
import { SoundSourceType } from '../hooks/useMetronomeSound';

export interface BookMetadata {
  id: string; // ID único do livro
  title: string; // Nome do arquivo ou título definido pelo usuário
  fileName?: string; // Nome original do arquivo
  sourceType: SourceType;
  textHash: string; // Hash do conteúdo para verificação
  wordCount: number;
  pageCount?: number; // Para PDFs/DOCX
  dateAdded: number; // Timestamp de quando foi adicionado
  lastRead: number; // Timestamp da última leitura
  totalReadingTime: number; // Tempo total de leitura em ms
}

export interface BookSession {
  bookId: string;
  currentWordIndex: number;
  wpm: number;
  chunkSize: number;
  pageStartIndices: number[];
  lastPageSelected?: number;
  metronomeEnabled?: boolean;
  metronomeVolume?: number;
  metronomeSoundType?: 'click' | 'beep' | 'ping';
  metronomeSoundSource?: SoundSourceType;
  lastUpdated: number;
}

export interface Book {
  metadata: BookMetadata;
  content: string;
  session: BookSession;
}

export interface BookLibrary {
  books: { [bookId: string]: Book };
  currentBookId?: string;
  lastUpdated: number;
}