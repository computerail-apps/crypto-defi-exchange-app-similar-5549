import { useEffect, useMemo, useState } from 'react';
import { useAccount, useReadContract, useWriteContract, usePublicClient } from 'wagmi';
import { parseUnits, formatUnits } from 'viem';
import { ArrowDown, Settings2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/lib/ui/Card';
import { Button } from '@/lib/ui/Button';
import { Input } from '@/lib/ui/Input';
import { Badge } from '@/lib/ui/Badge';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { TokenSelect } from '@/components/TokenSelect';
import { TOKENS, WBNB, Token } from '@/lib/tokens';
import { ROUTER_ABI, ROUTER_ADDRESS, ERC20_ABI } from '@/lib/contracts';
import { formatToken } from '@/lib/format';

const SLIPPAGE_BPS = 50; // 0.5%

export function SwapCard() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [tokenIn, setTokenIn] = useState<Token>(WBNB);
  const [tokenOut, setTokenOut] = useState<Token>(TOKENS[1]);
  const [amountIn, setAmountIn] = useState('');
  const [amountsOut, setAmountsOut] = useState<bigint | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [step, setStep] = useState<'idle' | 'approving' | 'swapping'>('idle');

  const path = useMemo(() => [tokenIn.address, tokenOut.address], [tokenIn, tokenOut]);

  const parsedAmountIn = useMemo(() => {
    if (!amountIn || Number(amountIn) <= 0) return null;
    try {
      return parseUnits(amountIn, tokenIn.decimals);
    } catch {
      return null;
    }
  }, [amountIn, tokenIn.decimals]);

  useEffect(() => {
    let active = true;
    async function run() {
      setQuoteError(null);
      setAmountsOut(null);
      if (!parsedAmountIn || !publicClient) return;
      setQuoting(true);
      try {
        const res = await publicClient.readContract({
          address: ROUTER_ADDRESS,
          abi: ROUTER_ABI,
          functionName: 'getAmountsOut',
          args: [parsedAmountIn, path],
        });
        if (!active) return;
        const amounts = res as readonly bigint[];
        setAmountsOut(amounts[amounts.length - 1]);
      } catch (err) {
        if (!active) return;
        setQuoteError(err instanceof Error ? err.message : 'Failed to fetch quote from Router V2');
      } finally {
        if (active) setQuoting(false);
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [parsedAmountIn, path, publicClient]);

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: tokenIn.address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address ? [address, ROUTER_ADDRESS] : undefined,
    query: { enabled: Boolean(address) },
  });

  const receiveAmount = amountsOut ? formatUnits(amountsOut, tokenOut.decimals) : '';
  const needsApproval = Boolean(
    parsedAmountIn && allowance !== undefined && (allowance as bigint) < parsedAmountIn
  );

  async function handleSwap() {
    if (!address || !parsedAmountIn || amountsOut === null || !publicClient) return;
    setTxError(null);
    setTxHash(null);
    try {
      if (needsApproval) {
        setStep('approving');
        const approveHash = await writeContractAsync({
          address: tokenIn.address,
          abi: ERC20_ABI,
          functionName: 'approve',
          args: [ROUTER_ADDRESS, parsedAmountIn],
        });
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
        await refetchAllowance();
      }
      setStep('swapping');
      const minOut = (amountsOut * BigInt(10000 - SLIPPAGE_BPS)) / BigInt(10000);
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 10);
      const hash = await writeContractAsync({
        address: ROUTER_ADDRESS,
        abi: ROUTER_ABI,
        functionName: 'swapExactTokensForTokens',
        args: [parsedAmountIn, minOut, path, address, deadline],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      setTxHash(hash);
      setAmountIn('');
      setAmountsOut(null);
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Swap transaction failed');
    } finally {
      setStep('idle');
    }
  }

  const rate =
    amountsOut && parsedAmountIn
      ? Number(formatUnits(amountsOut, tokenOut.decimals)) / Number(formatUnits(parsedAmountIn, tokenIn.decimals))
      : null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Swap</CardTitle>
        <Badge variant="outline">
          <Settings2 size={12} className="mr-1" />
          {SLIPPAGE_BPS / 100}% slippage
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-small text-muted-foreground">You pay</label>
          <div className="flex gap-2">
            <Input
              inputMode="decimal"
              placeholder="0.0"
              value={amountIn}
              onChange={(e) => setAmountIn(e.target.value.replace(/[^0-9.]/g, ''))}
              className="font-mono tabular-nums"
            />
            <TokenSelect label="You pay token" value={tokenIn} exclude={tokenOut} onChange={setTokenIn} />
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Flip tokens"
            onClick={() => {
              setTokenIn(tokenOut);
              setTokenOut(tokenIn);
              setAmountIn('');
              setAmountsOut(null);
            }}
          >
            <ArrowDown size={16} />
          </Button>
        </div>

        <div className="space-y-2">
          <label className="text-small text-muted-foreground">You receive</label>
          <div className="flex gap-2">
            <Input
              readOnly
              placeholder="0.0"
              value={receiveAmount ? formatToken(Number(receiveAmount)) : ''}
              className="font-mono tabular-nums"
            />
            <TokenSelect label="You receive token" value={tokenOut} exclude={tokenIn} onChange={setTokenOut} />
          </div>
        </div>

        {quoting && (
          <p className="flex items-center gap-2 text-small text-muted-foreground">
            <Loader2 size={14} className="animate-spin" /> Fetching live quote from Router V2...
          </p>
        )}

        {rate !== null && !quoting && (
          <p className="text-small tabular-nums text-muted-foreground">
            1 {tokenIn.symbol} &#8776; {formatToken(rate)} {tokenOut.symbol}
          </p>
        )}

        {quoteError && (
          <Alert variant="destructive">
            <AlertTitle>Quote unavailable</AlertTitle>
            <AlertDescription>{quoteError}</AlertDescription>
          </Alert>
        )}

        {txError && (
          <Alert variant="destructive">
            <AlertTitle>Transaction failed</AlertTitle>
            <AlertDescription>{txError}</AlertDescription>
          </Alert>
        )}

        {txHash && (
          <Alert variant="success">
            <AlertTitle>Swap confirmed</AlertTitle>
            <AlertDescription className="break-all font-mono text-micro">{txHash}</AlertDescription>
          </Alert>
        )}

        {!isConnected ? (
          <Button className="w-full" disabled>
            Connect wallet to swap
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={!parsedAmountIn || amountsOut === null || step !== 'idle' || quoting}
            onClick={handleSwap}
          >
            {step === 'approving' && <Loader2 size={16} className="animate-spin" />}
            {step === 'swapping' && <Loader2 size={16} className="animate-spin" />}
            {step === 'approving'
              ? 'Approving...'
              : step === 'swapping'
              ? 'Swapping...'
              : needsApproval
              ? `Approve ${tokenIn.symbol}`
              : 'Swap'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
