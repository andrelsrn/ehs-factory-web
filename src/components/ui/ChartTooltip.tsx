import type { TooltipContentProps } from 'recharts'

/** Tooltip escuro com alto contraste em ambos os temas, para uso em `<Tooltip content={...} />`. */
export function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#F1F5F9] shadow-xl">
      {label !== undefined && label !== '' && <p className="mb-1 font-semibold text-[#F1F5F9]">{String(label)}</p>}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 font-mono tabular-nums">
          <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.fill ?? p.color }} />
          <span className="font-sans text-[#94A3B8]">{p.name}:</span>
          <span className="font-semibold text-[#F1F5F9]">{String(p.value)}</span>
        </p>
      ))}
    </div>
  )
}
