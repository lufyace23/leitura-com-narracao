import { useState, useEffect, useCallback, useRef } from 'react';
import { BookLibrary, Book, BookMetadata, BookSession } from '../types/BookTypes';
import { SourceType } from './useFileProcessor';

// Chaves de armazenamento
const LIBRARY_STORAGE_KEY = 'rsvp-book-library';
const LIBRARY_BACKUP_KEY = 'rsvp-book-library-backup';

// Verificar disponibilidade de localStorage
function isStorageAvailable(): boolean {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// Gerar hash simples para texto
function generateTextHash(text: string): string {
  let hash = 0;
  const sample = text.slice(0, 2000); // Usar amostra maior para melhor identificação
  for (let i = 0; i < sample.length; i++) {
    const char = sample.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString();
}

// Gerar ID único para livro
function generateBookId(title: string, textHash: string): string {
  return `${title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}_${textHash}`;
}

export interface UseBookLibraryReturn {
  library: BookLibrary;
  currentBook: Book | null;
  addBook: (title: string, content: string, sourceType: SourceType, fileName?: string, pageCount?: number) => string;
  selectBook: (bookId: string) => Book | null;
  updateBookSession: (bookId: string, session: Partial<BookSession>) => void;
  removeBook: (bookId: string) => void;
  getBooksList: () => Book[];
  searchBooks: (query: string) => Book[];
  getBookProgress: (bookId: string) => number; // Retorna progresso em %
  updateReadingTime: (bookId: string, timeMs: number) => void;
  clearLibrary: () => void;
}

export function useBookLibrary(): UseBookLibraryReturn {
  const [library, setLibrary] = useState<BookLibrary>({
    books: {},
    lastUpdated: Date.now()
  });
  
  const libraryRef = useRef<BookLibrary>(library);
  
  // Manter referência atualizada
  useEffect(() => {
    libraryRef.current = library;
  }, [library]);

  // Carregar biblioteca do localStorage
  useEffect(() => {
    if (!isStorageAvailable()) {
      console.warn('localStorage não disponível - biblioteca não será persistida');
      return;
    }

    try {
      const stored = localStorage.getItem(LIBRARY_STORAGE_KEY);
      if (stored) {
        const parsedLibrary: BookLibrary = JSON.parse(stored);
        setLibrary(parsedLibrary);
        console.log(`Biblioteca carregada com ${Object.keys(parsedLibrary.books).length} livros`);
      }
    } catch (error) {
      console.error('Erro ao carregar biblioteca:', error);
      
      // Tentar backup
      try {
        const backup = localStorage.getItem(LIBRARY_BACKUP_KEY);
        if (backup) {
          const parsedBackup: BookLibrary = JSON.parse(backup);
          setLibrary(parsedBackup);
          console.log('Biblioteca restaurada do backup');
        }
      } catch (backupError) {
        console.error('Erro ao carregar backup:', backupError);
      }
    }
  }, []);

  // Salvar biblioteca no localStorage
  const saveLibrary = useCallback((newLibrary: BookLibrary) => {
    if (!isStorageAvailable()) return;

    try {
      // Backup da versão anterior
      const current = localStorage.getItem(LIBRARY_STORAGE_KEY);
      if (current) {
        localStorage.setItem(LIBRARY_BACKUP_KEY, current);
      }
      
      // Salvar nova versão
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(newLibrary));
    } catch (error) {
      console.error('Erro ao salvar biblioteca:', error);
    }
  }, []);

  // Auto-save quando a biblioteca muda
  useEffect(() => {
    if (Object.keys(library.books).length > 0) {
      saveLibrary(library);
    }
  }, [library, saveLibrary]);

  // Adicionar novo livro
  const addBook = useCallback((
    title: string, 
    content: string, 
    sourceType: SourceType, 
    fileName?: string,
    pageCount?: number
  ): string => {
    const textHash = generateTextHash(content);
    const bookId = generateBookId(title, textHash);
    
    // Verificar se já existe
    if (library.books[bookId]) {
      console.log('Livro já existe na biblioteca:', title);
      return bookId;
    }

    const now = Date.now();
    const wordCount = content.trim().split(/\s+/).length;

    const metadata: BookMetadata = {
      id: bookId,
      title,
      fileName,
      sourceType,
      textHash,
      wordCount,
      pageCount,
      dateAdded: now,
      lastRead: now,
      totalReadingTime: 0
    };

    const session: BookSession = {
      bookId,
      currentWordIndex: 0,
      wpm: 250, // Valor padrão
      chunkSize: 1,
      pageStartIndices: [],
      lastUpdated: now
    };

    const book: Book = {
      metadata,
      content,
      session
    };

    setLibrary(prev => ({
      ...prev,
      books: {
        ...prev.books,
        [bookId]: book
      },
      currentBookId: bookId,
      lastUpdated: now
    }));

    console.log('Livro adicionado à biblioteca:', title);
    return bookId;
  }, [library.books]);

  // Selecionar livro atual
  const selectBook = useCallback((bookId: string): Book | null => {
    const book = library.books[bookId];
    if (!book) {
      console.warn('Livro não encontrado:', bookId);
      return null;
    }

    // Atualizar último acesso
    const now = Date.now();
    setLibrary(prev => ({
      ...prev,
      currentBookId: bookId,
      books: {
        ...prev.books,
        [bookId]: {
          ...book,
          metadata: {
            ...book.metadata,
            lastRead: now
          }
        }
      },
      lastUpdated: now
    }));

    return book;
  }, [library.books]);

  // Atualizar sessão do livro
  const updateBookSession = useCallback((bookId: string, sessionUpdate: Partial<BookSession>) => {
    const book = library.books[bookId];
    if (!book) return;

    const now = Date.now();
    setLibrary(prev => ({
      ...prev,
      books: {
        ...prev.books,
        [bookId]: {
          ...book,
          session: {
            ...book.session,
            ...sessionUpdate,
            lastUpdated: now
          },
          metadata: {
            ...book.metadata,
            lastRead: now
          }
        }
      },
      lastUpdated: now
    }));
  }, [library.books]);

  // Remover livro
  const removeBook = useCallback((bookId: string) => {
    setLibrary(prev => {
      const newBooks = { ...prev.books };
      delete newBooks[bookId];
      
      return {
        ...prev,
        books: newBooks,
        currentBookId: prev.currentBookId === bookId ? undefined : prev.currentBookId,
        lastUpdated: Date.now()
      };
    });
  }, []);

  // Obter lista de livros ordenada por último acesso
  const getBooksList = useCallback((): Book[] => {
    return Object.values(library.books)
      .sort((a, b) => b.metadata.lastRead - a.metadata.lastRead);
  }, [library.books]);

  // Buscar livros
  const searchBooks = useCallback((query: string): Book[] => {
    if (!query.trim()) return getBooksList();
    
    const lowerQuery = query.toLowerCase();
    return Object.values(library.books)
      .filter(book => 
        book.metadata.title.toLowerCase().includes(lowerQuery) ||
        book.metadata.fileName?.toLowerCase().includes(lowerQuery)
      )
      .sort((a, b) => b.metadata.lastRead - a.metadata.lastRead);
  }, [library.books, getBooksList]);

  // Calcular progresso do livro
  const getBookProgress = useCallback((bookId: string): number => {
    const book = library.books[bookId];
    if (!book || book.metadata.wordCount === 0) return 0;
    
    return Math.round((book.session.currentWordIndex / book.metadata.wordCount) * 100);
  }, [library.books]);

  // Atualizar tempo de leitura
  const updateReadingTime = useCallback((bookId: string, timeMs: number) => {
    const book = library.books[bookId];
    if (!book) return;

    setLibrary(prev => ({
      ...prev,
      books: {
        ...prev.books,
        [bookId]: {
          ...book,
          metadata: {
            ...book.metadata,
            totalReadingTime: book.metadata.totalReadingTime + timeMs,
            lastRead: Date.now()
          }
        }
      },
      lastUpdated: Date.now()
    }));
  }, [library.books]);

  // Limpar biblioteca
  const clearLibrary = useCallback(() => {
    setLibrary({
      books: {},
      lastUpdated: Date.now()
    });
    
    if (isStorageAvailable()) {
      localStorage.removeItem(LIBRARY_STORAGE_KEY);
      localStorage.removeItem(LIBRARY_BACKUP_KEY);
    }
  }, []);

  // Livro atual
  const currentBook = library.currentBookId ? library.books[library.currentBookId] || null : null;

  return {
    library,
    currentBook,
    addBook,
    selectBook,
    updateBookSession,
    removeBook,
    getBooksList,
    searchBooks,
    getBookProgress,
    updateReadingTime,
    clearLibrary
  };
}