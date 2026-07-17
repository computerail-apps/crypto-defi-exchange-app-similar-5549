import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { Button } from '@/lib/ui/Button';
import { Wallet, LogOut } from 'lucide-react';

function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <Button variant="ghost" size="sm" onClick={() => disconnect()} aria-label="Disconnect wallet">
        <LogOut size={16} />
        <span className="font-mono text-small">{shortAddr(address)}</span>
      </Button>
    );
  }

  const connector = connectors[0];

  return (
    <Button
      size="sm"
      onClick={() => connector && connect({ connector })}
      disabled={!connector || isPending}
    >
      <Wallet size={16} />
      {isPending ? 'Connecting...' : 'Connect wallet'}
    </Button>
  );
}
