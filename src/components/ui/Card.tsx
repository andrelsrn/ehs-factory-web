import { motion } from 'framer-motion'
import type { KeyboardEvent, ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
  className?: string
  /** Cartão de destaque institucional (#0B2545). */
  destaque?: boolean
  /** Ao definir, torna o card interativo (clicável via mouse e teclado). */
  onClick?: () => void
  /** Destaca visualmente o card como filtro ativo (#0B2545 no claro / #38BDF8 no escuro). */
  ativo?: boolean
  /** Rótulo acessível quando o card atua como botão de filtro. */
  ariaLabel?: string
}

/** Selo compacto exibido no canto superior de cards de KPI quando selecionados. */
export function SeloFiltroAtivo({
  destaque = false,
  rotulo = 'Filtrando',
}: {
  destaque?: boolean
  rotulo?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide ${
        destaque
          ? 'border border-sky-300/40 bg-sky-400/20 text-white'
          : 'bg-anchor text-anchor-text'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          destaque ? 'bg-[#38BDF8]' : 'bg-current opacity-85'
        }`}
      />
      {rotulo}
    </span>
  )
}

/** Superfície padrão com hover suave (elevação via framer-motion) e suporte opcional a seleção de filtro. */
export function Card({
  children,
  className = '',
  destaque = false,
  onClick,
  ativo = false,
  ariaLabel,
}: CardProps) {
  const interativo = Boolean(onClick)

  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  const classesSuperficie = destaque
    ? ativo
      ? 'border-accent ring-2 ring-accent/75 ring-offset-2 ring-offset-page shadow-hover'
      : 'border-[var(--featured-border)]'
    : ativo
      ? 'border-anchor bg-card ring-2 ring-anchor/25 shadow-hover'
      : 'border-line bg-card hover:border-line-strong'

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={interativo ? { scale: 0.99 } : undefined}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={destaque ? { background: 'var(--featured-bg)' } : undefined}
      role={interativo ? 'button' : undefined}
      tabIndex={interativo ? 0 : undefined}
      aria-pressed={interativo ? ativo : undefined}
      aria-label={interativo ? ariaLabel : undefined}
      onClick={onClick}
      onKeyDown={interativo ? aoTeclar : undefined}
      className={`rounded-[26px] border shadow-card transition-[box-shadow,border-color,background-color] duration-200 hover:shadow-hover ${
        interativo ? 'cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-accent' : ''
      } ${classesSuperficie} ${className}`}
    >
      {children}
    </motion.div>
  )
}

export function CardHeader({ titulo, subtitulo, extra }: { titulo: string; subtitulo?: string; extra?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-bold tracking-tight text-main">{titulo}</h2>
        {subtitulo && <p className="mt-0.5 text-xs text-muted">{subtitulo}</p>}
      </div>
      {extra}
    </div>
  )
}
