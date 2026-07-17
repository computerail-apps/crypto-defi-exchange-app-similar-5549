import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Droplets, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/lib/ui/Card';
import { Button } from '@/lib/ui/Button';
import { Badge } from '@/lib/ui/Badge';
import { EmptyState } from '@/lib/ui/EmptyState';
import { CenteredSpinner } from '@/lib/ui/Spinner';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { fetchTopPairs, PoolPair } from '@/lib/pancakePairs';
import { formatCompactUsd, formatToken } from '@/lib/format';

type SortKey = 'liquidityUsd' | 'baseVolume24h' | 'price';

export function PoolsTable() {
  const [sortKey, setSortKey] = useState<SortKey>('liquidityUsd');
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['pancake-pairs'],
    queryFn: fetchTopPairs,
    staleTime: 60_000,
  });

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data].sort((a, b) => b[sortKey] - a[sortKey]);
  }, [data, sortKey]);

  function SortButton({ k, label }: { k: SortKey; label: string }) {
    return (
      <button
        type="button"
        onClick={() => setSortKey(k)}
        className={
          'inline-flex items-center gap-1 text-small transition-colors duration-150 hover:text-foreground ' +
          (sortKey === k ? 'text-foreground' : 'text-muted-foreground')
        }
      >
        {label}
        <ArrowUpDown size={12} />
      </button>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="py-16">
            <CenteredSpinner label="Loading pools" />
          </div>
        ) : error ? (
          <div className="space-y-3 p-6">
            <Alert variant="destructive">
              <AlertTitle>Couldn't load pools</AlertTitle>
              <AlertDescription>{(error as Error).message}</AlertDescription>
            </Alert>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              <RefreshCw size={14} /> Retry
            </Button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Droplets size={20} />}
              title="No pools available"
              description="PancakeSwap's pairs API returned no data right now. Try again shortly."
              action={
                <Button size="sm" onClick={() => refetch()}>
                  <RefreshCw size={14} /> Refresh
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="px-6 py-3 text-small text-muted-foreground">Pair</th>
                  <th className="px-6 py-3">
                    <SortButton k="price" label="Price" />
                  </th>
                  <th className="px-6 py-3">
                    <SortButton k="liquidityUsd" label="Liquidity" />
                  </th>
                  <th className="px-6 py-3">
                    <SortButton k="baseVolume24h" label="24h Volume (base)" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sorted.slice(0, 40).map((p) => (
                  <PoolRow key={p.address} pair={p} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!isLoading && !error && (
          <div className="flex items-center justify-between border-t border-border px-6 py-3">
            <span className="text-micro text-muted-foreground">Source: PancakeSwap public pairs API</span>
            <Button size="sm" variant="ghost" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PoolRow({ pair }: { pair: PoolPair }) {
  const trend: 'success' | 'warning' = pair.liquidityUsd > 1_000_000 ? 'success' : 'warning';
  return (
    <tr>
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          <span className="text-body font-medium">
            {pair.baseSymbol}/{pair.quoteSymbol}
          </span>
          <Badge variant={trend}>{trend === 'success' ? 'Deep' : 'Thin'}</Badge>
        </div>
      </td>
      <td className="px-6 py-3 font-mono text-small tabular-nums">{formatToken(pair.price)}</td>
      <td className="px-6 py-3 font-mono text-small tabular-nums">{formatCompactUsd(pair.liquidityUsd)}</td>
      <td className="px-6 py-3 font-mono text-small tabular-nums">{formatToken(pair.baseVolume24h)}</td>
    </tr>
  );
}
