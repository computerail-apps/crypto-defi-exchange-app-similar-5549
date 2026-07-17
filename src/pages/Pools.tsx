import { PoolsTable } from '@/components/PoolsTable';

export function PoolsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-h1">Top pools</h1>
        <p className="text-body text-muted-foreground">
          Live liquidity pools sourced from PancakeSwap's public pairs API, ranked by TVL.
        </p>
      </div>
      <PoolsTable />
    </div>
  );
}
