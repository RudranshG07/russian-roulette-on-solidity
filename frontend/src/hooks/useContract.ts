import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import { RUSSIAN_ROULETTE_ABI, GAME_FACTORY_ABI, RUSSIAN_ROULETTE_ADDRESS, GAME_FACTORY_ADDRESS } from '../contracts/RussianRoulette';

export const useRussianRouletteContract = () => {
  const { signer, isConnected } = useWeb3();
  const [contract, setContract] = useState<ethers.Contract | null>(null);

  useEffect(() => {
    if (signer && isConnected && RUSSIAN_ROULETTE_ADDRESS) {
      const contractInstance = new ethers.Contract(RUSSIAN_ROULETTE_ADDRESS, RUSSIAN_ROULETTE_ABI, signer);
      setContract(contractInstance);
    } else {
      setContract(null);
    }
  }, [signer, isConnected]);

  return contract;
};

export const useGameFactoryContract = () => {
  const { signer, isConnected } = useWeb3();
  const [contract, setContract] = useState<ethers.Contract | null>(null);

  useEffect(() => {
    if (signer && isConnected && GAME_FACTORY_ADDRESS) {
      const contractInstance = new ethers.Contract(GAME_FACTORY_ADDRESS, GAME_FACTORY_ABI, signer);
      setContract(contractInstance);
    } else {
      setContract(null);
    }
  }, [signer, isConnected]);

  return contract;
};

export const useContract = (address: string, abi: any[]) => {
  const { signer, isConnected } = useWeb3();
  const [contract, setContract] = useState<ethers.Contract | null>(null);

  useEffect(() => {
    if (signer && isConnected && address && address !== "0x0000000000000000000000000000000000000000") {
      const contractInstance = new ethers.Contract(address, abi, signer);
      setContract(contractInstance);
    } else {
      setContract(null);
    }
  }, [signer, isConnected, address, abi]);

  return contract;
};