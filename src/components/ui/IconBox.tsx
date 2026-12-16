import type { ComponentType } from 'react'

export type CorIcone = 'emerald' | 'amber' | 'sky' | 'red' | 'slate'

const FUNDOS: Record<CorIcone, string> = {
  emerald: 'bg-emerald-500/10 text-emerald-600',
  amber: 'bg-amber-500/10 text-amber-600',
  sky: 'bg-sky-500/10 text-sky-600',
  red: 'bg-red-500/10 text-red-600',
  slate: 'bg-slate-500/10 text-slate-600',
}

/** Ícone dentro de container com fundo colorido suave. */
export function IconBox({
  icon: Icone,
  cor = 'slate',
}: {
  icon: ComponentType<{ className?: string }>
  cor?: CorIcone
}) {
  return (
    <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${FUNDOS[cor]}`}>
      <Icone className="h-5 w-5" />
    </span>
  )
}
