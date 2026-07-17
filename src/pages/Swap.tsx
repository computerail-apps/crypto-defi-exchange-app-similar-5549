import { SwapCard } from '@/components/SwapCard';

export function SwapPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="text-h1">Swap</h1>
        <p className="text-body text-muted-foreground">
          Trade tokens instantly through PancakeSwap's live Router V2 contract on BNB Chain.
        </p>
      </div>
      <SwapCard />
    </div>
  );
}
