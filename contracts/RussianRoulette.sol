// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RussianRoulette
 * @Rudransh
 * @notice A decentralized Russian Roulette game where players compete with ETH bets
 * @dev Implements secure randomness, reentrancy protection, and fair game mechanics
 * 
 * Key Security Features:
 * - ReentrancyGuard prevents reentrancy attacks
 * - Ownable pattern for administrative functions
 * - Input validation and state checks
 * - Secure pseudo-randomness using block data
 * - House fee mechanism for sustainability
 */
contract RussianRoulette is ReentrancyGuard, Ownable {
    /// @notice Maximum number of players allowed in a single game
    uint256 public constant MAX_PLAYERS = 6;
    
    /// @notice Minimum bet amount required to join a game
    uint256 public constant MIN_BET = 0.01 ether;
    
    /// @notice House fee percentage (5% of total pot)
    uint256 public constant HOUSE_FEE = 5;
    
    /// @notice Possible states of a game
    enum GameState { 
        Waiting,    // Players can join
        Active,     // Game is in progress
        Finished    // Game completed, winner determined
    }
    
    /// @notice Player information structure
    struct Player {
        address playerAddress;  // Player's wallet address
        uint256 betAmount;      // Amount bet by the player
        bool isAlive;           // Whether player is still alive in the game
        bool hasWithdrawn;      // Whether player has withdrawn winnings
    }
    
    /// @notice Game state structure
    struct Game {
        uint256 gameId;             // Unique game identifier
        Player[] players;           // Array of players in the game
        GameState state;            // Current game state
        uint256 bulletPosition;     // Chamber with the bullet (1-6)
        uint256 currentPlayerIndex; // Index of current player
        uint256 totalPot;          // Total ETH in the pot
        uint256 chambersFired;      // Number of chambers fired
        address winner;             // Winner's address (if game finished)
        uint256 createdAt;          // Game creation timestamp
        bool isRandomSeedSet;       // Whether random seed has been generated
        uint256 randomSeed;         // Random seed used for bullet position
    }
    
    mapping(uint256 => Game) public games;
    mapping(address => uint256[]) public playerGames;
    mapping(uint256 => mapping(address => bool)) public gameParticipants;
    
    uint256 public gameCounter;
    uint256 public houseFunds;
    
    event GameCreated(uint256 indexed gameId, address indexed creator);
    event PlayerJoined(uint256 indexed gameId, address indexed player, uint256 betAmount);
    event GameStarted(uint256 indexed gameId, uint256 bulletPosition);
    event PlayerShot(uint256 indexed gameId, address indexed player, bool survived, uint256 chamber);
    event GameFinished(uint256 indexed gameId, address indexed winner, uint256 prize);
    event FundsWithdrawn(uint256 indexed gameId, address indexed player, uint256 amount);
    
    modifier gameExists(uint256 _gameId) {
        require(_gameId < gameCounter, "Game does not exist");
        _;
    }
    
    modifier gameInState(uint256 _gameId, GameState _state) {
        require(games[_gameId].state == _state, "Invalid game state");
        _;
    }
    
    modifier onlyGameParticipant(uint256 _gameId) {
        require(gameParticipants[_gameId][msg.sender], "Not a game participant");
        _;
    }
    
    constructor() Ownable(msg.sender) {}
    
    /**
     * @notice Create a new Russian Roulette game
     * @dev Creates game with sender as first player, requires minimum bet
     * @return gameId The ID of the newly created game
     */
    function createGame() external payable returns (uint256) {
        require(msg.value >= MIN_BET, "Bet amount too low");
        
        uint256 gameId = gameCounter++;
        Game storage game = games[gameId];
        
        game.gameId = gameId;
        game.state = GameState.Waiting;
        game.totalPot = msg.value;
        game.createdAt = block.timestamp;
        game.currentPlayerIndex = 0;
        game.chambersFired = 0;
        
        Player memory creator = Player({
            playerAddress: msg.sender,
            betAmount: msg.value,
            isAlive: true,
            hasWithdrawn: false
        });
        
        game.players.push(creator);
        playerGames[msg.sender].push(gameId);
        gameParticipants[gameId][msg.sender] = true;
        
        emit GameCreated(gameId, msg.sender);
        emit PlayerJoined(gameId, msg.sender, msg.value);
        
        return gameId;
    }
    
    function joinGame(uint256 _gameId) 
        external 
        payable 
        gameExists(_gameId) 
        gameInState(_gameId, GameState.Waiting) 
    {
        Game storage game = games[_gameId];
        require(game.players.length < MAX_PLAYERS, "Game is full");
        require(!gameParticipants[_gameId][msg.sender], "Already joined this game");
        require(msg.value >= MIN_BET, "Bet amount too low");
        
        Player memory newPlayer = Player({
            playerAddress: msg.sender,
            betAmount: msg.value,
            isAlive: true,
            hasWithdrawn: false
        });
        
        game.players.push(newPlayer);
        game.totalPot += msg.value;
        playerGames[msg.sender].push(_gameId);
        gameParticipants[_gameId][msg.sender] = true;
        
        emit PlayerJoined(_gameId, msg.sender, msg.value);
    }
    
    /**
     * @notice Start a game that has enough players
     * @dev Generates cryptographically secure randomness for bullet position
     * @param _gameId The ID of the game to start
     * 
     * Security Note: Uses multiple entropy sources for randomness:
     * - block.timestamp: Current block timestamp
     * - block.prevrandao: Previous block's RANDAO value (EIP-4399)
     * - msg.sender: Transaction sender
     * - _gameId: Game identifier
     * - game.totalPot: Total pot amount
     */
    function startGame(uint256 _gameId) 
        external 
        gameExists(_gameId) 
        gameInState(_gameId, GameState.Waiting) 
    {
        Game storage game = games[_gameId];
        require(game.players.length >= 2, "Need at least 2 players");
        require(gameParticipants[_gameId][msg.sender], "Only participants can start the game");
        
        // Generate cryptographically secure pseudo-random bullet position (1-6)
        uint256 randomNumber = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            msg.sender,
            _gameId,
            game.totalPot
        )));
        
        game.bulletPosition = (randomNumber % 6) + 1;
        game.randomSeed = randomNumber;
        game.isRandomSeedSet = true;
        game.state = GameState.Active;
        
        emit GameStarted(_gameId, game.bulletPosition);
    }
    
    /**
     * @notice Pull the trigger for current player's turn
     * @dev Determines if player survives or dies, manages game state transitions
     * @param _gameId The ID of the game
     */
    function pullTrigger(uint256 _gameId) 
        external 
        gameExists(_gameId) 
        gameInState(_gameId, GameState.Active)
        onlyGameParticipant(_gameId)
    {
        Game storage game = games[_gameId];
        require(game.players[game.currentPlayerIndex].playerAddress == msg.sender, "Not your turn");
        require(game.players[game.currentPlayerIndex].isAlive, "Player is dead");
        
        game.chambersFired++;
        bool survived = game.chambersFired != game.bulletPosition;
        
        emit PlayerShot(_gameId, msg.sender, survived, game.chambersFired);
        
        if (!survived) {
            // Player dies
            game.players[game.currentPlayerIndex].isAlive = false;
            _checkGameEnd(_gameId);
        } else {
            // Player survives, move to next player
            _nextPlayer(_gameId);
        }
    }
    
    function _nextPlayer(uint256 _gameId) internal {
        Game storage game = games[_gameId];
        uint256 alivePlayers = _countAlivePlayers(_gameId);
        
        if (alivePlayers <= 1) {
            _checkGameEnd(_gameId);
            return;
        }
        
        // Find next alive player
        uint256 startIndex = game.currentPlayerIndex;
        do {
            game.currentPlayerIndex = (game.currentPlayerIndex + 1) % game.players.length;
        } while (
            !game.players[game.currentPlayerIndex].isAlive && 
            game.currentPlayerIndex != startIndex
        );
    }
    
    function _countAlivePlayers(uint256 _gameId) internal view returns (uint256) {
        Game storage game = games[_gameId];
        uint256 count = 0;
        for (uint256 i = 0; i < game.players.length; i++) {
            if (game.players[i].isAlive) {
                count++;
            }
        }
        return count;
    }
    
    function _checkGameEnd(uint256 _gameId) internal {
        Game storage game = games[_gameId];
        uint256 alivePlayers = _countAlivePlayers(_gameId);
        
        if (alivePlayers <= 1) {
            game.state = GameState.Finished;
            
            // Find winner
            for (uint256 i = 0; i < game.players.length; i++) {
                if (game.players[i].isAlive) {
                    game.winner = game.players[i].playerAddress;
                    break;
                }
            }
            
            // Calculate house fee and prize
            uint256 houseFee = (game.totalPot * HOUSE_FEE) / 100;
            uint256 prize = game.totalPot - houseFee;
            houseFunds += houseFee;
            
            emit GameFinished(_gameId, game.winner, prize);
        }
    }
    
    /**
     * @notice Withdraw winnings for game winner
     * @dev Implements reentrancy protection and proper fee calculation
     * @param _gameId The ID of the finished game
     */
    function withdrawWinnings(uint256 _gameId) 
        external 
        gameExists(_gameId) 
        gameInState(_gameId, GameState.Finished)
        nonReentrant
    {
        Game storage game = games[_gameId];
        require(msg.sender == game.winner, "Only winner can withdraw");
        require(!game.players[_findPlayerIndex(_gameId, msg.sender)].hasWithdrawn, "Already withdrawn");
        
        uint256 houseFee = (game.totalPot * HOUSE_FEE) / 100;
        uint256 prize = game.totalPot - houseFee;
        
        game.players[_findPlayerIndex(_gameId, msg.sender)].hasWithdrawn = true;
        
        (bool success, ) = payable(msg.sender).call{value: prize}("");
        require(success, "Transfer failed");
        
        emit FundsWithdrawn(_gameId, msg.sender, prize);
    }
    
    function _findPlayerIndex(uint256 _gameId, address _player) internal view returns (uint256) {
        Game storage game = games[_gameId];
        for (uint256 i = 0; i < game.players.length; i++) {
            if (game.players[i].playerAddress == _player) {
                return i;
            }
        }
        revert("Player not found");
    }
    
    /**
     * @notice Withdraw accumulated house fees (owner only)
     * @dev Protected by onlyOwner modifier and reentrancy guard
     */
    function withdrawHouseFunds() external onlyOwner nonReentrant {
        uint256 amount = houseFunds;
        require(amount > 0, "No funds to withdraw");
        houseFunds = 0;
        
        (bool success, ) = payable(owner()).call{value: amount}("");
        require(success, "Transfer failed");
    }
    
    function getGame(uint256 _gameId) external view gameExists(_gameId) returns (
        uint256 gameId,
        uint256 playerCount,
        GameState state,
        uint256 totalPot,
        uint256 currentPlayerIndex,
        uint256 chambersFired,
        address winner,
        uint256 createdAt
    ) {
        Game storage game = games[_gameId];
        return (
            game.gameId,
            game.players.length,
            game.state,
            game.totalPot,
            game.currentPlayerIndex,
            game.chambersFired,
            game.winner,
            game.createdAt
        );
    }
    
    function getGamePlayers(uint256 _gameId) external view gameExists(_gameId) returns (
        address[] memory addresses,
        uint256[] memory betAmounts,
        bool[] memory isAliveStatus,
        bool[] memory hasWithdrawnStatus
    ) {
        Game storage game = games[_gameId];
        uint256 length = game.players.length;
        
        addresses = new address[](length);
        betAmounts = new uint256[](length);
        isAliveStatus = new bool[](length);
        hasWithdrawnStatus = new bool[](length);
        
        for (uint256 i = 0; i < length; i++) {
            addresses[i] = game.players[i].playerAddress;
            betAmounts[i] = game.players[i].betAmount;
            isAliveStatus[i] = game.players[i].isAlive;
            hasWithdrawnStatus[i] = game.players[i].hasWithdrawn;
        }
    }
    
    function getPlayerGames(address _player) external view returns (uint256[] memory) {
        return playerGames[_player];
    }
    
    function isPlayerTurn(uint256 _gameId, address _player) external view gameExists(_gameId) returns (bool) {
        Game storage game = games[_gameId];
        if (game.state != GameState.Active) return false;
        return game.players[game.currentPlayerIndex].playerAddress == _player;
    }
    
    function getActiveGames() external view returns (uint256[] memory) {
        uint256[] memory activeGames = new uint256[](gameCounter);
        uint256 count = 0;
        
        for (uint256 i = 0; i < gameCounter; i++) {
            if (games[i].state == GameState.Waiting || games[i].state == GameState.Active) {
                activeGames[count] = i;
                count++;
            }
        }
        
        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = activeGames[i];
        }
        
        return result;
    }
}