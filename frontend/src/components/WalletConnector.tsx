import React from 'react';
import { useWeb3 } from '../contexts/Web3Context';

const WalletConnector: React.FC = () => {
  const { account, balance, chainId, isConnected, connectWallet, disconnectWallet } = useWeb3();

  const getNetworkName = (chainId: number | null) => {
    switch (chainId) {
      case 1:
        return 'Mainnet';
      case 3:
        return 'Ropsten';
      case 4:
        return 'Rinkeby';
      case 5:
        return 'Goerli';
      case 42:
        return 'Kovan';
      case 1337:
      case 31337:
        return 'Hardhat Local';
      default:
        return 'Unknown Network';
    }
  };

  return (
    <div className="wallet-connector">
      {!isConnected ? (
        <button 
          onClick={connectWallet}
          className="connect-btn"
        >
          Connect Wallet
        </button>
      ) : (
        <div className="wallet-info">
          <div className="wallet-details">
            <div className="account">
              <strong>Account:</strong> {account?.slice(0, 6)}...{account?.slice(-4)}
            </div>
            <div className="balance">
              <strong>Balance:</strong> {parseFloat(balance).toFixed(4)} ETH
            </div>
            <div className="network">
              <strong>Network:</strong> {getNetworkName(chainId)}
            </div>
          </div>
          <button 
            onClick={disconnectWallet}
            className="disconnect-btn"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
};

export default WalletConnector;