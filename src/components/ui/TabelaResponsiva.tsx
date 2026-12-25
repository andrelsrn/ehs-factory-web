import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MoveHorizontal } from 'lucide-react'

interface TabelaResponsivaProps {
  children: ReactNode
  className?: string
}

/**
 * Wrapper para tabelas de dados com `overflow-x-auto` e indicação visual
 * dinâmica (gradiente lateral + aviso discreto) quando há colunas além da largura visível.
 */
export function TabelaResponsiva({ children, className = '' }: TabelaResponsivaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [estadoScroll, setEstadoScroll] = useState({
    esquerda: false,
    direita: false,
  })

  const atualizarEstadoScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    const esquerda = el.scrollLeft > 2
    const direita = maxScroll > 2 && el.scrollLeft < maxScroll - 2
    setEstadoScroll((atual) =>
      atual.esquerda === esquerda && atual.direita === direita ? atual : { esquerda, direita }
    )
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      atualizarEstadoScroll()
    })

    observer.observe(el)
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild)
    }

    window.addEventListener('resize', atualizarEstadoScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', atualizarEstadoScroll)
    }
  }, [atualizarEstadoScroll])

  const temOverflow = estadoScroll.esquerda || estadoScroll.direita

  return (
    <div className="min-w-0">
      {temOverflow && (
        <div className="flex items-center justify-between gap-2 border-b border-line bg-subcard/45 px-4 py-1.5 text-[11px] font-medium text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MoveHorizontal className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span>Deslize para o lado para ver todas as colunas</span>
          </span>
          <span className="shrink-0 font-semibold text-accent tabular-nums">
            {estadoScroll.direita ? 'Mais colunas →' : '← Início'}
          </span>
        </div>
      )}

      <div className="relative min-w-0">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-7 bg-gradient-to-r from-card via-card/80 to-transparent transition-opacity duration-200 ${
            estadoScroll.esquerda ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div
          ref={scrollRef}
          onScroll={atualizarEstadoScroll}
          className={`w-full min-w-0 overflow-x-auto overscroll-x-contain ${className}`}
        >
          {children}
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-gradient-to-l from-card via-card/80 to-transparent transition-opacity duration-200 ${
            estadoScroll.direita ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  )
}
