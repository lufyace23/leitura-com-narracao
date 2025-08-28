# Sistema de Biblioteca de Livros - Leitor Rápido RSVP

## 📚 Nova Funcionalidade: Biblioteca de Livros

O Leitor Rápido RSVP agora possui um sistema completo de biblioteca de livros que permite salvar e gerenciar suas sessões de leitura de forma organizada por livro/documento.

## ✨ Principais Melhorias

### 🔄 Sistema de Sessões por Livro
- **Antes**: Sessões eram salvas por hash do texto (genérico)
- **Agora**: Cada livro tem sua própria sessão independente
- **Benefício**: Progresso nunca é perdido, mesmo editando textos

### 📖 Identificação Inteligente de Livros
- **Por arquivo**: Nome do arquivo + hash do conteúdo
- **Por texto colado**: Data + hash do conteúdo
- **Metadados**: Título, tipo, contagem de palavras, páginas, tempo de leitura

### 💾 Persistência Robusta
- **Salvamento automático** a cada 30 segundos
- **Backup redundante** em localStorage e sessionStorage
- **Recuperação de falhas** com múltiplas estratégias
- **Salvamento antes de sair** da página

## 🚀 Como Usar

### 1. Adicionando Livros à Biblioteca

#### Carregar Arquivo
1. Clique em "Escolher arquivo"
2. Selecione um arquivo (.txt, .pdf, .docx)
3. O livro é automaticamente adicionado à biblioteca
4. O progresso é salvo automaticamente

#### Colar Texto
1. Cole texto no campo de texto (mínimo 100 caracteres)
2. O texto é automaticamente adicionado como um livro
3. Título gerado: "Texto colado - [data]"

### 2. Acessando a Biblioteca

1. Clique no botão **"📚 Minha Biblioteca"**
2. Visualize todos os seus livros salvos
3. Veja progresso, estatísticas e informações de cada livro

### 3. Gerenciando Livros

#### Selecionar Livro
- Clique em qualquer livro na biblioteca
- O livro é carregado com todas as configurações salvas
- Continue exatamente de onde parou

#### Buscar Livros
- Use a barra de busca para encontrar livros por título
- Filtros disponíveis: Mais recentes, Por título, Por progresso

#### Remover Livros
- Clique no ícone 🗑️ ao lado do livro
- Confirme a remoção

### 4. Informações do Livro Atual

Quando um livro está selecionado, você verá:
- **Título** do livro
- **Progresso** em porcentagem
- **Contagem de palavras**
- **Tempo total de leitura**

## 📊 Estatísticas e Progresso

### Por Livro
- **Progresso de leitura** (% concluído)
- **Tempo total de leitura** (em minutos/horas)
- **Última vez lida** (há quanto tempo)
- **Contagem de palavras e páginas**

### Barra de Progresso Visual
- Cada livro mostra uma barra de progresso colorida
- Progresso calculado baseado na posição atual vs total de palavras

## 🔧 Configurações Salvas por Livro

Cada livro mantém suas próprias configurações:
- **Posição atual** (palavra/página)
- **Velocidade (WPM)**
- **Tamanho do bloco** (palavras por vez)
- **Configurações de metrônomo**
- **Página selecionada** (para PDFs/DOCX)

## 🛡️ Sistema de Backup e Recuperação

### Salvamento Automático
- **A cada 30 segundos** durante a leitura
- **Ao pausar** a leitura
- **Ao trocar de livro**
- **Antes de fechar** a página

### Estratégias de Recuperação
1. **Salvamento principal** no localStorage
2. **Backup automático** da versão anterior
3. **Fallback** para sessionStorage
4. **Dados críticos** como último recurso

### Tratamento de Erros
- **Detecção automática** de falhas de armazenamento
- **Múltiplas tentativas** com estratégias diferentes
- **Notificações** de sucesso/erro para o usuário

## 🎯 Casos de Uso

### Estudante
- Carregue múltiplos PDFs de livros didáticos
- Alterne entre diferentes matérias
- Acompanhe progresso de cada livro
- Veja tempo dedicado a cada matéria

### Profissional
- Gerencie documentos de trabalho
- Leia relatórios e manuais
- Mantenha progresso em múltiplos projetos
- Otimize tempo de leitura

### Leitor Casual
- Organize sua biblioteca pessoal
- Acompanhe progresso de leitura
- Retome livros facilmente
- Veja estatísticas de leitura

## 🔄 Migração do Sistema Anterior

O novo sistema é **totalmente compatível** com sessões existentes:
- Sessões antigas continuam funcionando
- Gradualmente migradas para o novo formato
- Nenhuma perda de dados

## 🚨 Solução de Problemas

### Livro não aparece na biblioteca
- Verifique se o arquivo foi carregado completamente
- Textos colados devem ter mais de 100 caracteres
- Recarregue a página se necessário

### Progresso não está sendo salvo
- Verifique se localStorage está habilitado no navegador
- Limpe cache se necessário
- Verifique console para erros

### Biblioteca não carrega
- Verifique conexão com a internet
- Limpe dados do navegador se necessário
- Recarregue a aplicação

## 🎨 Interface

### Botão da Biblioteca
- **Localização**: Abaixo da área de exibição RSVP
- **Contador**: Mostra número de livros salvos
- **Visibilidade**: Oculto durante a leitura (modo foco)

### Modal da Biblioteca
- **Design responsivo** para desktop e mobile
- **Busca em tempo real**
- **Ordenação flexível**
- **Informações detalhadas** de cada livro

### Indicador do Livro Atual
- **Card informativo** mostra livro selecionado
- **Progresso visual** com porcentagem
- **Estatísticas** de leitura

## 🔮 Próximas Funcionalidades

- **Exportar/Importar** biblioteca
- **Sincronização** entre dispositivos
- **Categorias** e tags para livros
- **Estatísticas avançadas** de leitura
- **Metas** de leitura por livro
- **Notas** e marcadores

---

## 📝 Resumo da Implementação

### Arquivos Criados
- `src/types/BookTypes.ts` - Tipos e interfaces
- `src/hooks/useBookLibrary.ts` - Lógica da biblioteca
- `src/components/BookLibrary/` - Interface da biblioteca

### Arquivos Modificados
- `src/components/RSVPReader/RSVPReader.tsx` - Integração completa

### Tecnologias Utilizadas
- **React Hooks** para gerenciamento de estado
- **localStorage/sessionStorage** para persistência
- **date-fns** para formatação de datas
- **Tailwind CSS** para estilização

O sistema foi projetado para ser **simples**, **robusto** e **fácil de usar**, mantendo total compatibilidade com o sistema anterior enquanto adiciona funcionalidades poderosas de gerenciamento de biblioteca de livros.