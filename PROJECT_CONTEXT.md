# Contexto Detalhado do Projeto: Leitor Rápido RSVP

**Última Atualização:** [Data da Geração Automática]

**Versão do Documento:** 1.0

## 1. Visão Geral do Projeto

Este documento descreve a arquitetura, funcionalidades e detalhes técnicos da aplicação "Leitor Rápido". O objetivo principal da aplicação é fornecer uma ferramenta para leitura de textos utilizando a técnica RSVP (Rapid Serial Visual Presentation), que exibe palavras ou pequenos blocos de palavras sequencialmente em um ponto fixo da tela, visando aumentar a velocidade de leitura do usuário ao minimizar os movimentos oculares sacádicos.

A aplicação foi simplificada para focar exclusivamente nesta funcionalidade de leitura, removendo componentes ou lógicas relacionadas a exercícios oculares que existiam em versões anteriores.

**Objetivos Principais:**

*   Permitir a entrada de texto via colagem direta ou carregamento de arquivos (.txt, .pdf, .docx).
*   Exibir o texto sequencialmente usando a técnica RSVP.
*   Permitir o controle da velocidade de leitura (Palavras Por Minuto - WPM).
*   Permitir o controle do número de palavras exibidas por vez (Chunk Size).
*   Oferecer opções de personalização visual (Tema, Tamanho da Fonte, Família da Fonte).
*   Possibilitar a navegação por páginas em documentos PDF e DOCX (iniciar leitura de uma página específica).
*   Oferecer um "Modo Foco" para minimizar distrações durante a leitura.
*   Garantir que a leitura possa ser pausada e retomada do ponto exato onde parou.

**Público Alvo:**

*   Usuários que desejam aumentar sua velocidade de leitura.
*   Estudantes, profissionais ou qualquer pessoa que precise processar grandes volumes de texto.
*   Usuários que buscam uma ferramenta de leitura focada e com poucas distrações.

## 2. Tecnologias Utilizadas

A aplicação é construída utilizando um stack moderno de desenvolvimento web front-end:

*   **Framework/Biblioteca UI:** React (v18.x) com TypeScript. O React é usado para construir a interface de usuário de forma declarativa e baseada em componentes. TypeScript adiciona tipagem estática para maior robustez e manutenibilidade do código.
*   **Build Tool / Servidor Dev:** Vite (v6.x). Vite oferece um servidor de desenvolvimento extremamente rápido com Hot Module Replacement (HMR) e um processo de build otimizado para produção.
*   **Estilização:** Tailwind CSS (v3.x). Uma framework CSS utility-first que permite construir interfaces customizadas rapidamente escrevendo classes diretamente no HTML/JSX.
*   **Processamento de PDF:** `pdfjs-dist` (última versão compatível). Biblioteca da Mozilla para renderizar e extrair texto de arquivos PDF no navegador.
*   **Processamento de DOCX:** `mammoth` (última versão compatível). Biblioteca para converter arquivos `.docx` em HTML ou extrair texto puro no navegador.
*   **Gerenciador de Pacotes:** npm (ou Yarn/pnpm, dependendo da configuração do ambiente).
*   **Controle de Versão:** Git.

## 3. Estrutura do Projeto

A estrutura de diretórios principal segue um padrão comum em projetos React:

```
/
|-- node_modules/     # Dependências do projeto
|-- public/           # Arquivos estáticos (favicon, etc.)
|-- src/              # Código fonte da aplicação
|   |-- components/     # Componentes React reutilizáveis
|   |   |-- RSVPReader/ # Componentes específicos do Leitor RSVP
|   |       |-- RSVPReader.tsx
|   |-- hooks/          # Custom Hooks React
|   |   |-- useDisplaySettings.ts
|   |-- App.css         # Estilos específicos do App (pode estar vazio ou mínimo)
|   |-- App.tsx         # Componente raiz da aplicação
|   |-- index.css       # Estilos globais, imports do Tailwind, variáveis CSS
|   |-- main.tsx        # Ponto de entrada da aplicação React
|   |-- vite-env.d.ts   # Declarações de tipo para Vite
|-- .eslintrc.cjs     # Configuração do ESLint
|-- .gitignore        # Arquivos ignorados pelo Git
|-- index.html        # Template HTML principal
|-- package-lock.json # Lockfile do npm
|-- package.json      # Metadados do projeto e dependências
|-- postcss.config.js # Configuração do PostCSS (usado pelo Tailwind)
|-- tailwind.config.js# Configuração do Tailwind CSS
|-- tsconfig.json     # Configuração do compilador TypeScript
|-- tsconfig.node.json# Configuração do TS para o ambiente Node (config files)
|-- vite.config.ts    # Configuração do Vite
|-- PROJECT_CONTEXT.md # Este arquivo
|-- README.md         # Documentação geral do projeto
```

**Arquivos/Diretórios Chave:**

*   **`src/main.tsx`**: Ponto de entrada que renderiza o componente `App` na `div#root` do `index.html`.
*   **`src/App.tsx`**: Componente principal que define a estrutura geral da página (navegação simples, área de conteúdo principal, rodapé) e gerencia o estado global `isFocusMode`. Ele renderiza o `RSVPReader`.
*   **`src/components/RSVPReader/RSVPReader.tsx`**: O coração da aplicação. Contém toda a lógica e UI para a funcionalidade RSVP, incluindo controles, área de exibição e gerenciamento de estado local.
*   **`src/hooks/useDisplaySettings.ts`**: Um custom hook que encapsula a lógica para gerenciar e persistir (atualmente não persiste, mas poderia) as configurações de aparência (tema, tamanho/família da fonte).
*   **`src/index.css`**: Importa as diretivas do Tailwind (`@tailwind base`, `@tailwind components`, `@tailwind utilities`) e define variáveis CSS globais para os temas (claro, escuro, sépia).
*   **`tailwind.config.js`**: Configura o Tailwind, definindo o modo escuro (`darkMode: 'class'`), os arquivos a serem escaneados (`content`), e potencialmente extensões de tema (embora atualmente use principalmente padrões e variáveis CSS).

## 4. Funcionalidade Detalhada: `RSVPReader.tsx`

Este componente é responsável pela maior parte da lógica da aplicação.

### 4.1. Gerenciamento de Estado Interno

O `RSVPReader` utiliza diversos `useState` e `useRef` para gerenciar seu estado:

*   **`text` (string):** Armazena o texto completo que será lido, seja colado ou carregado de um arquivo.
*   **`wpm` (number):** Guarda a velocidade de leitura desejada em Palavras Por Minuto. Controlado pelo input de WPM.
*   **`isPlaying` (boolean):** Indica se a leitura está ativa (em andamento) ou pausada/parada. Controla o timer e a aparência do botão Iniciar/Pausar.
*   **`currentWordIndex` (number):** Mantém o índice do *início* do bloco de palavras atual a ser exibido no array `words`. É o principal ponteiro de progresso da leitura.
*   **`words` (string[]):** Um array contendo todas as palavras (ou tokens) extraídas do `text` após processamento (trim, split por espaço). É a fonte de dados para a exibição RSVP.
*   **`timerRef` (React.RefObject<number | null>):** Uma referência (`useRef`) para armazenar o ID do timer retornado por `setTimeout`. Isso é essencial para poder limpar (cancelar) o timer corretamente ao pausar, parar ou mudar configurações, evitando timers múltiplos ou execução incorreta. Usar `number` em vez de `NodeJS.Timeout` é mais apropriado para ambientes de navegador.
*   **`isLoadingFile` (boolean):** Indica se um arquivo está sendo processado no momento (leitura, extração de texto). Usado para desabilitar controles e mostrar um indicador visual.
*   **`chunkSize` (number):** Armazena o número de palavras a serem exibidas juntas a cada intervalo. Controlado pelo select "Palavras/Vez".
*   **`startWordInput` (string):** Guarda o valor digitado pelo usuário no campo "Iniciar da Página". É usado *apenas* no momento de iniciar uma leitura a partir de um PDF/DOCX para calcular o `startIndex` inicial. É limpo após o uso para não interferir na retomada.
*   **`sourceType` (SourceType):** Enum (`'unknown' | 'paste' | 'txt' | 'pdf' | 'docx'`) que indica a origem do texto atual. Usado para habilitar/desabilitar o campo "Iniciar da Página" e potencialmente para outras lógicas específicas da fonte.
*   **`pageStartIndices` (number[]):** Um array que armazena o índice (no array `words`) correspondente ao início de cada página de um arquivo PDF ou DOCX. O índice 0 do array corresponde à página 1 (índice 0 de `words`), o índice 1 corresponde à página 2, etc. Essencial para a funcionalidade "Iniciar da Página".

### 4.2. Gerenciamento de Estado de Aparência (`useDisplaySettings`)

O hook `useDisplaySettings` (localizado em `src/hooks/`) é responsável por gerenciar as configurações visuais:

*   **`theme` (Theme):** Estado (`'light' | 'dark' | 'sepia'`) que define o tema atual.
*   **`fontSize` (number):** Estado que define o tamanho da fonte (em pixels) para a área de exibição RSVP.
*   **`fontFamily` (FontFamily):** Estado (`'sans' | 'serif' | 'mono'`) que define a família de fontes para a área de exibição RSVP.
*   **Funções Handler (`handleThemeChange`, etc.):** Funções retornadas pelo hook para atualizar os respectivos estados, geralmente vinculadas aos eventos `onChange` dos controles de UI no `RSVPReader`.
*   **Persistência (Potencial):** Atualmente, o hook não implementa persistência (ex: `localStorage`), mas seria o local ideal para adicioná-la, para que as preferências do usuário sejam mantidas entre as sessões.

O `RSVPReader` consome os valores e handlers deste hook para aplicar as classes CSS correspondentes (ex: `dark`, `sepia`, `font-sans`, `font-serif`, `font-mono`) e o estilo inline para `fontSize`.

### 4.3. Fluxo de Entrada de Texto

O usuário pode fornecer texto de três maneiras:

1.  **Colar Texto:** O `onChange` do `textarea` atualiza o estado `text`. A função `handleTextChange` chama `stopAndClearTimer()` para parar qualquer leitura em andamento e `processText(newText, 'paste')` para atualizar o array `words` e definir `sourceType` como `'paste'`.
2.  **Carregar Arquivo (.txt):**
    *   O `onChange` do `input type="file"` dispara `handleFileChange`.
    *   Verifica se o `file.type` é `text/plain`.
    *   Define `isLoadingFile` como `true`.
    *   Usa `FileReader.readAsText()` para ler o conteúdo.
    *   No `onload` do reader, atualiza o estado `text` com o conteúdo, chama `processText(fileContent, 'txt')`, define `sourceType` como `'txt'`.
    *   No `finally` da Promise que envolve a leitura, define `isLoadingFile` como `false` e limpa o valor do input (`fileInput.value = ''`).
3.  **Carregar Arquivo (.pdf):**
    *   `handleFileChange` verifica `file.type === 'application/pdf'`.
    *   Define `isLoadingFile` como `true`.
    *   Chama a função assíncrona `processPdf(file)`.
    *   `processPdf`:
        *   Define `sourceType` como `'pdf'`.
        *   Usa `FileReader.readAsArrayBuffer()` para ler o arquivo.
        *   No `onload`, usa `pdfjsLib.getDocument({ data: typedArray })` para carregar o PDF.
        *   Itera por cada página (`pdf.getPage(i)`).
        *   Extrai o conteúdo de texto da página (`page.getTextContent()`).
        *   Processa os itens de texto para formar uma string de texto da página.
        *   Conta as palavras da página e calcula o índice inicial da *próxima* página, armazenando-o em `calculatedIndices`.
        *   Concatena o texto de todas as páginas em `fullText`.
        *   Após o loop, atualiza `setPageStartIndices(calculatedIndices)`.
        *   Atualiza o estado `text` com `fullText`.
        *   Chama `processText(fullText.trim(), 'pdf')`.
    *   No `finally` de `processPdf`, define `isLoadingFile` como `false` e limpa o input.
4.  **Carregar Arquivo (.docx):**
    *   `handleFileChange` verifica o `file.type` ou a extensão `.docx`.
    *   Define `isLoadingFile` como `true`.
    *   Chama a função assíncrona `processDocx(file)`.
    *   `processDocx`:
        *   Define `sourceType` como `'docx'`.
        *   Define `pageStartIndices` como `[0]` (simula uma única página).
        *   Usa `FileReader.readAsArrayBuffer()`.
        *   No `onload`, usa `mammoth.extractRawText({ arrayBuffer })` para extrair o texto.
        *   Atualiza o estado `text` com o resultado.
        *   Chama `processText(text, 'docx')`.
    *   No `finally` de `processDocx`, define `isLoadingFile` como `false` e limpa o input.

Em todos os casos de carregamento de arquivo, estados como `text`, `sourceType`, `pageStartIndices`, `startWordInput` são resetados antes do processamento, e o timer é parado.

### 4.4. Processamento de Texto (`processText`)

Função simples que recebe o texto bruto e a fonte:
*   Remove espaços em branco extras no início/fim (`trim()`).
*   Divide o texto em um array de palavras usando espaços como delimitador (`split(/\s+/)`).
*   Filtra quaisquer strings vazias resultantes da divisão.
*   Atualiza o estado `words` com o array resultante.
*   Reseta `currentWordIndex` para `0`.
*   Se a fonte não for PDF/DOCX, reseta `pageStartIndices` e atualiza `sourceType` (define como `'paste'` se houver texto e a fonte for desconhecida).

### 4.5. Lógica de Leitura RSVP (Timer e `useEffect`)

O coração da exibição RSVP está no `useEffect` que depende de `[isPlaying, wpm, words, currentWordIndex, chunkSize, stopAndClearTimer]`:

*   **Limpeza:** A primeira linha do `useEffect` sempre tenta limpar qualquer timer existente (`clearTimeout(timerRef.current)`), prevenindo timers órfãos.
*   **Condição de Execução:** O timer só é configurado se:
    *   `isPlaying` for `true`.
    *   `wpm` for maior que `0` (validação).
    *   `words` tiver conteúdo (`words.length > 0`).
    *   `currentWordIndex` ainda estiver dentro dos limites do array `words`.
*   **Cálculo do Intervalo:** `interval = (60 * 1000 * chunkSize) / wpm;`
    *   `60 * 1000`: Converte minutos para milissegundos.
    *   `chunkSize`: Multiplica pelo número de palavras por bloco (se `chunkSize` é 2, o intervalo dobra).
    *   `/ wpm`: Divide pelo WPM para obter o tempo por palavra/bloco.
*   **`setTimeout`:** Agenda a próxima atualização de `currentWordIndex`.
    *   `timerRef.current = setTimeout(...)`: Armazena o ID do timer.
    *   Dentro do callback do `setTimeout`:
        *   Usa `setCurrentWordIndex((prevIndex) => ...)` para garantir que está trabalhando com o índice mais recente.
        *   Calcula `nextIndex = prevIndex + chunkSize`.
        *   **Verifica Fim:** Se `nextIndex` ultrapassar o final do array `words`, chama `stopAndClearTimer()` para parar a leitura e retorna `prevIndex` para manter a última palavra visível.
        *   Caso contrário, retorna `nextIndex` para avançar a leitura.
*   **Parada Automática no Fim:** Há uma condição `else if (currentWordIndex >= words.length && isPlaying)` que também chama `stopAndClearTimer()` caso o índice já tenha atingido o fim (segurança adicional).
*   **Função de Limpeza do `useEffect`:** `return () => { if (timerRef.current) clearTimeout(timerRef.current); };` Garante que o timer seja limpo se o componente for desmontado ou se alguma das dependências mudar antes do timer disparar.

### 4.6. Controle de Leitura (`togglePlay`)

Esta função é chamada pelo botão "Iniciar/Pausar":

*   **Guard Clause:** Retorna imediatamente se não houver texto (`!text.trim()`) ou se um arquivo estiver carregando (`isLoadingFile`).
*   **Verifica Ação:** Determina se está iniciando/retomando (`currentlyPlaying = !isPlaying` será `true`) ou pausando (`currentlyPlaying` será `false`).
*   **Lógica de Iniciar/Retomar (`if (currentlyPlaying)`):**
    *   Inicializa `startIndex` com `currentWordIndex`.
    *   Verifica se a leitura chegou ao fim (`isAtEnd`). Se sim, `startIndex` é resetado para `0`.
    *   Se *não* chegou ao fim, verifica se o usuário digitou uma página (`wantsSpecificPage`). Se sim, tenta calcular `startIndex` a partir de `pageStartIndices` e `startWordInput`. **Importante:** Limpa `startWordInput` (`setStartWordInput('')`) após usá-lo com sucesso para evitar que interfira na próxima retomada.
    *   Se não está no fim e não quer uma página específica, `startIndex` permanece como `currentWordIndex` (retomada normal).
    *   Valida `startIndex` para garantir que está dentro dos limites (`0 <= startIndex < words.length`).
    *   Atualiza `setCurrentWordIndex(startIndex)`.
    *   Fallback: Se `words` estiver vazio, chama `processText` novamente.
    *   Define `setIsPlaying(true)`.
    *   Chama `onFocusModeChange?.(true)` para notificar `App.tsx` para entrar no modo foco.
*   **Lógica de Pausar (`else`):**
    *   Simplesmente chama `stopAndClearTimer()`, que define `isPlaying` como `false`, limpa o timer e chama `onFocusModeChange?.(false)`.

### 4.7. Modo Foco

*   O estado `isFocusMode` é gerenciado em `App.tsx` e passado para `RSVPReader` através da prop `onFocusModeChange`.
*   `RSVPReader` chama `onFocusModeChange(true)` ao iniciar a leitura e `onFocusModeChange(false)` ao pausar/parar.
*   **Em `App.tsx`:**
    *   A navegação (`<nav>`) e o rodapé (`<footer>`) são condicionalmente renderizados (`!isFocusMode && ...`), desaparecendo no modo foco.
    *   O container `main` recebe classes `flex items-center justify-center` quando `isFocusMode` é true para ajudar a centralizar o conteúdo.
*   **Em `RSVPReader.tsx`:**
    *   O `div` raiz do componente (`.rsvp-reader`) aplica classes condicionalmente:
        *   Modo Foco (`isPlaying`): `fixed inset-0 z-50 flex flex-col items-center justify-around p-4 bg-primary text-primary`. Isso o torna um overlay em tela cheia, centraliza o conteúdo vertical e horizontalmente. `bg-primary` e `text-primary` aplicam as cores do tema atual (via variáveis CSS).
        *   Modo Normal (`!isPlaying`): `relative p-6 rounded-lg shadow-md max-w-3xl mx-auto bg-primary text-primary`. Layout normal contido.
    *   Os controles de UI (Aparência, Leitura, Conteúdo) são renderizados apenas se `!isPlaying`.
    *   A área de exibição (`display-area`) também muda:
        *   Modo Foco: `flex-grow min-h-[50vh] mb-0 border-none shadow-none bg-transparent`. Ocupa mais espaço vertical, remove bordas/sombras.
        *   Modo Normal: `min-h-[10em] mb-4`. Tamanho e margem definidos.
    *   O indicador de página é movido para *abaixo* da `display-area` no modo foco.
    *   O botão "Pausar" é posicionado na parte inferior usando `mt-auto` no container flex `div` que o envolve.

### 4.8. UI e Controles (Modo Normal)

A interface no modo normal é dividida em seções (`Aparência`, `Leitura`, `Conteúdo`) dentro de divs estilizadas como cards (`border rounded-md bg-accent border-primary`).

*   **Aparência:**
    *   Select para Tema (`light`, `dark`, `sepia`).
    *   Select para Família da Fonte (`sans`, `serif`, `mono`).
    *   Slider (`input type="range"`) para Tamanho da Fonte.
*   **Leitura:**
    *   Select para Palavras/Vez (`chunkSize`).
    *   Input numérico para Velocidade (WPM).
*   **Conteúdo:**
    *   Input `type="file"` para carregar arquivos (.txt, .pdf, .docx).
    *   Input numérico para "Iniciar da Página" (habilitado apenas para PDF/DOCX).
    *   Textarea para colar texto ou visualizar o texto carregado.
*   **Botão Principal:** "Iniciar" (ou "Pausar" no modo foco). Fica desabilitado se não houver texto ou se um arquivo estiver carregando.
*   **Área de Exibição:** Mostra a palavra/bloco atual ou "...aguardando...".
*   **Barra de Progresso:** Visível apenas no modo normal quando há `words`, mostra o progresso baseado em `currentWordIndex / words.length`.

## 5. Estilização e Temas

*   **Tailwind CSS:** A estilização principal é feita com classes utilitárias do Tailwind diretamente nos elementos JSX.
*   **`index.css`:**
    *   Define variáveis CSS para os temas (`--bg-light`, `--text-light`, etc., e o mesmo para `dark` e `sepia`).
    *   Inclui estilos base e reset do Tailwind (`@tailwind base`, etc.).
    *   Define estilos específicos para a classe `.sepia` para sobrescrever as cores padrão quando essa classe é aplicada.
    *   Define estilos para `html`, `body` e alguns elementos básicos.
*   **Aplicação do Tema:**
    *   O `RSVPReader` aplica a classe `dark` ou `sepia` ao seu `div` raiz com base no estado `theme` do hook `useDisplaySettings`.
    *   O Tailwind está configurado com `darkMode: 'class'`, então ele aplicará automaticamente os estilos `dark:` quando a classe `dark` estiver presente em um elemento pai.
    *   Os estilos Sépia são aplicados pelas regras customizadas definidas em `index.css` quando a classe `.sepia` está presente.
    *   Variáveis CSS como `--bg-primary`, `--text-primary`, etc., são usadas em conjunto com classes utilitárias customizadas (ou diretamente via style) para abstrair as cores do tema. (Nota: O código atual parece usar uma mistura de classes padrão do Tailwind como `bg-gray-800 dark:text-gray-200` e também classes como `bg-primary`, `text-primary`. Seria bom padronizar).

## 6. Pontos de Atenção e Possíveis Melhorias

*   **Erros de Build/Dev:** Os logs compartilhados anteriormente mostravam erros persistentes relacionados ao PostCSS (`theme(colors.white)`) e ao Vite (`Cannot find module ...dep-CvfTChi5.js`). Embora tenhamos tentado limpar dependências, esses erros podem indicar problemas subjacentes na configuração do build, conflitos de dependência ou bugs nas ferramentas. Uma investigação mais aprofundada pode ser necessária se eles persistirem ou causarem problemas de renderização.
*   **Consistência no Uso de Cores/Temas:** O código usa tanto classes diretas do Tailwind (ex: `bg-blue-500`, `dark:bg-gray-700`) quanto classes mais abstratas baseadas nas variáveis CSS (ex: `bg-primary`, `text-primary`). Padronizar o uso das variáveis CSS (ex: definindo `bg-primary`, `text-primary`, `bg-accent`, etc. em `tailwind.config.js` ou usando apenas as variáveis CSS diretamente) tornaria a tematização mais robusta e fácil de manter.
*   **Persistência das Configurações:** As configurações de WPM, Chunk Size e Aparência não são salvas entre as sessões. Utilizar `localStorage` (talvez dentro do `useDisplaySettings` para aparência e diretamente no `RSVPReader` para WPM/Chunk) melhoraria a experiência do usuário.
*   **Tratamento de Erros:** O tratamento de erros no carregamento/processamento de arquivos usa `alert()`. Uma abordagem mais elegante seria exibir mensagens de erro na própria UI.
*   **Validação de Input:** A validação do WPM é feita no `useEffect`, mas poderia ser mais imediata no `handleWpmChange`.
*   **Layout Responsivo:** Embora o Tailwind ajude, testes mais rigorosos em diferentes tamanhos de tela podem ser necessários para garantir que os controles e a exibição funcionem bem em todos os dispositivos.
*   **Acessibilidade (a11y):** Revisar o uso de atributos ARIA, contraste de cores e navegação por teclado para garantir uma boa acessibilidade.
*   **Otimização de PDF/DOCX:** O processamento de arquivos grandes pode ser lento ou consumir muita memória. Técnicas como processamento em web workers (embora `pdfjs` já use um) ou carregamento progressivo poderiam ser exploradas para arquivos muito grandes, mas adicionariam complexidade significativa.
*   **Testes:** O projeto atualmente carece de testes automatizados (unitários, integração, E2E). Adicionar testes aumentaria a confiança nas refatorações e na adição de novas funcionalidades.

Este documento fornece uma visão detalhada do estado atual do projeto "Leitor Rápido". Ele deve servir como um guia para entender a implementação existente e como base para futuras manutenções ou desenvolvimentos. 