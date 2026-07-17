// CoinGecko public API - USD reference pricing for BEP-20 tokens by contract address.
export async function fetchUsdPrices(addresses: string[]): Promise<Record<string, number>> {
  if (addresses.length === 0) return {};
  const unique = Array.from(new Set(addresses.map((a) => a.toLowerCase())));
  const url = `https://api.coingecko.com/api/v3/simple/token_price/binance-smart-chain?contract_addresses=${unique.join(',')}&vs_currencies=usd`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`CoinGecko price lookup failed: ${res.status}`);
  }
  const json = await res.json();
  const out: Record<string, number> = {};
  for (const addr of unique) {
    out[addr] = typeof json?.[addr]?.usd === 'number' ? json[addr].usd : 0;
  }
  return out;
}
