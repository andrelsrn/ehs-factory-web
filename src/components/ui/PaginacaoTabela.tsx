import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Skeleton } from './Skeleton'
import { formatarNumero, pluralizar } from '../../utils/format'

interface PaginacaoTabelaProps {
  carregando: boolean
  paginaAtual: number
  totalPaginas: number
  totalItens: number
  rotuloSingular: string
  rotuloPlural: string
  onMudarPagina: (novaPagina: number) => void
}

/** Rodapé de paginação padronizado para todas as tabelas do Orbis. */
export function PaginacaoTabela({
  carregando,
  paginaAtual,
  totalPaginas,
  totalItens,
  rotuloSingular,
  rotuloPlural,
  onMudarPagina,
}: PaginacaoTabelaProps) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3.5 text-xs text-muted sm:flex-row sm:px-5">
      {carregando ? (
        <Skeleton className="h-4 w-40" />
      ) : (
        <span className="tabular-nums">
          Total de <strong className="font-semibold text-main">{formatarNumero(totalItens)}</strong>{' '}
          {pluralizar(totalItens, rotuloSingular, rotuloPlural, false)}
        </span>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={carregando || paginaAtual <= 0}
          onClick={() => onMudarPagina(Math.max(0, paginaAtual - 1))}
          className="btn-action group inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main hover:border-line-strong disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 group-disabled:translate-x-0" />
          Anterior
        </button>

        {carregando ? (
          <Skeleton className="h-4 w-24" />
        ) : (
          <span className="px-2 font-medium text-body tabular-nums">
            Página <strong className="text-main">{paginaAtual + 1}</strong> de{' '}
            <strong className="text-main">{totalPaginas}</strong>
          </span>
        )}

        <button
          type="button"
          disabled={carregando || paginaAtual + 1 >= totalPaginas}
          onClick={() => onMudarPagina(paginaAtual + 1)}
          className="btn-action group inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main hover:border-line-strong disabled:opacity-50"
        >
          Próxima
          <ChevronRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-disabled:translate-x-0" />
        </button>
      </div>
    </div>
  )
}
