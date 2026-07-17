import { createConfig, http } from 'wagmi';
import { bsc } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

// BSC public RPC - used for Router V2 reads/writes and ERC-20 balance/allowance calls.
export const wagmiConfig = createConfig({
  chains: [bsc],
  transports: {
    [bsc.id]: http('https://bsc-dataseed.binance.org'),
  },
  connectors: [injected()],
});
