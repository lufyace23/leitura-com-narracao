import React from 'react';
import { FontFamily } from '../../../hooks/useDisplaySettings';

interface RSVPDisplayProps {
  words: string[];
  currentWordIndex: number;
  isPlaying: boolean;
  fontSize: number;
  fontFamily: FontFamily;
  chunkSize: number;
}

const RSVPDisplay: React.FC<RSVPDisplayProps> = ({
  words,
  currentWordIndex,
  isPlaying,
  fontSize,
  fontFamily,
  chunkSize
}) => {
  // Mapeia família de fonte para classe Tailwind
  const fontFamilyClasses: Record<FontFamily, string> = {
    sans: 'font-sans',
    serif: 'font-serif',
    mono: 'font-mono',
  };

  // Obtém as palavras atuais com base no chunkSize
  const currentWords = (() => {
    if (words.length === 0) return '...aguardando...';
    if (currentWordIndex >= words.length) return ''; // Evita acesso a índice inválido
    
    // Pega o chunk atual de palavras
    const chunk = words.slice(currentWordIndex, currentWordIndex + chunkSize);
    return chunk.join(' ');
  })();

  return (
    <>
      {/* Área de exibição - muda classe com base no modo */}
      <div 
        className={`display-area flex flex-col items-center justify-center 
          rounded-lg border border-primary bg-primary ${
            isPlaying 
              ? 'flex-grow min-h-[50vh] mb-0 border-none shadow-none bg-transparent' // Modo Foco
              : 'min-h-[10em] mb-4' // Modo Normal
          }`}
      >
        {/* Texto atual */}
        <div 
          className={`${fontFamilyClasses[fontFamily]} text-center px-4 py-8`} 
          style={{ fontSize: `${fontSize}px` }}
        >
          {currentWords}
        </div>
      </div>
    </>
  );
};

export default RSVPDisplay; 