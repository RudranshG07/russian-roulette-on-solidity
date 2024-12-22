const { ethers } = require("hardhat");

async function main() {
  console.log("🏠 Deploying to local Hardhat network...");
  
  // Get accounts
  const [deployer, player1, player2, player3] = await ethers.getSigners();
  console.log(`📝 Deployer: ${deployer.address}`);
  console.log(`🎮 Test Player 1: ${player1.address}`);
  console.log(`🎮 Test Player 2: ${player2.address}`);
  console.log(`🎮 Test Player 3: ${player3.address}`);

  // Deploy contracts
  const RussianRoulette = await ethers.getContractFactory("RussianRoulette");
  const russianRoulette = await RussianRoulette.deploy();
  await russianRoulette.waitForDeployment();
  console.log(`✅ RussianRoulette deployed to: ${await russianRoulette.getAddress()}`);

  const GameFactory = await ethers.getContractFactory("GameFactory");
  const gameFactory = await GameFactory.deploy();
  await gameFactory.waitForDeployment();
  console.log(`✅ GameFactory deployed to: ${await gameFactory.getAddress()}`);

  // Create a sample game for testing
  console.log("\n🎲 Creating sample game for testing...");
  const betAmount = ethers.parseEther("0.1");
  
  try {
    const createTx = await russianRoulette.connect(player1).createGame({ value: betAmount });
    await createTx.wait();
    console.log(`✅ Sample game created by ${player1.address}`);

    // Join game with player2
    const joinTx = await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
    await joinTx.wait();
    console.log(`✅ Player 2 joined the game`);

    const game = await russianRoulette.getGame(0);
    console.log(`🎯 Game status: ${game.playerCount} players, ${ethers.formatEther(game.totalPot)} ETH pot`);
  } catch (error) {
    console.log("ℹ️  Sample game creation failed (expected in some cases)");
  }

  // Update frontend addresses
  const fs = require('fs');
  const path = require('path');
  
  const frontendContractsFile = path.join(__dirname, '..', 'frontend', 'src', 'contracts', 'RussianRoulette.ts');
  if (fs.existsSync(frontendContractsFile)) {
    let content = fs.readFileSync(frontendContractsFile, 'utf8');
    
    const russianRouletteAddress = await russianRoulette.getAddress();
    const gameFactoryAddress = await gameFactory.getAddress();
    
    content = content.replace(
      /export const RUSSIAN_ROULETTE_ADDRESS = ".*";/,
      `export const RUSSIAN_ROULETTE_ADDRESS = "${russianRouletteAddress}";`
    );
    content = content.replace(
      /export const GAME_FACTORY_ADDRESS = ".*";/,
      `export const GAME_FACTORY_ADDRESS = "${gameFactoryAddress}";`
    );
    
    fs.writeFileSync(frontendContractsFile, content);
    console.log(`🔄 Updated frontend contract addresses for local development`);
  }

  console.log("\n🎉 Local deployment completed!");
  console.log("\n📋 Development setup ready:");
  console.log("1. Start the frontend: cd frontend && npm start");
  console.log("2. Connect MetaMask to Hardhat local network (RPC: http://localhost:8545, Chain ID: 1337)");
  console.log("3. Import test accounts using these private keys:");
  
  // Display test account private keys for easy MetaMask import
  const testPrivateKeys = [
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", // Account 0
    "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", // Account 1
    "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a", // Account 2
  ];
  
  testPrivateKeys.forEach((key, index) => {
    console.log(`   Account ${index}: ${key}`);
  });

  console.log("\n4. Start playing Russian Roulette! 🎰");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Local deployment failed:", error);
    process.exit(1);
  });