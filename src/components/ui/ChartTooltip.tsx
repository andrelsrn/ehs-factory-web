import type { TooltipContentProps } from 'recharts'

/** Paleta de gráficos de alto contraste. */
export const PALETA_GRAFICOS = ['#0F172A', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444'] as const

/** Tooltip escuro com bordas arredondadas, para uso em `<Tooltip content={...} />`. */
export function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 shadow-lg">
      {label !== undefined && label !== '' && <p className="mb-1 font-semibold">{String(label)}</p>}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 tabular-nums">
          <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.fill ?? p.color }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="font-semibold">{String(p.value)}</span>
        </p>
      ))}
    </div>
  )
}
