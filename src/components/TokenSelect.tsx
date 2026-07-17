import { Token, TOKENS } from '@/lib/tokens';

interface Props {
  value: Token;
  onChange: (t: Token) => void;
  exclude?: Token;
  label: string;
}

export function TokenSelect({ value, onChange, exclude, label }: Props) {
  return (
    <select
      aria-label={label}
      className="h-10 rounded-md border border-border bg-surface px-3 text-body text-foreground outline-none transition-colors duration-150 focus:border-primary"
      value={value.address}
      onChange={(e) => {
        const t = TOKENS.find((tok) => tok.address === e.target.value);
        if (t) onChange(t);
      }}
    >
      {TOKENS.filter((t) => !exclude || t.address !== exclude.address).map((t) => (
        <option key={t.address} value={t.address}>
          {t.symbol}
        </option>
      ))}
    </select>
  );
}
