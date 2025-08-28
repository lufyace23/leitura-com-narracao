// src/types/pdfjs.d.ts

// Informa ao TypeScript que este módulo existe e exporta 'algo' (tipo 'any').
// Isso satisfaz o verificador de tipos sem precisar definir toda a API complexa.
// Idealmente, os tipos oficiais (@types/pdfjs-dist) deveriam cobrir isso,
// mas esta é uma solução alternativa comum para problemas de mapeamento de tipos.
declare module 'pdfjs-dist/build/pdf' {
    const pdfjsLib: any;
    export = pdfjsLib;
}

// Adicionalmente, informa sobre o worker importado como URL pelo Vite
// para evitar possíveis erros futuros relacionados a isso.
declare module 'pdfjs-dist/build/pdf.worker.mjs?url' {
    const workerSrc: string;
    export default workerSrc;
}

// Declaração para mammoth.js (já que @types/mammoth não existe)
declare module 'mammoth' {
    const mammoth: any; // Simplifica para 'any' por enquanto
    export = mammoth;
} 