import React, { useState, useMemo } from 'react';
import { Book } from '../../types/BookTypes';
import { formatDistanceToNow } from 'date-fns';

interface BookLibraryProps {
  books: Book[];
  currentBookId?: string;
  onSelectBook: (bookId: string) => void;
  onRemoveBook: (bookId: string) => void;
  getBookProgress: (bookId: string) => number;
  onClose: () => void;
}

const BookLibrary: React.FC<BookLibraryProps> = ({
  books,
  currentBookId,
  onSelectBook,
  onRemoveBook,
  getBookProgress,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'progress'>('recent');

  // Filtrar e ordenar livros
  const filteredAndSortedBooks = useMemo(() => {
    let filtered = books;
    
    // Filtrar por busca
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = books.filter(book => 
        book.metadata.title.toLowerCase().includes(query) ||
        book.metadata.fileName?.toLowerCase().includes(query)
      );
    }
    
    // Ordenar
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return a.metadata.title.localeCompare(b.metadata.title);
        case 'progress':
          return getBookProgress(b.metadata.id) - getBookProgress(a.metadata.id);
        case 'recent':
        default:
          return b.metadata.lastRead - a.metadata.lastRead;
      }
    });
  }, [books, searchQuery, sortBy, getBookProgress]);

  const formatReadingTime = (timeMs: number): string => {
    const minutes = Math.floor(timeMs / 60000);
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}min`;
  };

  const getSourceTypeIcon = (sourceType: string): string => {
    switch (sourceType) {
      case 'pdf': return '📄';
      case 'docx': return '📝';
      case 'txt': return '📋';
      default: return '📖';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold dark:text-white">Minha Biblioteca</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>
          
          {/* Controles */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Buscar livros..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'progress')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="recent">Mais Recentes</option>
              <option value="title">Por Título</option>
              <option value="progress">Por Progresso</option>
            </select>
          </div>
        </div>

        {/* Lista de Livros */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredAndSortedBooks.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📚</div>
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                {searchQuery ? 'Nenhum livro encontrado' : 'Sua biblioteca está vazia'}
              </p>
              <p className="text-gray-400 dark:text-gray-500 mt-2">
                {searchQuery ? 'Tente uma busca diferente' : 'Adicione alguns livros para começar'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredAndSortedBooks.map((book) => {
                const progress = getBookProgress(book.metadata.id);
                const isCurrentBook = book.metadata.id === currentBookId;
                
                return (
                  <div
                    key={book.metadata.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md
                              ${isCurrentBook 
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                              }`}
                    onClick={() => onSelectBook(book.metadata.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xl">{getSourceTypeIcon(book.metadata.sourceType)}</span>
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                            {book.metadata.title}
                          </h3>
                          {isCurrentBook && (
                            <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded-full">
                              Atual
                            </span>
                          )}
                        </div>
                        
                        <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                          <span>{book.metadata.wordCount.toLocaleString()} palavras</span>
                          {book.metadata.pageCount && (
                            <span>{book.metadata.pageCount} páginas</span>
                          )}
                          <span>
                            Última leitura: {formatDistanceToNow(book.metadata.lastRead, { 
                              addSuffix: true
                            })}
                          </span>
                          {book.metadata.totalReadingTime > 0 && (
                            <span>
                              Tempo lido: {formatReadingTime(book.metadata.totalReadingTime)}
                            </span>
                          )}
                        </div>
                        
                        {/* Barra de Progresso */}
                        <div className="mb-2">
                          <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                            <span>Progresso</span>
                            <span>{progress}%</span>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Tem certeza que deseja remover "${book.metadata.title}" da biblioteca?`)) {
                            onRemoveBook(book.metadata.id);
                          }
                        }}
                        className="ml-4 p-2 text-gray-400 hover:text-red-500 transition-colors"
                        title="Remover livro"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400">
            <span>{books.length} livro(s) na biblioteca</span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 
                       text-gray-800 dark:text-white rounded-md transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookLibrary;