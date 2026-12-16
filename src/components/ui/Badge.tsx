import type { ReactNode } from 'react'

export type TomSemantico = 'neutro' | 'info' | 'sucesso' | 'alerta' | 'perigo'

const ESTILOS: Record<TomSemantico, string> = {
  neutro: 'bg-slate-500/10 text-slate-700 ring-slate-500/20',
  info: 'bg-sky-500/10 text-sky-700 ring-sky-500/20',
  sucesso: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20',
  alerta: 'bg-amber-500/10 text-amber-700 ring-amber-500/25',
  perigo: 'bg-red-500/10 text-red-700 ring-red-500/20',
}

/** Badge semântico com fundo translúcido. */
export function Badge({ tom = 'neutro', children }: { tom?: TomSemantico; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${ESTILOS[tom]}`}
    >
      {children}
    </span>
  )
}

/** Nível de risco do setor (grauRisco 1–4) */
export function BadgeRisco({ grau }: { grau: number }) {
  const tom: TomSemantico = grau >= 4 ? 'perigo' : grau === 3 ? 'alerta' : grau === 2 ? 'info' : 'sucesso'
  const rotulo = grau >= 4 ? 'Risco crítico' : grau === 3 ? 'Risco alto' : grau === 2 ? 'Risco médio' : 'Risco baixo'
  return <Badge tom={tom}>{rotulo}</Badge>
}
