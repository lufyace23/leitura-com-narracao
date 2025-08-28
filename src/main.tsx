import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Verificar integridade do localStorage na inicialização
function verificarLocalStorage() {
  try {
    // Testar se o localStorage está disponível e funcionando
    localStorage.setItem('teste-storage', 'ok');
    const resultado = localStorage.getItem('teste-storage');
    localStorage.removeItem('teste-storage');
    
    if (resultado !== 'ok') {
      console.error('LocalStorage não está funcionando corretamente');
      alert('Aviso: O armazenamento local (localStorage) pode não estar funcionando corretamente. Suas sessões de leitura podem não ser salvas.');
    } else {
      console.log('LocalStorage verificado e funcionando');
      
      // Verificar se há sessões salvas
      const sessoes = localStorage.getItem('rsvp-reader-progress');
      if (sessoes) {
        try {
          const dados = JSON.parse(sessoes);
          const numSessoes = Object.keys(dados).length;
          console.log(`Inicialização: ${numSessoes} sessões encontradas no localStorage`);
        } catch (e) {
          console.error('Erro ao analisar sessões salvas:', e);
          // Tentar reparar o localStorage corrompido
          localStorage.setItem('rsvp-reader-progress-backup', sessoes);
          localStorage.setItem('rsvp-reader-progress', '{}');
          console.log('Backup das sessões criado e armazenamento reinicializado');
        }
      } else {
        console.log('Nenhuma sessão encontrada. Inicializando armazenamento vazio');
        localStorage.setItem('rsvp-reader-progress', '{}');
      }
    }
  } catch (erro) {
    console.error('Erro ao verificar localStorage:', erro);
    alert('Aviso: O armazenamento local (localStorage) pode estar desativado no seu navegador. Suas sessões de leitura não serão salvas.');
  }
}

// Executar a verificação
verificarLocalStorage();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
