// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./RussianRoulette.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title GameFactory
 * @Rudransh
 * @notice Factory contract for creating and managing Russian Roulette games
 * @dev Implements factory pattern with access control and pausability
 * 
 * Features:
 * - Creates new game instances
 * - Access control for game creators
 * - Pausable functionality for emergency stops
 * - Fee collection mechanism
 * - User game limits for responsible gaming
 */
contract GameFactory is Ownable, Pausable {
    /// @notice Array of all deployed game contracts
    RussianRoulette[] public deployedGames;
    
    /// @notice Mapping of user addresses to their created games
    mapping(address => RussianRoulette[]) public userGames;
    
    /// @notice Mapping of authorized game creators
    mapping(address => bool) public authorizedCreators;
    
    /// @notice Fee required to create a new game
    uint256 public gameCreationFee = 0.001 ether;
    
    /// @notice Maximum number of games a user can create
    uint256 public maxGamesPerUser = 10;
    
    /// @notice Total number of games created through this factory
    uint256 public totalGamesCreated;
    
    event GameCreated(address indexed gameContract, address indexed creator, uint256 gameIndex);
    event CreatorAuthorized(address indexed creator);
    event CreatorRevoked(address indexed creator);
    event GameCreationFeeUpdated(uint256 newFee);
    
    modifier onlyAuthorizedOrOwner() {
        require(authorizedCreators[msg.sender] || msg.sender == owner(), "Not authorized to create games");
        _;
    }
    
    constructor() Ownable(msg.sender) {
        authorizedCreators[msg.sender] = true;
    }
    
    /**
     * @notice Create a new Russian Roulette game instance
     * @dev Deploys new contract and transfers ownership to creator
     * @return address The address of the newly created game contract
     */
    function createGame() external payable whenNotPaused onlyAuthorizedOrOwner returns (address) {
        require(msg.value >= gameCreationFee, "Insufficient game creation fee");
        require(userGames[msg.sender].length < maxGamesPerUser, "Max games per user reached");
        
        RussianRoulette newGame = new RussianRoulette();
        newGame.transferOwnership(msg.sender);
        
        deployedGames.push(newGame);
        userGames[msg.sender].push(newGame);
        totalGamesCreated++;
        
        emit GameCreated(address(newGame), msg.sender, deployedGames.length - 1);
        
        return address(newGame);
    }
    
    /**
     * @notice Authorize an address to create games
     * @param _creator The address to authorize
     */
    function authorizeCreator(address _creator) external onlyOwner {
        authorizedCreators[_creator] = true;
        emit CreatorAuthorized(_creator);
    }
    
    function revokeCreator(address _creator) external onlyOwner {
        authorizedCreators[_creator] = false;
        emit CreatorRevoked(_creator);
    }
    
    function setGameCreationFee(uint256 _fee) external onlyOwner {
        gameCreationFee = _fee;
        emit GameCreationFeeUpdated(_fee);
    }
    
    function setMaxGamesPerUser(uint256 _maxGames) external onlyOwner {
        maxGamesPerUser = _maxGames;
    }
    
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @notice Withdraw collected creation fees (owner only)
     * @dev Uses low-level call for gas efficiency and security
     */
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Transfer failed");
    }
    
    function getDeployedGames() external view returns (RussianRoulette[] memory) {
        return deployedGames;
    }
    
    function getUserGames(address _user) external view returns (RussianRoulette[] memory) {
        return userGames[_user];
    }
    
    function getGameCount() external view returns (uint256) {
        return deployedGames.length;
    }
    
    function getGameInfo(uint256 _index) external view returns (
        address gameAddress,
        address gameOwner,
        uint256 balance
    ) {
        require(_index < deployedGames.length, "Game index out of bounds");
        
        RussianRoulette game = deployedGames[_index];
        return (
            address(game),
            game.owner(),
            address(game).balance
        );
    }
}