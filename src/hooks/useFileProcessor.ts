import { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/build/pdf';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import mammoth from 'mammoth';

// Configura o worker do pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export type SourceType = 'unknown' | 'paste' | 'txt' | 'pdf' | 'docx';

interface FileProcessorResult {
  text: string;
  sourceType: SourceType;
  pageStartIndices: number[];
}

interface UseFileProcessorReturn {
  isLoadingFile: boolean;
  processFile: (file: File) => Promise<FileProcessorResult>;
  processPdf: (file: File) => Promise<FileProcessorResult>;
  processDocx: (file: File) => Promise<FileProcessorResult>;
  processTxt: (file: File) => Promise<FileProcessorResult>;
  processTextInput: (text: string) => FileProcessorResult;
  fixMergedWords: (text: string) => string;
}

export function useFileProcessor(): UseFileProcessorReturn {
  const [isLoadingFile, setIsLoadingFile] = useState(false);

  // Função para corrigir palavras coladas provenientes de PDFs
  const fixMergedWords = (text: string): string => {
    // Expressão regular para detectar padrões comuns de palavras coladas:
    // 1. Minúscula seguida de maiúscula (serálembrado -> será lembrado)
    // 2. Minúscula seguida de número (por2 -> por 2)
    // 3. Número seguido de letra (2vezes -> 2 vezes)
    return text
      .replace(/([a-záàâãéèêíïóôõöúüç])([A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÜÇ])/g, '$1 $2')
      .replace(/([a-záàâãéèêíïóôõöúüç])([0-9])/g, '$1 $2')
      .replace(/([0-9])([a-záàâãéèêíïóôõöúüçA-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÜÇ])/g, '$1 $2');
  };

  // Função para processar texto colado
  const processTextInput = (inputText: string): FileProcessorResult => {
    const processedText = fixMergedWords(inputText);
    return {
      text: processedText,
      sourceType: 'paste',
      pageStartIndices: [0]
    };
  };

  // Função para processar arquivo TXT
  const processTxt = async (file: File): Promise<FileProcessorResult> => {
    setIsLoadingFile(true);
    
    try {
      const fileContent = await readFileAsText(file);
      const processedContent = fixMergedWords(fileContent);
      
      return {
        text: processedContent,
        sourceType: 'txt',
        pageStartIndices: [0]
      };
    } catch (error) {
      console.error('Erro ao processar TXT:', error);
      throw new Error(`Falha ao processar o arquivo TXT. Detalhes: ${error}`);
    } finally {
      setIsLoadingFile(false);
    }
  };

  // Função para processar arquivo PDF
  const processPdf = async (file: File): Promise<FileProcessorResult> => {
    setIsLoadingFile(true);
    let calculatedIndices = [0]; // Página 1 começa no índice 0
    let wordCountTotal = 0;
    
    try {
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const typedArray = new Uint8Array(arrayBuffer);
      const loadingTask = pdfjsLib.getDocument({ data: typedArray });
      const pdf = await loadingTask.promise;
      
      let fullText = '';
      console.log(`Processando PDF com ${pdf.numPages} páginas`);

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Melhoria no processamento do texto extraído
        let pageText = '';
        let lastY = null;
        let lastLineText = '';
        
        // Processa os itens de texto, considerando quebras de linha
        for (const item of textContent.items) {
          if ('str' in item && typeof item.str === 'string') {
            const text = item.str.trim();
            if (!text) continue;
            
            // Verifica se é uma nova linha baseado na posição Y
            const currentY = 'transform' in item && Array.isArray(item.transform) ? item.transform[5] : null;
            
            if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 5) {
              // Nova linha detectada
              pageText += lastLineText + "\n";
              lastLineText = text;
            } else {
              // Mesma linha, adiciona espaço se necessário
              if (lastLineText && text) {
                lastLineText += " " + text;
              } else {
                lastLineText = text;
              }
            }
            
            lastY = currentY;
          }
        }
        
        // Adiciona a última linha processada
        if (lastLineText) {
          pageText += lastLineText;
        }
        
        // Aplica a correção de palavras coladas
        pageText = fixMergedWords(pageText);
        
        // Conta palavras e atualiza índices
        const pageWords = pageText.trim().split(/\s+/).filter(w => w.length > 0);
        const pageWordCount = pageWords.length;
        wordCountTotal += pageWordCount;
        
        if (i < pdf.numPages) { // Adiciona índice inicial da *próxima* página
          calculatedIndices.push(wordCountTotal);
        }
        
        fullText += pageText + '\n'; // Concatena texto
      }

      console.log(`PDF processado, total de ${calculatedIndices.length} páginas identificadas`);
      return {
        text: fullText.trim(),
        sourceType: 'pdf',
        pageStartIndices: calculatedIndices
      };
    } catch (error) {
      console.error('Erro ao processar PDF:', error);
      throw new Error(`Falha ao processar o arquivo PDF. Detalhes: ${error}`);
    } finally {
      setIsLoadingFile(false);
    }
  };

  // Função para processar arquivo DOCX
  const processDocx = async (file: File): Promise<FileProcessorResult> => {
    setIsLoadingFile(true);
    
    try {
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
      const rawText = result.value; // O texto extraído
      
      // Aplica a correção de palavras coladas ao texto extraído
      const processedText = fixMergedWords(rawText);
      
      // Estimar páginas baseado no número de caracteres (uma aproximação)
      // Assumindo ~1800 caracteres por página (típico em documentos)
      const CHARS_PER_PAGE = 1800;
      const words = processedText.split(/\s+/);
      const pageIndices = [0]; // Primeira página começa no índice 0
      
      let charCount = 0;
      let wordIndex = 0;
      
      for (const word of words) {
        charCount += word.length + 1; // +1 pelo espaço
        wordIndex++;
        
        if (charCount >= CHARS_PER_PAGE) {
          pageIndices.push(wordIndex);
          charCount = 0;
        }
      }
      
      return {
        text: processedText,
        sourceType: 'docx',
        pageStartIndices: pageIndices
      };
    } catch (error) {
      console.error('Erro ao processar DOCX:', error);
      throw new Error(`Falha ao processar o arquivo DOCX. Detalhes: ${error}`);
    } finally {
      setIsLoadingFile(false);
    }
  };

  // Função unificada para processar arquivos
  const processFile = async (file: File): Promise<FileProcessorResult> => {
    setIsLoadingFile(true);
    
    try {
      const fileType = file.type;
      const fileName = file.name.toLowerCase();
      
      if (fileType === 'text/plain') {
        return await processTxt(file);
      } else if (fileType === 'application/pdf') {
        return await processPdf(file);
      } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || fileName.endsWith('.docx')) {
        return await processDocx(file);
      } else {
        throw new Error('Tipo de arquivo não suportado. Por favor, selecione .txt, .pdf ou .docx.');
      }
    } finally {
      setIsLoadingFile(false);
    }
  };

  // Funções auxiliares
  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        if (typeof content === 'string') {
          resolve(content);
        } else {
          reject(new Error('Falha ao ler o arquivo como texto.'));
        }
      };
      reader.onerror = (e) => reject(new Error(`Erro ao ler o arquivo: ${e}`));
      reader.readAsText(file);
    });
  };

  const readFileAsArrayBuffer = (file: File): Promise<ArrayBuffer> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        if (content instanceof ArrayBuffer) {
          resolve(content);
        } else {
          reject(new Error('Falha ao ler o arquivo como ArrayBuffer.'));
        }
      };
      reader.onerror = (e) => reject(new Error(`Erro ao ler o arquivo: ${e}`));
      reader.readAsArrayBuffer(file);
    });
  };

  return {
    isLoadingFile,
    processFile,
    processPdf,
    processDocx,
    processTxt,
    processTextInput,
    fixMergedWords
  };
} 