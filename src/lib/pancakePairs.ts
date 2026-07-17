export interface PoolPair {
  address: string;
  baseSymbol: string;
  quoteSymbol: string;
  baseName: string;
  quoteName: string;
  price: number;
  liquidityUsd: number;
  baseVolume24h: number;
  quoteVolume24h: number;
}

// PancakeSwap public pairs API - live reserves, liquidity and volume for top pools.
export async function fetchTopPairs(): Promise<PoolPair[]> {
  const res = await fetch('https://api.pancakeswap.info/api/v2/pairs');
  if (!res.ok) {
    throw new Error(`PancakeSwap pairs API error: ${res.status}`);
  }
  const json = await res.json();
  if (json && typeof json === 'object' && 'error' in json) {
    const msg = (json as { error?: { message?: string } }).error?.message;
    throw new Error(msg || 'PancakeSwap pairs API returned an error');
  }
  const data = json?.data;
  if (!data || typeof data !== 'object') {
    throw new Error('Unexpected response shape from PancakeSwap pairs API');
  }
  const pairs: PoolPair[] = Object.entries(data as Record<string, Record<string, unknown>>)
    .map(([address, p]) => ({
      address,
      baseSymbol: String(p.base_symbol ?? '?'),
      quoteSymbol: String(p.quote_symbol ?? '?'),
      baseName: String(p.base_name ?? ''),
      quoteName: String(p.quote_name ?? ''),
      price: Number(p.price) || 0,
      liquidityUsd: Number(p.liquidity) || 0,
      baseVolume24h: Number(p.base_volume) || 0,
      quoteVolume24h: Number(p.quote_volume) || 0,
    }))
    .filter((p) => p.liquidityUsd > 0)
    .sort((a, b) => b.liquidityUsd - a.liquidityUsd)
    .slice(0, 60);
  return pairs;
}
