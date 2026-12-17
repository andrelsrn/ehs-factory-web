import type { ComponentType } from 'react'

export type CorIcone = 'emerald' | 'amber' | 'sky' | 'red' | 'slate'

const FUNDOS: Record<CorIcone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-500',
  amber: 'bg-amber-500/15 text-amber-500',
  sky: 'bg-sky-500/15 text-sky-500',
  red: 'bg-rose-500/15 text-rose-500',
  slate: 'bg-slate-500/15 text-slate-500',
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
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${FUNDOS[cor]}`}>
      <Icone className="h-[18px] w-[18px]" />
    </span>
  )
}
