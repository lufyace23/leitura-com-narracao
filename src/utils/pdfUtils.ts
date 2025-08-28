import { GlobalWorkerOptions, getDocument, PDFDocumentProxy } from 'pdfjs-dist';
// Importação direta da URL do worker via Vite
import pdfjsWorkerSrc from 'pdfjs-dist/build/pdf.worker.mjs?url';

// Configure o worker do pdfjs-dist uma vez globalmente
GlobalWorkerOptions.workerSrc = pdfjsWorkerSrc;

// --- Interfaces Locais --- 
interface PdfTextItem {
    str: string;
    transform: number[]; 
    width?: number; 
}

interface PdfContentItem {
    transform?: number[];
    str?: string;
    width?: number;
}
// --- Fim das Interfaces Locais ---

interface ExtractedPdfData {
    fullText: string;
    pageStartIndices: number[]; // Índices baseados em *palavras*
}

// Heurística: Quão perto dois blocos de texto na mesma linha precisam estar
// para serem considerados parte da mesma palavra ou frase sem um espaço?
const HORIZONTAL_THRESHOLD_FACTOR = 0.01; // Fator da largura do espaço

// Função para calcular uma estimativa da largura de um espaço para uma dada fonte/tamanho
const estimateSpaceWidth = (textItem: PdfTextItem): number => {
    // Heurística: Usar a largura média do caractere como uma aproximação
    // A transformação pode não estar sempre presente ou ser fácil de interpretar
    const avgCharWidth = (textItem.width && textItem.str.length > 0) ? textItem.width / textItem.str.length : 5; // Valor fallback razoável
    return avgCharWidth; // Um espaço geralmente tem largura similar a um caractere médio
};

/**
 * Extrai texto de um arquivo PDF, tentando adicionar espaços entre
 * blocos de texto adjacentes na mesma linha que provavelmente deveriam ser separados.
 * Calcula também os índices de início de cada página no texto extraído (baseado em palavras).
 *
 * @param file O arquivo PDF a ser processado.
 * @returns Uma Promise que resolve com um objeto contendo o texto completo e os índices de início de página.
 * @throws Lança um erro se o processamento do PDF falhar.
 */
export const extractTextWithImprovedSpacing = async (file: File): Promise<ExtractedPdfData> => {
    let pdf: PDFDocumentProxy | null = null;
    try {
        const arrayBuffer = await file.arrayBuffer();
        // Tenta carregar o documento PDF
        pdf = await getDocument({ data: arrayBuffer }).promise;
        const numPages = pdf.numPages;

        if (numPages === 0) {
            return { fullText: '', pageStartIndices: [] }; // PDF vazio
        }

        let fullText = '';
        const pageStartIndices: number[] = [0]; // A página 1 sempre começa no índice 0 de palavras
        let totalWordCount = 0;

        for (let i = 1; i <= numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
             // Usa nossa interface local PdfContentItem no type assertion
            const items = (textContent.items as PdfContentItem[]) || [];
            let lineText = '';
            let lastItem: PdfTextItem | null = null; // lastItem ainda deve ser um item de texto
            let currentPageWordCount = 0; // Contador de palavras para a página atual

            // Ordena os itens por posição vertical (y) e depois horizontal (x) para processar linha por linha
            const sortedItems = [...items].sort((a, b) => {
                // Usa verificações de existência mais seguras
                const yA = a.transform ? a.transform[5] : -Infinity;
                const yB = b.transform ? b.transform[5] : -Infinity;
                const xA = a.transform ? a.transform[4] : -Infinity;
                const xB = b.transform ? b.transform[4] : -Infinity;

                const yDiff = yB - yA; // Posição Y (maior Y primeiro -> mais abaixo na página)
                const lineTolerance = 5; // Tolerância para agrupar itens na mesma linha visual
                if (Math.abs(yDiff) > lineTolerance) {
                    return yDiff; // Diferença significativa em Y, ordena por Y
                }
                return xA - xB; // Mesma linha, ordena por X (menor X primeiro -> esquerda para direita)
            });

            for (const item of sortedItems) {
                // Verifica se tem 'str' para ser considerado item de texto
                if (typeof item.str !== 'string' || !item.str.trim()) {
                     if (lastItem && lineText.trim() && !/\s$/.test(lineText)) {
                        lineText += '\n'; // Adiciona nova linha se necessário após conteúdo não-texto
                     }
                     lastItem = null;
                    continue;
                }

                 // Agora podemos seguramente tratar como PdfTextItem (ou similar)
                 const currentItem = item as PdfTextItem; // Usa nossa interface

                 // Verifica se 'transform' existe e tem os índices esperados
                 if (!currentItem.transform || currentItem.transform.length < 6) {
                     console.warn("Item de texto PDF sem transformação válida:", currentItem);
                     lineText += currentItem.str; // Adiciona string sem lógica de espaçamento
                     lastItem = null; // Reseta lastItem
                     continue;
                 }

                // Detecta mudança de linha (baseado na posição Y)
                const yTolerance = 5;
                 // Garante que lastItem e transformações existam antes de acessar
                if (lastItem?.transform && Math.abs(currentItem.transform[5] - lastItem.transform[5]) > yTolerance) {
                    const processedLine = lineText.trim();
                    if (processedLine) {
                        fullText += processedLine + '\n';
                        const wordsInLine = processedLine.split(/\s+/).filter(Boolean).length;
                        currentPageWordCount += wordsInLine;
                    }
                    lineText = '';
                    lastItem = null;
                }

                // Lógica para adicionar espaço horizontal
                 // Garante que lastItem e propriedades existam
                if (lastItem?.transform && typeof lastItem.width === 'number') {
                    const endOfLastItemX = lastItem.transform[4] + lastItem.width;
                    const startOfCurrentItemX = currentItem.transform[4];
                    const gap = startOfCurrentItemX - endOfLastItemX;
                    const estimatedSpaceWidth = estimateSpaceWidth(lastItem); // Passa o PdfTextItem
                    const threshold = estimatedSpaceWidth * HORIZONTAL_THRESHOLD_FACTOR;

                    if (gap > threshold) {
                        lineText += ' '; // Adiciona espaço
                    }
                }

                lineText += currentItem.str;
                lastItem = currentItem; // Atualiza o último item processado
            }

             // Adiciona a última linha processada da página
            const finalLine = lineText.trim();
            if (finalLine) {
                fullText += finalLine + '\n';
                const wordsInFinalLine = finalLine.split(/\s+/).filter(Boolean).length;
                currentPageWordCount += wordsInFinalLine;
            }

            // Atualiza a contagem total de palavras
            totalWordCount += currentPageWordCount;

            // Calcula o índice de início da *próxima* página (se houver)
            if (i < numPages) {
                pageStartIndices.push(totalWordCount);
            }

             // Garante uma nova linha entre páginas no texto final
             if (!fullText.endsWith('\n\n') && i < numPages && fullText.length > 0 && !fullText.endsWith('\n')) {
                 fullText += '\n';
             }
        }

         // Limpeza final do texto
        fullText = fullText.replace(/\n{3,}/g, '\n\n').trim();

        // Calcula o total real de palavras após limpeza final
        const finalTotalWords = fullText.split(/\s+/).filter(Boolean).length;

        // Corrige os índices para não excederem o total de palavras
        // Garante que pageStartIndices seja um array e tenha pelo menos [0] se houver palavras
        let correctedIndices = pageStartIndices.map(index => Math.min(index, Math.max(0, finalTotalWords - 1)));
         if (finalTotalWords === 0) {
            correctedIndices = []; // Nenhum índice se não houver palavras
         } else if (correctedIndices.length === 0 || correctedIndices[0] !== 0) {
             // Garante que sempre comece com 0 se houver palavras
             correctedIndices = [0, ...correctedIndices.filter(idx => idx > 0)];
         }


        return { fullText, pageStartIndices: correctedIndices };

    } catch (error) {
        console.error("Erro detalhado ao processar PDF:", error);
        // Lança um erro mais específico para ser tratado pelo chamador
        if (error instanceof Error) {
            throw new Error(`Falha ao processar PDF (${file.name}): ${error.message}`);
        } else {
            throw new Error(`Erro desconhecido ao processar PDF (${file.name})`);
        }
    } finally {
        // Garante que o objeto PDF seja destruído para liberar memória
        if (pdf) {
            await pdf.destroy();
        }
    }
}; 