import type { TooltipContentProps } from 'recharts'

/** Tooltip escuro com bordas arredondadas, para uso em `<Tooltip content={...} />`. */
export function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-xs text-zinc-100 shadow-lg">
      {label !== undefined && label !== '' && <p className="mb-1 font-semibold">{String(label)}</p>}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 font-mono tabular-nums">
          <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.fill ?? p.color }} />
          <span className="font-sans text-zinc-400">{p.name}:</span>
          <span className="font-semibold">{String(p.value)}</span>
        </p>
      ))}
    </div>
  )
}
