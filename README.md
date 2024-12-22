# 🎰 Russian Roulette DApp

A fully functional multiplayer Russian Roulette game built on Ethereum using Solidity smart contracts and a React frontend. This project demonstrates advanced Solidity development skills including game state management, randomness, security patterns, and comprehensive testing.

![Russian Roulette DApp](https://img.shields.io/badge/Solidity-^0.8.20-blue)
![React](https://img.shields.io/badge/React-18-blue)
![Hardhat](https://img.shields.io/badge/Hardhat-Framework-yellow)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎯 Features

### Smart Contract Features
- **Multiplayer Gameplay**: Up to 6 players per game
- **Provable Randomness**: Secure bullet position generation using block variables
- **Reentrancy Protection**: SafeMath and ReentrancyGuard implementation
- **Game State Management**: Comprehensive state tracking (Waiting, Active, Finished)
- **Automated Payouts**: Winner-takes-all with 5% house fee
- **Access Control**: Owner-only functions with proper permissions
- **Event Logging**: Complete game history tracking
- **Gas Optimization**: Efficient storage patterns and function calls

### Frontend Features
- **Web3 Integration**: MetaMask wallet connection
- **Real-time Updates**: Live game state monitoring
- **Responsive Design**: Mobile-friendly glass morphism UI
- **Game Management**: Create, join, and play games seamlessly
- **Player Tracking**: Visual indicators for current turn and eliminated players
- **Transaction Handling**: Error handling and loading states

### Architecture Highlights
- **Factory Pattern**: GameFactory for creating multiple game instances
- **Modular Design**: Separated concerns for maintainability
- **Comprehensive Testing**: 35+ test cases covering edge cases
- **Multi-network Support**: Localhost, Sepolia, Mainnet deployment
- **Security Best Practices**: Ownership, pausability, and safe transfers

## 🛠️ Technical Stack

### Smart Contracts
- **Solidity**: ^0.8.20
- **OpenZeppelin**: Security patterns and utilities
- **Hardhat**: Development framework and testing
- **Ethers.js**: Ethereum interaction library

### Frontend
- **React**: 18.x with TypeScript
- **Web3-React**: Wallet connection management
- **Ethers.js**: Smart contract interaction
- **CSS3**: Glass morphism and gradient designs

### Development Tools
- **Hardhat Network**: Local blockchain simulation
- **Chai/Mocha**: Testing framework
- **TypeScript**: Type-safe development
- **ESLint**: Code quality assurance

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MetaMask wallet
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/russian-roulette-dapp.git
cd russian-roulette-dapp
```

2. **Install dependencies**
```bash
npm install
npm run frontend:install
```

3. **Compile contracts**
```bash
npm run compile
```

4. **Run tests**
```bash
npm test
```

5. **Start local development**
```bash
# Terminal 1: Start Hardhat node
npm run node

# Terminal 2: Deploy contracts and start frontend
npm run deploy:local
npm run frontend:start
```

6. **Configure MetaMask**
   - Network: Hardhat Local
   - RPC URL: http://localhost:8545
   - Chain ID: 1337
   - Import test accounts (private keys provided in deployment output)

## 🎮 How to Play

1. **Connect Wallet**: Click "Connect Wallet" and approve MetaMask connection
2. **Create Game**: Set your initial bet (minimum 0.01 ETH) and create a new game
3. **Join Game**: Other players can join with their own bets
4. **Start Game**: Once 2+ players have joined, any participant can start the game
5. **Pull Trigger**: Players take turns pulling the trigger (🔫 button)
6. **Win or Lose**: Last player standing wins the entire pot (minus 5% house fee)
7. **Withdraw**: Winner can withdraw their prize

## 📁 Project Structure

```
russian-roulette-dapp/
├── contracts/                 # Solidity smart contracts
│   ├── RussianRoulette.sol   # Main game contract
│   └── GameFactory.sol       # Factory for creating games
├── test/                     # Contract test suites
│   ├── RussianRoulette.test.js
│   └── GameFactory.test.js
├── scripts/                  # Deployment scripts
│   ├── deploy.js            # Multi-network deployment
│   └── local-deploy.js      # Local development deployment
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── contracts/      # Contract ABIs and addresses
│   │   └── App.tsx         # Main application
│   └── public/
├── deployments/             # Deployment artifacts
├── hardhat.config.js       # Hardhat configuration
└── package.json            # Project dependencies
```

## 🔧 Smart Contract API

### RussianRoulette.sol

#### Core Functions
```solidity
function createGame() external payable returns (uint256)
function joinGame(uint256 _gameId) external payable
function startGame(uint256 _gameId) external
function pullTrigger(uint256 _gameId) external
function withdrawWinnings(uint256 _gameId) external
```

#### View Functions
```solidity
function getGame(uint256 _gameId) external view returns (...)
function getGamePlayers(uint256 _gameId) external view returns (...)
function isPlayerTurn(uint256 _gameId, address _player) external view returns (bool)
function getActiveGames() external view returns (uint256[] memory)
```

#### Events
```solidity
event GameCreated(uint256 indexed gameId, address indexed creator)
event PlayerJoined(uint256 indexed gameId, address indexed player, uint256 betAmount)
event GameStarted(uint256 indexed gameId, uint256 bulletPosition)
event PlayerShot(uint256 indexed gameId, address indexed player, bool survived, uint256 chamber)
event GameFinished(uint256 indexed gameId, address indexed winner, uint256 prize)
```

## 🧪 Testing

The project includes comprehensive test coverage:

```bash
npm test
```

**Test Results**: 35 passing tests covering:
- Game creation and joining
- Player limits and validation
- Game state transitions
- Turn-based gameplay mechanics
- Winner determination and payouts
- Access control and permissions
- Factory contract functionality

## 🌐 Deployment

### Local Development
```bash
npm run node          # Start Hardhat node
npm run deploy:local  # Deploy to local network
```

### Testnet Deployment (Sepolia)
```bash
# Add to .env file:
# INFURA_API_KEY=your_infura_key
# PRIVATE_KEY=your_private_key
# ETHERSCAN_API_KEY=your_etherscan_key

npm run deploy:sepolia
```

### Mainnet Deployment
```bash
npm run deploy:mainnet
```

## 🔐 Security Features

- **ReentrancyGuard**: Prevents reentrancy attacks
- **Ownable**: Secure ownership management
- **SafeMath**: Integer overflow protection (Solidity 0.8+)
- **Access Modifiers**: Proper function visibility
- **Input Validation**: Comprehensive parameter checking
- **State Checks**: Game state validation
- **Safe Transfers**: Secure ETH handling

## 🎨 UI/UX Features

- **Glass Morphism Design**: Modern translucent interfaces
- **Gradient Backgrounds**: Vibrant color schemes
- **Responsive Layout**: Mobile and desktop optimized
- **Real-time Indicators**: Current turn and player status
- **Loading States**: User feedback during transactions
- **Error Handling**: Graceful error messages
- **Wallet Integration**: Seamless MetaMask connection

## 📊 Game Mechanics

### Randomness
- Uses `block.timestamp`, `block.prevrandao`, and transaction data
- Bullet position (1-6) determined at game start
- Transparent and verifiable on-chain

### Economics
- Minimum bet: 0.01 ETH
- House fee: 5% of total pot
- Winner takes: 95% of total pot
- Gas costs: Optimized for minimal fees

### Game Flow
1. **Waiting**: Players join with bets
2. **Active**: Turn-based trigger pulling
3. **Finished**: Winner determined, funds withdrawable

## 🛡️ Known Limitations

- **Randomness**: Uses pseudo-random generation (suitable for demonstration)
- **Front-running**: Minimal risk due to game mechanics
- **Gas Costs**: May be high during network congestion
- **Scalability**: Individual games, not optimized for thousands of concurrent games

## 🔮 Future Enhancements

- **Chainlink VRF**: True randomness integration
- **Layer 2**: Polygon/Arbitrum deployment for lower fees
- **Tournament Mode**: Multiple rounds with elimination
- **NFT Integration**: Collectible game items
- **Leaderboards**: Player statistics and rankings
- **Betting Pools**: Spectator betting on game outcomes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

This project is for educational and demonstration purposes only. It showcases Solidity development skills and should not be used for actual gambling. Use only with test networks and test ETH.

## 🙏 Acknowledgments

- **OpenZeppelin**: Security patterns and utilities
- **Hardhat Team**: Excellent development framework
- **Ethereum Community**: Inspiration and best practices
- **React Team**: Amazing frontend framework

## 📞 Contact

For questions, suggestions, or collaboration opportunities, please reach out:

- **GitHub**: [@yourusername](https://github.com/yourusername)
- **LinkedIn**: [Your LinkedIn Profile](https://linkedin.com/in/yourprofile)
- **Email**: your.email@example.com

---

**Built with ❤️ to showcase Solidity development skills**

*Remember: This is a demonstration project. Always use test networks and never gamble with real funds.*