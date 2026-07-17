import { PortfolioList } from '@/components/PortfolioList';

export function PortfolioPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-h1">Portfolio</h1>
        <p className="text-body text-muted-foreground">
          Your live on-chain token balances and USD value on BNB Chain.
        </p>
      </div>
      <PortfolioList />
    </div>
  );
}
