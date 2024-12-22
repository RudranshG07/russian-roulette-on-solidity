export const RUSSIAN_ROULETTE_ABI = [
  "function createGame() external payable returns (uint256)",
  "function joinGame(uint256 _gameId) external payable",
  "function startGame(uint256 _gameId) external",
  "function pullTrigger(uint256 _gameId) external",
  "function withdrawWinnings(uint256 _gameId) external",
  "function getGame(uint256 _gameId) external view returns (uint256 gameId, uint256 playerCount, uint8 state, uint256 totalPot, uint256 currentPlayerIndex, uint256 chambersFired, address winner, uint256 createdAt)",
  "function getGamePlayers(uint256 _gameId) external view returns (address[] memory addresses, uint256[] memory betAmounts, bool[] memory isAliveStatus, bool[] memory hasWithdrawnStatus)",
  "function getPlayerGames(address _player) external view returns (uint256[] memory)",
  "function isPlayerTurn(uint256 _gameId, address _player) external view returns (bool)",
  "function getActiveGames() external view returns (uint256[] memory)",
  "function gameCounter() external view returns (uint256)",
  "function MIN_BET() external view returns (uint256)",
  "function MAX_PLAYERS() external view returns (uint256)",
  "event GameCreated(uint256 indexed gameId, address indexed creator)",
  "event PlayerJoined(uint256 indexed gameId, address indexed player, uint256 betAmount)",
  "event GameStarted(uint256 indexed gameId, uint256 bulletPosition)",
  "event PlayerShot(uint256 indexed gameId, address indexed player, bool survived, uint256 chamber)",
  "event GameFinished(uint256 indexed gameId, address indexed winner, uint256 prize)",
  "event FundsWithdrawn(uint256 indexed gameId, address indexed player, uint256 amount)"
];

export const GAME_FACTORY_ABI = [
  "function createGame() external payable returns (address)",
  "function authorizeCreator(address _creator) external",
  "function revokeCreator(address _creator) external",
  "function setGameCreationFee(uint256 _fee) external",
  "function setMaxGamesPerUser(uint256 _maxGames) external",
  "function pause() external",
  "function unpause() external",
  "function withdrawFees() external",
  "function getDeployedGames() external view returns (address[] memory)",
  "function getUserGames(address _user) external view returns (address[] memory)",
  "function getGameCount() external view returns (uint256)",
  "function getGameInfo(uint256 _index) external view returns (address gameAddress, address gameOwner, uint256 balance)",
  "function gameCreationFee() external view returns (uint256)",
  "function maxGamesPerUser() external view returns (uint256)",
  "function totalGamesCreated() external view returns (uint256)",
  "function authorizedCreators(address) external view returns (bool)",
  "function paused() external view returns (bool)",
  "event GameCreated(address indexed gameContract, address indexed creator, uint256 gameIndex)",
  "event CreatorAuthorized(address indexed creator)",
  "event CreatorRevoked(address indexed creator)",
  "event GameCreationFeeUpdated(uint256 newFee)"
];

// Contract addresses - update these when deployed
export const RUSSIAN_ROULETTE_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
export const GAME_FACTORY_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

// Game states
export enum GameState {
  Waiting = 0,
  Active = 1,
  Finished = 2
}

export interface Player {
  playerAddress: string;
  betAmount: string;
  isAlive: boolean;
  hasWithdrawn: boolean;
}

export interface Game {
  gameId: number;
  playerCount: number;
  state: GameState;
  totalPot: string;
  currentPlayerIndex: number;
  chambersFired: number;
  winner: string;
  createdAt: number;
  players: Player[];
}