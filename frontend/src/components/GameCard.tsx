import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Game, GameState } from '../contracts/RussianRoulette';
import { useRussianRouletteContract } from '../hooks/useContract';

interface GameCardProps {
  gameId: number;
  userAccount: string | null | undefined;
  onGameAction: () => void;
}

const GameCard: React.FC<GameCardProps> = ({ gameId, userAccount, onGameAction }) => {
  const [game, setGame] = useState<Game | null>(null);
  const [actionLoading, setActionLoading] = useState<string>('');
  const [betAmount, setBetAmount] = useState<string>('0.01');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const contract = useRussianRouletteContract();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchGameData();
  }, [contract, gameId]);

  const fetchGameData = async () => {
    if (!contract) return;

    try {
      const gameData = await contract.getGame(gameId);
      const playersData = await contract.getGamePlayers(gameId);

      const game: Game = {
        gameId: gameData.gameId.toNumber(),
        playerCount: gameData.playerCount.toNumber(),
        state: gameData.state,
        totalPot: ethers.utils.formatEther(gameData.totalPot),
        currentPlayerIndex: gameData.currentPlayerIndex.toNumber(),
        chambersFired: gameData.chambersFired.toNumber(),
        winner: gameData.winner,
        createdAt: gameData.createdAt.toNumber(),
        players: playersData.addresses.map((address: string, index: number) => ({
          playerAddress: address,
          betAmount: ethers.utils.formatEther(playersData.betAmounts[index]),
          isAlive: playersData.isAliveStatus[index],
          hasWithdrawn: playersData.hasWithdrawnStatus[index]
        }))
      };

      setGame(game);
    } catch (error) {
      console.error('Error fetching game data:', error);
    }
  };

  const joinGame = async () => {
    if (!contract || !betAmount) return;

    setActionLoading('joining');
    setError('');
    setSuccess('');
    try {
      const tx = await contract.joinGame(gameId, {
        value: ethers.utils.parseEther(betAmount)
      });
      await tx.wait();
      setSuccess('Successfully joined the game!');
      onGameAction();
      fetchGameData();
    } catch (error: any) {
      console.error('Error joining game:', error);
      setError(error.reason || error.message || 'Failed to join game');
    }
    setActionLoading('');
  };

  const startGame = async () => {
    if (!contract) return;

    setActionLoading('starting');
    setError('');
    setSuccess('');
    try {
      const tx = await contract.startGame(gameId);
      await tx.wait();
      setSuccess('Game started! The bullet has been loaded...');
      onGameAction();
      fetchGameData();
    } catch (error: any) {
      console.error('Error starting game:', error);
      setError(error.reason || error.message || 'Failed to start game');
    }
    setActionLoading('');
  };

  const pullTrigger = async () => {
    if (!contract) return;

    setActionLoading('triggering');
    setIsSpinning(true);
    setError('');
    setSuccess('');
    try {
      const tx = await contract.pullTrigger(gameId);
      await tx.wait();
      setSuccess('Shot fired! Check the result...');
      onGameAction();
      fetchGameData();
    } catch (error: any) {
      console.error('Error pulling trigger:', error);
      setError(error.reason || error.message || 'Failed to pull trigger');
    }
    setActionLoading('');
    setIsSpinning(false);
  };

  const withdrawWinnings = async () => {
    if (!contract) return;

    setActionLoading('withdrawing');
    setError('');
    setSuccess('');
    try {
      const tx = await contract.withdrawWinnings(gameId);
      await tx.wait();
      setSuccess('Winnings withdrawn successfully!');
      onGameAction();
      fetchGameData();
    } catch (error: any) {
      console.error('Error withdrawing winnings:', error);
      setError(error.reason || error.message || 'Failed to withdraw winnings');
    }
    setActionLoading('');
  };

  const getStateText = (state: GameState) => {
    switch (state) {
      case GameState.Waiting:
        return 'Waiting for Players';
      case GameState.Active:
        return 'Game Active';
      case GameState.Finished:
        return 'Game Finished';
      default:
        return 'Unknown';
    }
  };

  const isUserInGame = () => {
    return game?.players.some(player => player.playerAddress.toLowerCase() === userAccount?.toLowerCase());
  };

  const isUserTurn = () => {
    if (!game || game.state !== GameState.Active) return false;
    const currentPlayer = game.players[game.currentPlayerIndex];
    return currentPlayer?.playerAddress.toLowerCase() === userAccount?.toLowerCase();
  };

  const canUserWithdraw = () => {
    if (!game || game.state !== GameState.Finished) return false;
    return game.winner.toLowerCase() === userAccount?.toLowerCase();
  };
  
  const renderChambersIndicator = () => {
    if (!game || game.state !== GameState.Active) return null;
    
    return (
      <div className="chambers-indicator">
        {[1, 2, 3, 4, 5, 6].map((chamber) => (
          <div 
            key={chamber}
            className={`chamber ${
              chamber <= game.chambersFired ? 'fired' : ''
            } tooltip`}
            data-tooltip={`Chamber ${chamber}${chamber <= game.chambersFired ? ' - Fired' : ' - Empty'}`}
          >
            {chamber <= game.chambersFired ? '💥' : '⚪'}
          </div>
        ))}
      </div>
    );
  };
  
  const renderGameStats = () => {
    if (!game) return null;
    
    return (
      <div className="game-stats">
        <div className="stat-item">
          <span className="stat-value">{game.playerCount}</span>
          <span className="stat-label">Players</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{parseFloat(game.totalPot).toFixed(3)}</span>
          <span className="stat-label">ETH Pot</span>
        </div>
        {game.state === GameState.Active && (
          <div className="stat-item">
            <span className="stat-value">{game.chambersFired}/6</span>
            <span className="stat-label">Shots</span>
          </div>
        )}
        {game.state === GameState.Active && (
          <div className="stat-item">
            <span className="stat-value">{6 - game.chambersFired}</span>
            <span className="stat-label">Remaining</span>
          </div>
        )}
      </div>
    );
  };

  if (!game) {
    return <div className="game-card loading">Loading game data...</div>;
  }

  return (
    <div className={`game-card ${actionLoading ? 'loading' : ''}`}>
      <div className="game-header">
        <h3>Russian Roulette Game #{gameId}</h3>
        <div className="game-address">
          Game ID: {gameId}
        </div>
        {actionLoading && (
          <div className="progress-bar"></div>
        )}
      </div>

      <div className="game-info">
        <div className="info-row">
          <span>Status:</span>
          <span className={`status ${game.state}`}>{getStateText(game.state)}</span>
        </div>
        {game.state === GameState.Finished && game.winner !== ethers.constants.AddressZero && (
          <div className="info-row">
            <span>Winner:</span>
            <span className="winner">{game.winner.slice(0, 10)}...{game.winner.slice(-8)}</span>
          </div>
        )}
      </div>
      
      {renderGameStats()}
      {renderChambersIndicator()}

      <div className="players-list">
        <h4>Players:</h4>
        {game.players.map((player, index) => (
          <div key={index} className={`player ${!player.isAlive ? 'dead' : ''} ${index === game.currentPlayerIndex && game.state === GameState.Active ? 'current-turn' : ''}`}>
            <span className="player-address">
              {player.playerAddress.slice(0, 8)}...{player.playerAddress.slice(-6)}
            </span>
            <span className="player-bet">{parseFloat(player.betAmount).toFixed(4)} ETH</span>
            {!player.isAlive && <span className="status-indicator">💀</span>}
            {index === game.currentPlayerIndex && game.state === GameState.Active && <span className="status-indicator">🎯</span>}
          </div>
        ))}
      </div>

      <div className="game-actions">
        {game.state === GameState.Waiting && !isUserInGame() && (
          <div className="join-section">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              placeholder="Bet amount (ETH)"
              className="bet-input"
            />
            <button 
              onClick={joinGame} 
              disabled={actionLoading !== ''}
              className="action-btn join-btn"
            >
              {actionLoading === 'joining' ? '⏳ Joining...' : '🎯 Join Game'}
            </button>
          </div>
        )}

        {game.state === GameState.Waiting && isUserInGame() && game.playerCount >= 2 && (
          <button 
            onClick={startGame} 
            disabled={actionLoading !== ''}
            className="action-btn start-btn"
          >
            {actionLoading === 'starting' ? '⏳ Starting...' : '🚀 Start Game'}
          </button>
        )}

        {game.state === GameState.Active && isUserTurn() && (
          <button 
            onClick={pullTrigger} 
            disabled={actionLoading !== ''}
            className={`action-btn trigger-btn ${isSpinning ? 'spinning' : ''}`}
          >
            {actionLoading === 'triggering' ? '💫 Firing...' : '🔫 Pull Trigger'}
          </button>
        )}

        {game.state === GameState.Finished && canUserWithdraw() && (
          <button 
            onClick={withdrawWinnings} 
            disabled={actionLoading !== ''}
            className="action-btn withdraw-btn"
          >
            {actionLoading === 'withdrawing' ? '⏳ Withdrawing...' : '💰 Withdraw Winnings'}
          </button>
        )}
      </div>
      
      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}
      
      {success && (
        <div className="success-message">
          ✅ {success}
        </div>
      )}
    </div>
  );
};

export default GameCard;