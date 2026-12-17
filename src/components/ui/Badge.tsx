import type { ReactNode } from 'react'

export type TomSemantico = 'neutro' | 'info' | 'sucesso' | 'alerta' | 'perigo'

const ESTILOS: Record<TomSemantico, string> = {
  neutro: 'bg-slate-500/10 text-body ring-slate-500/20',
  info: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300',
  sucesso: 'bg-mint text-mint-text ring-accent/25',
  alerta: 'bg-warn-bg text-warn ring-warn/25',
  perigo: 'bg-risk-bg text-risk ring-risk/25',
}

/** Badge/chip semântico com fundo translúcido. */
export function Badge({ tom = 'neutro', children }: { tom?: TomSemantico; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${ESTILOS[tom]}`}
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
