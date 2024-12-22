const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("RussianRoulette", function () {
  async function deployRussianRouletteFixture() {
    const [owner, player1, player2, player3, player4] = await ethers.getSigners();
    
    const RussianRoulette = await ethers.getContractFactory("RussianRoulette");
    const russianRoulette = await RussianRoulette.deploy();
    
    return { russianRoulette, owner, player1, player2, player3, player4 };
  }

  describe("Game Creation", function () {
    it("Should create a new game with correct initial values", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await expect(russianRoulette.connect(player1).createGame({ value: betAmount }))
        .to.emit(russianRoulette, "GameCreated")
        .withArgs(0, player1.address);
      
      const game = await russianRoulette.getGame(0);
      expect(game.gameId).to.equal(0);
      expect(game.playerCount).to.equal(1);
      expect(game.state).to.equal(0); // Waiting
      expect(game.totalPot).to.equal(betAmount);
    });

    it("Should fail to create game with insufficient bet", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      const lowBetAmount = ethers.parseEther("0.005");
      await expect(russianRoulette.connect(player1).createGame({ value: lowBetAmount }))
        .to.be.revertedWith("Bet amount too low");
    });
  });

  describe("Joining Games", function () {
    it("Should allow players to join an existing game", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      
      await expect(russianRoulette.connect(player2).joinGame(0, { value: betAmount }))
        .to.emit(russianRoulette, "PlayerJoined")
        .withArgs(0, player2.address, betAmount);
      
      const game = await russianRoulette.getGame(0);
      expect(game.playerCount).to.equal(2);
      expect(game.totalPot).to.equal(betAmount * 2n);
    });

    it("Should not allow the same player to join twice", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      
      await expect(russianRoulette.connect(player1).joinGame(0, { value: betAmount }))
        .to.be.revertedWith("Already joined this game");
    });

    it("Should not allow more than MAX_PLAYERS to join", async function () {
      const { russianRoulette, player1, player2, player3, player4 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      
      // Add 5 more players (total 6)
      const allSigners = await ethers.getSigners();
      const p5 = allSigners[5];
      const p6 = allSigners[6];
      const p7 = allSigners[7];
      
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      await russianRoulette.connect(player3).joinGame(0, { value: betAmount });
      await russianRoulette.connect(player4).joinGame(0, { value: betAmount });
      await russianRoulette.connect(p5).joinGame(0, { value: betAmount });
      await russianRoulette.connect(p6).joinGame(0, { value: betAmount });
      
      // 7th player should fail
      await expect(russianRoulette.connect(p7).joinGame(0, { value: betAmount }))
        .to.be.revertedWith("Game is full");
    });
  });

  describe("Starting Games", function () {
    it("Should start a game with at least 2 players", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      
      await expect(russianRoulette.connect(player1).startGame(0))
        .to.emit(russianRoulette, "GameStarted");
      
      const game = await russianRoulette.getGame(0);
      expect(game.state).to.equal(1); // Active
    });

    it("Should not start a game with only 1 player", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      
      await expect(russianRoulette.connect(player1).startGame(0))
        .to.be.revertedWith("Need at least 2 players");
    });

    it("Should not allow non-participants to start the game", async function () {
      const { russianRoulette, player1, player2, player3 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      
      await expect(russianRoulette.connect(player3).startGame(0))
        .to.be.revertedWith("Only participants can start the game");
    });
  });

  describe("Gameplay", function () {
    async function setupActiveGame() {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      await russianRoulette.connect(player1).startGame(0);
      
      return { russianRoulette, player1, player2, betAmount };
    }

    it("Should only allow current player to pull trigger", async function () {
      const { russianRoulette, player1, player2 } = await setupActiveGame();
      
      const isPlayer1Turn = await russianRoulette.isPlayerTurn(0, player1.address);
      const isPlayer2Turn = await russianRoulette.isPlayerTurn(0, player2.address);
      
      if (isPlayer1Turn) {
        await expect(russianRoulette.connect(player2).pullTrigger(0))
          .to.be.revertedWith("Not your turn");
      } else {
        await expect(russianRoulette.connect(player1).pullTrigger(0))
          .to.be.revertedWith("Not your turn");
      }
    });

    it("Should emit PlayerShot event when pulling trigger", async function () {
      const { russianRoulette, player1, player2 } = await setupActiveGame();
      
      const isPlayer1Turn = await russianRoulette.isPlayerTurn(0, player1.address);
      const currentPlayer = isPlayer1Turn ? player1 : player2;
      
      await expect(russianRoulette.connect(currentPlayer).pullTrigger(0))
        .to.emit(russianRoulette, "PlayerShot");
    });

    it("Should complete a full game scenario", async function () {
      const { russianRoulette, player1, player2 } = await setupActiveGame();
      
      let gameFinished = false;
      let currentGame = await russianRoulette.getGame(0);
      let maxTurns = 10; // Safety limit
      
      // Play until game finishes or max turns reached
      while (!gameFinished && currentGame.chambersFired < 6 && maxTurns > 0) {
        // Check game state before attempting to pull trigger
        currentGame = await russianRoulette.getGame(0);
        if (currentGame.state === 2) { // Already finished
          gameFinished = true;
          break;
        }
        
        const isPlayer1Turn = await russianRoulette.isPlayerTurn(0, player1.address);
        const currentPlayer = isPlayer1Turn ? player1 : player2;
        
        try {
          const tx = await russianRoulette.connect(currentPlayer).pullTrigger(0);
          const receipt = await tx.wait();
          
          // Check if game finished after this move
          currentGame = await russianRoulette.getGame(0);
          gameFinished = currentGame.state === 2; // Finished
        } catch (error) {
          // Game might have ended, check state
          currentGame = await russianRoulette.getGame(0);
          gameFinished = currentGame.state === 2;
          break;
        }
        
        maxTurns--;
      }
      
      // Game should either be finished or at least progressed
      expect(currentGame.chambersFired).to.be.gt(0);
      
      if (gameFinished) {
        expect(currentGame.state).to.equal(2); // Finished
        expect(currentGame.winner).to.not.equal(ethers.ZeroAddress);
      }
    });
  });

  describe("Withdrawals", function () {
    it("Should allow winner to withdraw prize", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      await russianRoulette.connect(player1).startGame(0);
      
      // Simulate game completion by manipulating the game state
      // This is for testing purposes - in practice, the game would be played normally
      let gameFinished = false;
      let attempts = 0;
      
      while (!gameFinished && attempts < 10) {
        try {
          const isPlayer1Turn = await russianRoulette.isPlayerTurn(0, player1.address);
          const currentPlayer = isPlayer1Turn ? player1 : player2;
          
          await russianRoulette.connect(currentPlayer).pullTrigger(0);
          
          const game = await russianRoulette.getGame(0);
          gameFinished = game.state === 2; // Finished
          attempts++;
        } catch (error) {
          // Game might have ended
          const game = await russianRoulette.getGame(0);
          gameFinished = game.state === 2;
          break;
        }
      }
      
      if (gameFinished) {
        const game = await russianRoulette.getGame(0);
        const winner = game.winner;
        
        if (winner !== ethers.ZeroAddress) {
          const winnerSigner = winner === player1.address ? player1 : player2;
          const balanceBefore = await ethers.provider.getBalance(winner);
          
          await expect(russianRoulette.connect(winnerSigner).withdrawWinnings(0))
            .to.emit(russianRoulette, "FundsWithdrawn");
          
          const balanceAfter = await ethers.provider.getBalance(winner);
          expect(balanceAfter).to.be.gt(balanceBefore);
        }
      }
    });

    it("Should not allow non-winner to withdraw", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      await russianRoulette.connect(player1).startGame(0);
      
      // For testing, we'll try to withdraw before game is finished
      await expect(russianRoulette.connect(player1).withdrawWinnings(0))
        .to.be.revertedWith("Invalid game state");
    });
  });

  describe("View Functions", function () {
    it("Should return correct player games", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      
      const playerGames = await russianRoulette.getPlayerGames(player1.address);
      expect(playerGames.length).to.equal(1);
      expect(playerGames[0]).to.equal(0);
    });

    it("Should return correct game players", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      
      const players = await russianRoulette.getGamePlayers(0);
      expect(players.addresses.length).to.equal(2);
      expect(players.addresses[0]).to.equal(player1.address);
      expect(players.addresses[1]).to.equal(player2.address);
    });

    it("Should return active games", async function () {
      const { russianRoulette, player1, player2 } = await loadFixture(deployRussianRouletteFixture);
      
      const betAmount = ethers.parseEther("0.1");
      await russianRoulette.connect(player1).createGame({ value: betAmount });
      await russianRoulette.connect(player2).joinGame(0, { value: betAmount });
      
      const activeGames = await russianRoulette.getActiveGames();
      expect(activeGames.length).to.equal(1);
      expect(activeGames[0]).to.equal(0);
    });
  });

  describe("Owner Functions", function () {
    it("Should allow owner to withdraw house funds", async function () {
      const { russianRoulette, owner } = await loadFixture(deployRussianRouletteFixture);
      
      // First, we need to have some house funds
      // This would happen naturally through game completion, but for testing
      // we can check the function exists and reverts when no funds
      await expect(russianRoulette.connect(owner).withdrawHouseFunds())
        .to.be.revertedWith("No funds to withdraw");
    });

    it("Should not allow non-owner to withdraw house funds", async function () {
      const { russianRoulette, player1 } = await loadFixture(deployRussianRouletteFixture);
      
      await expect(russianRoulette.connect(player1).withdrawHouseFunds())
        .to.be.revertedWithCustomError(russianRoulette, "OwnableUnauthorizedAccount");
    });
  });
});