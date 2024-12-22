const { ethers } = require("hardhat");

async function main() {
  console.log("🎯 Deploying Russian Roulette DApp contracts...");
  
  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log(`📝 Deploying with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await deployer.getBalance())} ETH`);

  // Deploy RussianRoulette contract
  console.log("\n🎲 Deploying RussianRoulette contract...");
  const RussianRoulette = await ethers.getContractFactory("RussianRoulette");
  const russianRoulette = await RussianRoulette.deploy();
  await russianRoulette.waitForDeployment();
  console.log(`✅ RussianRoulette deployed to: ${await russianRoulette.getAddress()}`);

  // Deploy GameFactory contract
  console.log("\n🏭 Deploying GameFactory contract...");
  const GameFactory = await ethers.getContractFactory("GameFactory");
  const gameFactory = await GameFactory.deploy();
  await gameFactory.waitForDeployment();
  console.log(`✅ GameFactory deployed to: ${await gameFactory.getAddress()}`);

  // Verify deployment
  console.log("\n🔍 Verifying deployments...");
  
  // Check RussianRoulette
  const minBet = await russianRoulette.MIN_BET();
  const maxPlayers = await russianRoulette.MAX_PLAYERS();
  console.log(`🎲 RussianRoulette - Min Bet: ${ethers.formatEther(minBet)} ETH, Max Players: ${maxPlayers}`);
  
  // Check GameFactory
  const creationFee = await gameFactory.gameCreationFee();
  const maxGamesPerUser = await gameFactory.maxGamesPerUser();
  console.log(`🏭 GameFactory - Creation Fee: ${ethers.formatEther(creationFee)} ETH, Max Games per User: ${maxGamesPerUser}`);

  // Save deployment info
  const russianRouletteAddress = await russianRoulette.getAddress();
  const gameFactoryAddress = await gameFactory.getAddress();
  
  const deploymentInfo = {
    network: hre.network.name,
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      RussianRoulette: {
        address: russianRouletteAddress,
        minBet: ethers.formatEther(minBet),
        maxPlayers: maxPlayers.toString()
      },
      GameFactory: {
        address: gameFactoryAddress,
        creationFee: ethers.formatEther(creationFee),
        maxGamesPerUser: maxGamesPerUser.toString()
      }
    }
  };

  console.log("\n📄 Deployment Summary:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Save to file
  const fs = require('fs');
  const path = require('path');
  
  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }
  
  const deploymentFile = path.join(deploymentsDir, `${hre.network.name}-deployment.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Deployment info saved to: ${deploymentFile}`);

  // Update frontend contract addresses
  const frontendContractsFile = path.join(__dirname, '..', 'frontend', 'src', 'contracts', 'RussianRoulette.ts');
  if (fs.existsSync(frontendContractsFile)) {
    let content = fs.readFileSync(frontendContractsFile, 'utf8');
    
    // Update contract addresses
    content = content.replace(
      /export const RUSSIAN_ROULETTE_ADDRESS = ".*";/,
      `export const RUSSIAN_ROULETTE_ADDRESS = "${russianRouletteAddress}";`
    );
    content = content.replace(
      /export const GAME_FACTORY_ADDRESS = ".*";/,
      `export const GAME_FACTORY_ADDRESS = "${gameFactoryAddress}";`
    );
    
    fs.writeFileSync(frontendContractsFile, content);
    console.log(`🔄 Updated frontend contract addresses`);
  }

  console.log("\n🎉 Deployment completed successfully!");
  console.log("\n📋 Next steps:");
  console.log("1. Fund your wallet with test ETH");
  console.log("2. Update the frontend contract addresses if needed");
  console.log("3. Start the frontend: cd frontend && npm start");
  console.log("4. Connect your wallet and create/join games!");
  
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n🔍 Contract verification:");
    console.log(`npx hardhat verify --network ${hre.network.name} ${russianRouletteAddress}`);
    console.log(`npx hardhat verify --network ${hre.network.name} ${gameFactoryAddress}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });