const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("GameFactory", function () {
  async function deployGameFactoryFixture() {
    const [owner, creator1, creator2, user1] = await ethers.getSigners();
    
    const GameFactory = await ethers.getContractFactory("GameFactory");
    const gameFactory = await GameFactory.deploy();
    
    return { gameFactory, owner, creator1, creator2, user1 };
  }

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      expect(await gameFactory.owner()).to.equal(owner.address);
    });

    it("Should authorize the deployer as creator", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      expect(await gameFactory.authorizedCreators(owner.address)).to.be.true;
    });

    it("Should set correct initial values", async function () {
      const { gameFactory } = await loadFixture(deployGameFactoryFixture);
      expect(await gameFactory.gameCreationFee()).to.equal(ethers.parseEther("0.001"));
      expect(await gameFactory.maxGamesPerUser()).to.equal(10);
      expect(await gameFactory.totalGamesCreated()).to.equal(0);
    });
  });

  describe("Authorization", function () {
    it("Should allow owner to authorize creators", async function () {
      const { gameFactory, owner, creator1 } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.connect(owner).authorizeCreator(creator1.address))
        .to.emit(gameFactory, "CreatorAuthorized")
        .withArgs(creator1.address);
      
      expect(await gameFactory.authorizedCreators(creator1.address)).to.be.true;
    });

    it("Should allow owner to revoke creators", async function () {
      const { gameFactory, owner, creator1 } = await loadFixture(deployGameFactoryFixture);
      
      await gameFactory.connect(owner).authorizeCreator(creator1.address);
      
      await expect(gameFactory.connect(owner).revokeCreator(creator1.address))
        .to.emit(gameFactory, "CreatorRevoked")
        .withArgs(creator1.address);
      
      expect(await gameFactory.authorizedCreators(creator1.address)).to.be.false;
    });

    it("Should not allow non-owner to authorize creators", async function () {
      const { gameFactory, creator1, creator2 } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.connect(creator1).authorizeCreator(creator2.address))
        .to.be.revertedWithCustomError(gameFactory, "OwnableUnauthorizedAccount");
    });
  });

  describe("Game Creation", function () {
    it("Should allow authorized creator to create game", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      await expect(gameFactory.connect(owner).createGame({ value: creationFee }))
        .to.emit(gameFactory, "GameCreated");
      
      expect(await gameFactory.totalGamesCreated()).to.equal(1);
    });

    it("Should fail if creation fee is insufficient", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const lowFee = ethers.parseEther("0.0005");
      
      await expect(gameFactory.connect(owner).createGame({ value: lowFee }))
        .to.be.revertedWith("Insufficient game creation fee");
    });

    it("Should not allow unauthorized user to create game", async function () {
      const { gameFactory, user1 } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      await expect(gameFactory.connect(user1).createGame({ value: creationFee }))
        .to.be.revertedWith("Not authorized to create games");
    });

    it("Should enforce max games per user limit", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      // Set max games to 2 for testing
      await gameFactory.connect(owner).setMaxGamesPerUser(2);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      // Create 2 games
      await gameFactory.connect(owner).createGame({ value: creationFee });
      await gameFactory.connect(owner).createGame({ value: creationFee });
      
      // Third game should fail
      await expect(gameFactory.connect(owner).createGame({ value: creationFee }))
        .to.be.revertedWith("Max games per user reached");
    });

    it("Should create game with correct ownership transfer", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      const tx = await gameFactory.connect(owner).createGame({ value: creationFee });
      const receipt = await tx.wait();
      
      // Get the game address from the event
      const gameCreatedEvent = receipt.logs.find(
        log => log.fragment && log.fragment.name === "GameCreated"
      );
      
      expect(gameCreatedEvent).to.not.be.undefined;
      
      const gameAddress = gameCreatedEvent.args[0];
      const RussianRoulette = await ethers.getContractFactory("RussianRoulette");
      const gameContract = RussianRoulette.attach(gameAddress);
      
      expect(await gameContract.owner()).to.equal(owner.address);
    });
  });

  describe("Configuration", function () {
    it("Should allow owner to update game creation fee", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const newFee = ethers.parseEther("0.002");
      
      await expect(gameFactory.connect(owner).setGameCreationFee(newFee))
        .to.emit(gameFactory, "GameCreationFeeUpdated")
        .withArgs(newFee);
      
      expect(await gameFactory.gameCreationFee()).to.equal(newFee);
    });

    it("Should allow owner to update max games per user", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const newMax = 5;
      await gameFactory.connect(owner).setMaxGamesPerUser(newMax);
      
      expect(await gameFactory.maxGamesPerUser()).to.equal(newMax);
    });

    it("Should not allow non-owner to update configuration", async function () {
      const { gameFactory, user1 } = await loadFixture(deployGameFactoryFixture);
      
      const newFee = ethers.parseEther("0.002");
      
      await expect(gameFactory.connect(user1).setGameCreationFee(newFee))
        .to.be.revertedWithCustomError(gameFactory, "OwnableUnauthorizedAccount");
    });
  });

  describe("Pause Functionality", function () {
    it("Should allow owner to pause and unpause", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      await gameFactory.connect(owner).pause();
      expect(await gameFactory.paused()).to.be.true;
      
      await gameFactory.connect(owner).unpause();
      expect(await gameFactory.paused()).to.be.false;
    });

    it("Should prevent game creation when paused", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      await gameFactory.connect(owner).pause();
      
      const creationFee = await gameFactory.gameCreationFee();
      
      await expect(gameFactory.connect(owner).createGame({ value: creationFee }))
        .to.be.revertedWithCustomError(gameFactory, "EnforcedPause");
    });

    it("Should not allow non-owner to pause", async function () {
      const { gameFactory, user1 } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.connect(user1).pause())
        .to.be.revertedWithCustomError(gameFactory, "OwnableUnauthorizedAccount");
    });
  });

  describe("Fee Withdrawal", function () {
    it("Should allow owner to withdraw accumulated fees", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      // Create a game to accumulate fees
      await gameFactory.connect(owner).createGame({ value: creationFee });
      
      const balanceBefore = await ethers.provider.getBalance(owner.address);
      
      const tx = await gameFactory.connect(owner).withdrawFees();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      
      const balanceAfter = await ethers.provider.getBalance(owner.address);
      
      // Should receive the creation fee minus gas costs
      expect(balanceAfter).to.be.gt(balanceBefore + creationFee - gasUsed - ethers.parseEther("0.01"));
    });

    it("Should fail if no fees to withdraw", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.connect(owner).withdrawFees())
        .to.be.revertedWith("No fees to withdraw");
    });

    it("Should not allow non-owner to withdraw fees", async function () {
      const { gameFactory, user1 } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.connect(user1).withdrawFees())
        .to.be.revertedWithCustomError(gameFactory, "OwnableUnauthorizedAccount");
    });
  });

  describe("View Functions", function () {
    it("Should return deployed games", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      await gameFactory.connect(owner).createGame({ value: creationFee });
      await gameFactory.connect(owner).createGame({ value: creationFee });
      
      const deployedGames = await gameFactory.getDeployedGames();
      expect(deployedGames.length).to.equal(2);
    });

    it("Should return user games", async function () {
      const { gameFactory, owner, creator1 } = await loadFixture(deployGameFactoryFixture);
      
      await gameFactory.connect(owner).authorizeCreator(creator1.address);
      
      const creationFee = await gameFactory.gameCreationFee();
      
      await gameFactory.connect(owner).createGame({ value: creationFee });
      await gameFactory.connect(creator1).createGame({ value: creationFee });
      
      const ownerGames = await gameFactory.getUserGames(owner.address);
      const creator1Games = await gameFactory.getUserGames(creator1.address);
      
      expect(ownerGames.length).to.equal(1);
      expect(creator1Games.length).to.equal(1);
    });

    it("Should return correct game count", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      expect(await gameFactory.getGameCount()).to.equal(0);
      
      const creationFee = await gameFactory.gameCreationFee();
      await gameFactory.connect(owner).createGame({ value: creationFee });
      
      expect(await gameFactory.getGameCount()).to.equal(1);
    });

    it("Should return game info", async function () {
      const { gameFactory, owner } = await loadFixture(deployGameFactoryFixture);
      
      const creationFee = await gameFactory.gameCreationFee();
      await gameFactory.connect(owner).createGame({ value: creationFee });
      
      const gameInfo = await gameFactory.getGameInfo(0);
      expect(gameInfo.gameOwner).to.equal(owner.address);
      expect(gameInfo.gameAddress).to.not.equal(ethers.ZeroAddress);
    });

    it("Should revert for invalid game index", async function () {
      const { gameFactory } = await loadFixture(deployGameFactoryFixture);
      
      await expect(gameFactory.getGameInfo(0))
        .to.be.revertedWith("Game index out of bounds");
    });
  });
});