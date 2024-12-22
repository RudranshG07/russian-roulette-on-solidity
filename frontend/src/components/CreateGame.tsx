import React, { useState } from 'react';
import { ethers } from 'ethers';
import { useRussianRouletteContract } from '../hooks/useContract';

interface CreateGameProps {
  onGameCreated: () => void;
}

const CreateGame: React.FC<CreateGameProps> = ({ onGameCreated }) => {
  const [betAmount, setBetAmount] = useState<string>('0.01');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const contract = useRussianRouletteContract();

  const createGame = async () => {
    if (!contract || !betAmount) return;

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const tx = await contract.createGame({
        value: ethers.utils.parseEther(betAmount)
      });
      await tx.wait();
      setSuccess(`🎯 Game created successfully! Bet: ${betAmount} ETH`);
      onGameCreated();
      setBetAmount('0.01');
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error: any) {
      console.error('Error creating game:', error);
      setError(error.reason || error.message || 'Failed to create game');
    }
    setLoading(false);
  };

  return (
    <div className="create-game">
      <h2>Create New Game</h2>
      <div className="create-form">
        <div className="input-group">
          <label htmlFor="betAmount">Initial Bet Amount (ETH):</label>
          <input
            id="betAmount"
            type="number"
            step="0.01"
            min="0.01"
            value={betAmount}
            onChange={(e) => setBetAmount(e.target.value)}
            placeholder="0.01"
            className="bet-input"
            disabled={loading}
            title="Minimum bet is 0.01 ETH"
          />
        </div>
        <button 
          onClick={createGame} 
          disabled={loading || !contract}
          className={`action-btn create-btn ${loading ? 'loading' : ''}`}
        >
          {loading ? '⏳ Creating Game...' : '🚀 Create Game'}
        </button>
        
        {!contract && (
          <div className="error-message">
            🔗 Please connect your wallet and ensure you're on the correct network.
          </div>
        )}
        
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
    </div>
  );
};

export default CreateGame;