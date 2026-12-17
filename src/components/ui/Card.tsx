import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  /** Cartão de destaque (verde sutil no escuro, Finance Green no claro). */
  destaque?: boolean
}

/** Superfície padrão com hover suave (elevação via framer-motion). */
export function Card({ children, className = '', destaque = false }: CardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={destaque ? { background: 'var(--featured-bg)' } : undefined}
      className={`rounded-[26px] border shadow-card transition-[box-shadow,border-color,background-color] duration-200 hover:shadow-hover ${
        destaque ? 'border-[var(--featured-border)]' : 'border-line bg-card hover:border-line-strong'
      } ${className}`}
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
