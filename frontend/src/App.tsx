import React from 'react';
import { Web3Provider } from './contexts/Web3Context';
import WalletConnector from './components/WalletConnector';
import CreateGame from './components/CreateGame';
import GamesList from './components/GamesList';
import './App.css';

function App() {
  const handleGameCreated = () => {
    // This will trigger a refresh of the games list
    window.location.reload();
  };

  return (
    <Web3Provider>
      <div className="App">
        <header className="App-header">
          <div className="header-content">
            <div className="title-section">
              <h1>🎰 Russian Roulette DApp</h1>
              <p className="subtitle">Decentralized multiplayer Russian Roulette on Ethereum</p>
            </div>
            <WalletConnector />
          </div>
        </header>

        <main className="App-main">
          <div className="content-container">
            <section className="game-section">
              <CreateGame onGameCreated={handleGameCreated} />
            </section>

            <section className="games-section">
              <GamesList />
            </section>
          </div>
        </main>

        <footer className="App-footer">
          <p>
            Built with ❤️ using Solidity, React, and ethers.js
          </p>
          <p className="warning">
            ⚠️ This is a demonstration project. Use only on testnets with test ETH.
          </p>
        </footer>
      </div>
    </Web3Provider>
  );
}

export default App;
