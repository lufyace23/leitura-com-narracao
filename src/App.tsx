import { useState } from 'react';
import RSVPReader from './components/RSVPReader/RSVPReader';
import { ReadingSettingsProvider, ReadingSettingsPanel } from './modules/ReadingSettings';
import { NotificationsProvider } from './modules/Notifications';
import './App.css';

function App() {
  const [isFocusMode, setIsFocusMode] = useState(false); // Estado para modo foco
  const [showSettings, setShowSettings] = useState(false); // Estado para mostrar/ocultar configurações

  return (
    // Envolvendo a aplicação com os providers
    <NotificationsProvider>
      <ReadingSettingsProvider>
        {/* Aplica fundo do tema e altura mínima */}
        {/* A classe de tema (dark/sepia) será aplicada pelo RSVPReader se ele estiver visível e em modo foco */}
        <div className={`App container mx-auto p-4 flex flex-col min-h-screen`}>

          {/* Navegação - Oculta em modo foco */}
          {!isFocusMode && (
            <nav className="flex justify-between items-center mb-6 pb-4 border-b">
              <div>
                <button
                  // Botão agora só indica o título, não há outra view
                  className={`px-4 py-2 rounded font-medium bg-blue-600 text-white cursor-default`}
                >
                  Leitura Rápida
                </button>
              </div>
              <div>
                <button 
                  onClick={() => setShowSettings(!showSettings)}
                  className="px-4 py-2 rounded font-medium bg-gray-200 hover:bg-gray-300 text-gray-800"
                >
                  {showSettings ? 'Fechar Configurações' : 'Configurações'}
                </button>
              </div>
            </nav>
          )}

          {/* Painel de Configurações */}
          {!isFocusMode && showSettings && (
            <div className="mb-6">
              <ReadingSettingsPanel />
            </div>
          )}

          {/* Conteúdo Principal */}
          <main className={`flex-grow ${isFocusMode ? 'flex items-center justify-center' : ''}`}> {/* Centraliza conteúdo em modo foco */}
            <RSVPReader
              // Passa a função para RSVPReader controlar o modo foco
              onFocusModeChange={setIsFocusMode}
            />
          </main>

          {/* Rodapé - Oculto em modo foco */}
          {!isFocusMode && (
            <footer className="text-center text-xs text-gray-500 mt-8 py-4 border-t">
              Aplicação de Leitura Rápida
            </footer>
          )}
        </div>
      </ReadingSettingsProvider>
    </NotificationsProvider>
  );
}

export default App;
