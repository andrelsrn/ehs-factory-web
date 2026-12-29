import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckSquare,
  ExternalLink,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  User,
  X,
} from 'lucide-react'
import type { Kaizen } from '../../services/api'
import { Badge } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import {
  CATEGORIA_KAIZEN_LABEL,
  CATEGORIA_KAIZEN_TOM,
  STATUS_KAIZEN_LABEL,
  STATUS_KAIZEN_TOM,
} from '../../utils/kaizens'
import { formatarDataHoraBr } from '../../utils/acidentes'
import { calcularReducaoReba, formatarNumero } from '../../utils/format'

interface DrawerDetalhesKaizenProps {
  kaizen: Kaizen | null
  onFechar: () => void
  onAvaliar: (kaizen: Kaizen) => void
}

export function DrawerDetalhesKaizen({ kaizen, onFechar, onAvaliar }: DrawerDetalhesKaizenProps) {
  useEffect(() => {
    if (!kaizen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [kaizen, onFechar])

  const temErgonomia =
    kaizen !== null &&
    kaizen.categoria === 'ERGONOMICS' &&
    (kaizen.pontuacaoErgonomicaAntes !== null || kaizen.pontuacaoErgonomicaDepois !== null)

  const reba = kaizen
    ? calcularReducaoReba(kaizen.pontuacaoErgonomicaAntes, kaizen.pontuacaoErgonomicaDepois)
    : null

  const temImagens = kaizen !== null && Boolean(kaizen.urlImagemAntes || kaizen.urlImagemDepois)

  return (
    <AnimatePresence>
      {kaizen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-drawer-kaizen"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onFechar}
            className="fixed inset-0 bg-[#061326]/60 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={Lightbulb} cor="emerald" />
                <div>
                  <h2 id="titulo-drawer-kaizen" className="text-lg font-bold tracking-tight text-main">
                    Detalhes do Kaizen
                  </h2>
                  <p className="text-xs text-muted">Melhoria contínua de segurança e ergonomia</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onFechar}
                aria-label="Fechar detalhes"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Corpo */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge tom={CATEGORIA_KAIZEN_TOM[kaizen.categoria]}>
                    {CATEGORIA_KAIZEN_LABEL[kaizen.categoria]}
                  </Badge>
                  <Badge tom={STATUS_KAIZEN_TOM[kaizen.status]}>
                    {STATUS_KAIZEN_LABEL[kaizen.status]}
                  </Badge>
                </div>
                <h3 className="text-lg font-bold text-main">{kaizen.titulo}</h3>
              </div>

              {/* Metadados */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-subcard p-3">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Autor</p>
                    <p className="mt-0.5 truncate text-xs font-bold text-main">{kaizen.nomeAutor}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-subcard p-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Setor</p>
                    <p className="mt-0.5 truncate text-xs font-bold text-main">{kaizen.nomeSetor}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-subcard p-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Registrado em</p>
                    <p className="mt-0.5 text-xs font-bold text-main tabular-nums">
                      {formatarDataHoraBr(kaizen.criadoEm)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Impacto Ergonômico */}
              {temErgonomia && reba && (
                <div className="rounded-2xl border border-line bg-subcard p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Avaliação de Risco Ergonômico (REBA)
                    </p>
                    {reba.reducao !== null && (
                      <Badge tom={reba.piora ? 'perigo' : reba.melhora ? 'sucesso' : 'neutro'}>
                        {reba.piora ? (
                          <TrendingUp className="mr-1 h-3 w-3" />
                        ) : reba.melhora ? (
                          <TrendingDown className="mr-1 h-3 w-3" />
                        ) : null}
                        {reba.deltaRotulo} REBA{reba.piora ? ' · Piora' : ''}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-4 tabular-nums">
                    <div>
                      <span className="text-xs text-muted">Antes</span>
                      <p className="text-xl font-bold text-main">
                        {kaizen.pontuacaoErgonomicaAntes !== null
                          ? `${formatarNumero(kaizen.pontuacaoErgonomicaAntes)} pts`
                          : '—'}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted" />
                    <div>
                      <span className="text-xs text-muted">Depois</span>
                      <p
                        className={`text-xl font-bold ${
                          reba.piora ? 'text-risk' : reba.melhora ? 'text-success' : 'text-main'
                        }`}
                      >
                        {kaizen.pontuacaoErgonomicaDepois !== null
                          ? `${formatarNumero(kaizen.pontuacaoErgonomicaDepois)} pts`
                          : 'Aguardando avaliação'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Problema vs. Solução */}
              <div className="space-y-3">
                <div className="rounded-2xl border border-line bg-card p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Problema / Condição Identificada
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-body">
                    {kaizen.descricaoProblema}
                  </p>
                </div>

                <div className="rounded-2xl border border-success/25 bg-mint p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-mint-text">
                    Solução Proposta / Implementada
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-main">
                    {kaizen.solucaoImplementada}
                  </p>
                </div>
              </div>

              {/* Evidências fotográficas Antes / Depois */}
              {temImagens && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {kaizen.urlImagemAntes && (
                    <div className="overflow-hidden rounded-2xl border border-line bg-subcard p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wide text-muted">Antes</span>
                        <a
                          href={kaizen.urlImagemAntes}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                        >
                          Abrir <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <img
                        src={kaizen.urlImagemAntes}
                        alt={`Antes — ${kaizen.titulo}`}
                        className="h-36 w-full rounded-xl object-cover"
                      />
                    </div>
                  )}

                  {kaizen.urlImagemDepois && (
                    <div className="overflow-hidden rounded-2xl border border-line bg-subcard p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wide text-success">Depois</span>
                        <a
                          href={kaizen.urlImagemDepois}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                        >
                          Abrir <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <img
                        src={kaizen.urlImagemDepois}
                        alt={`Depois — ${kaizen.titulo}`}
                        className="h-36 w-full rounded-xl object-cover"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Rodapé */}
            <div className="flex items-center gap-3 border-t border-line px-6 py-4">
              <button
                type="button"
                onClick={() => onAvaliar(kaizen)}
                className="btn-action group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95"
              >
                <CheckSquare className="h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
                Avaliar / Atualizar
              </button>
              <button
                type="button"
                onClick={onFechar}
                className="btn-action flex-1 rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong"
              >
                Fechar
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
