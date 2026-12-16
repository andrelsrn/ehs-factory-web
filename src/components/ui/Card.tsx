import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

/** Superfície padrão: branco, borda fina, sombra suave, cantos arredondados. */
export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-xl border border-slate-200/80 bg-white shadow-sm ${className}`}>{children}</div>
  )
}

export function CardHeader({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-sm font-semibold tracking-tight text-slate-800">{titulo}</h2>
      {subtitulo && <p className="mt-0.5 text-xs text-slate-500">{subtitulo}</p>}
    </div>
  )
}
