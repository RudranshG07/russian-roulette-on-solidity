import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../contexts/Web3Context';
import { useRussianRouletteContract } from '../hooks/useContract';
import GameCard from './GameCard';

const GamesList: React.FC = () => {
  const { account } = useWeb3();
  const [activeGames, setActiveGames] = useState<number[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refresh, setRefresh] = useState<number>(0);
  const contract = useRussianRouletteContract();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchActiveGames();
  }, [contract, refresh]);

  const fetchActiveGames = async () => {
    if (!contract) return;

    setLoading(true);
    try {
      const games = await contract.getActiveGames();
      setActiveGames(games.map((g: any) => g.toNumber()));
    } catch (error) {
      console.error('Error fetching active games:', error);
    }
    setLoading(false);
  };

  const handleGameAction = () => {
    setRefresh(prev => prev + 1);
  };

  if (loading && activeGames.length === 0) {
    return <div className="games-list loading">Loading games...</div>;
  }

  return (
    <div className="games-list">
      <div className="list-header">
        <h2>Active Games</h2>
        <button 
          onClick={fetchActiveGames}
          disabled={loading}
          className="refresh-btn"
        >
          {loading ? 'Refreshing...' : '🔄 Refresh'}
        </button>
      </div>

      {activeGames.length === 0 ? (
        <div className="no-games">
          <p>No active games found. Create one to get started!</p>
        </div>
      ) : (
        <div className="games-grid">
          {activeGames.map((gameId) => (
            <GameCard
              key={gameId}
              gameId={gameId}
              userAccount={account}
              onGameAction={handleGameAction}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default GamesList;