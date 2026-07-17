import { useMemo } from 'react';
import { useAccount, useReadContracts } from 'wagmi';
import { useQuery } from '@tanstack/react-query';
import { formatUnits } from 'viem';
import { Wallet, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/lib/ui/Card';
import { Button } from '@/lib/ui/Button';
import { EmptyState } from '@/lib/ui/EmptyState';
import { CenteredSpinner } from '@/lib/ui/Spinner';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { TOKENS } from '@/lib/tokens';
import { ERC20_ABI } from '@/lib/contracts';
import { fetchUsdPrices } from '@/lib/prices';
import { formatToken, formatUsd } from '@/lib/format';

export function PortfolioList() {
  const { address, isConnected } = useAccount();

  const { data: balanceResults, isLoading: balancesLoading, error: balancesError, refetch: refetchBalances } =
    useReadContracts({
      contracts: TOKENS.map((t) => ({
        address: t.address,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: address ? [address] : undefined,
      })),
      query: { enabled: Boolean(address) },
    });

  const {
    data: prices,
    isLoading: pricesLoading,
    error: pricesError,
    refetch: refetchPrices,
  } = useQuery({
    queryKey: ['token-prices', TOKENS.map((t) => t.address).join(',')],
    queryFn: () => fetchUsdPrices(TOKENS.map((t) => t.address)),
    staleTime: 60_000,
  });

  const rows = useMemo(() => {
    if (!balanceResults) return [];
    return TOKENS.map((t, i) => {
      const raw = balanceResults[i]?.result as bigint | undefined;
      const balance = raw ? Number(formatUnits(raw, t.decimals)) : 0;
      const price = prices?.[t.address.toLowerCase()] ?? 0;
      return { token: t, balance, price, value: balance * price };
    }).filter((r) => r.balance > 0);
  }, [balanceResults, prices]);

  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const isLoading = balancesLoading || pricesLoading;
  const error = balancesError || pricesError;

  if (!isConnected) {
    return (
      <Card>
        <CardContent className="p-6">
          <EmptyState
            icon={<Wallet size={20} />}
            title="Connect your wallet"
            description="Connect a wallet to view your live BEP-20 token balances and USD value."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Total portfolio value</CardTitle>
          <CardDescription>Sum of curated BEP-20 balances priced via CoinGecko.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="skeleton h-9 w-40 rounded-md" />
          ) : (
            <div className="text-h1 tabular-nums">{formatUsd(total)}</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-16">
              <CenteredSpinner label="Loading balances" />
            </div>
          ) : error ? (
            <div className="space-y-3 p-6">
              <Alert variant="destructive">
                <AlertTitle>Couldn't load portfolio</AlertTitle>
                <AlertDescription>{(error as Error).message}</AlertDescription>
              </Alert>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  refetchBalances();
                  refetchPrices();
                }}
              >
                <RefreshCw size={14} /> Retry
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Wallet size={20} />}
                title="No balances found"
                description="This wallet doesn't hold any of the curated tokens tracked by this app."
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((r) => (
                <li key={r.token.address} className="flex items-center gap-4 px-6 py-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-micro font-medium text-muted-foreground">
                    {r.token.symbol.slice(0, 2)}
                  </div>
                  <div className="flex-1">
                    <div className="text-body">{r.token.symbol}</div>
                    <div className="text-micro text-muted-foreground">{r.token.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-small tabular-nums">{formatToken(r.balance)}</div>
                    <div className="font-mono text-micro tabular-nums text-muted-foreground">{formatUsd(r.value)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
