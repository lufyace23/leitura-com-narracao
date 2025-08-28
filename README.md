# Leitor Rápido RSVP

Esta é uma aplicação web desenvolvida para ajudar usuários a melhorar a velocidade de leitura usando a técnica RSVP (Rapid Serial Visual Presentation).

## Funcionalidades Principais

*   **Leitor RSVP:**
    *   Cole texto diretamente ou carregue arquivos (.txt, .pdf, .docx).
    *   Controle de velocidade (Palavras Por Minuto - WPM).
    *   Exibição da palavra/bloco atual em destaque.
    *   Opção para configurar o número de palavras por bloco (chunk size).
    *   Seleção de ponto de início (página para PDF/DOCX).
    *   Personalização de tema (Claro, Escuro, Sépia), tamanho e família de fonte.
    *   Modo Foco para minimizar distrações durante a leitura.

## Tecnologias Utilizadas

*   [React](https://reactjs.org/) (com [TypeScript](https://www.typescriptlang.org/))
*   [Vite](https://vitejs.dev/) como ferramenta de build e servidor de desenvolvimento
*   [Tailwind CSS](https://tailwindcss.com/) para estilização
*   [pdfjs-dist](https://mozilla.github.io/pdf.js/) para leitura de arquivos PDF
*   [Mammoth](https://github.com/mwilliamson/mammoth.js) para leitura de arquivos DOCX

## Pré-requisitos

Para executar este projeto localmente, você precisará ter instalado:

*   [Node.js](https://nodejs.org/) (que inclui npm)
    *   Recomenda-se a versão LTS.
*   Opcional: [Yarn](https://yarnpkg.com/) ou [pnpm](https://pnpm.io/) como gerenciadores de pacotes alternativos.

## Instalação

1.  Clone este repositório (ou baixe o código-fonte).
2.  Navegue até o diretório raiz do projeto no seu terminal.
3.  Instale as dependências do projeto usando npm (ou seu gerenciador de pacotes preferido):

    ```bash
    npm install
    ```
    *ou*
    ```bash
    yarn install
    ```
    *ou*
    ```bash
    pnpm install
    ```

## Executando o Projeto

Após a instalação das dependências, siga estes passos para iniciar a aplicação:

1.  **Abra seu terminal ou prompt de comando.**

2.  **Navegue até o diretório onde você clonou ou descompactou este projeto.** Use o comando `cd` (change directory). 
    *   **Exemplo:** Se o projeto está em `C:\Users\SeuUsuario\Projetos\exercicios-oculares-olhos`, você digitaria:
        ```bash
        cd C:\Users\SeuUsuario\Projetos\exercicios-oculares-olhos 
        ```
        *(Lembre-se de substituir o caminho acima pelo caminho real no seu computador!)*

3.  **Execute o comando para iniciar o servidor de desenvolvimento:**

    ```bash
    npm run dev
    ```
    *ou se estiver usando Yarn:*
    ```bash
    yarn dev
    ```
    *ou se estiver usando pnpm:*
    ```bash
    pnpm dev
    ```

4.  **Aguarde o servidor iniciar.** O terminal mostrará uma mensagem indicando que o servidor está rodando, geralmente em um endereço como `http://localhost:5173/`.

5.  **Abra seu navegador de internet** (Chrome, Firefox, Edge, etc.).

6.  **Acesse o endereço local** fornecido no terminal (normalmente `http://localhost:5173/`).

A aplicação deverá carregar no navegador. Ela será recarregada automaticamente se você fizer alterações nos arquivos de código.

## Scripts Disponíveis

No diretório do projeto, você pode executar:

*   `npm run dev` / `yarn dev` / `pnpm dev`: Inicia o servidor de desenvolvimento.
*   `npm run build` / `yarn build` / `pnpm build`: Compila a aplicação para produção na pasta `dist/`.
*   `npm run lint` / `yarn lint` / `pnpm lint`: Executa o ESLint para analisar o código em busca de problemas.
*   `npm run preview` / `yarn preview` / `pnpm preview`: Inicia um servidor local para visualizar a build de produção.
