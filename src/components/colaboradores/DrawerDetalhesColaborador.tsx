import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Briefcase, Building2, Calendar, Clock, FileHeart, Hash, Pencil, RefreshCw, User, X } from 'lucide-react'
import { getColaboradorPorId, getErrorMessage } from '../../services/api'
import type { Colaborador, StatusColaborador } from '../../services/api'
import { useAuth } from '../../contexts/auth'
import { Badge } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import { Skeleton } from '../ui/Skeleton'
import { TimelineColaborador } from './TimelineColaborador'
import {
  STATUS_COLABORADOR_LABEL,
  STATUS_COLABORADOR_TOM,
  formatarDataBr,
  formatarTurno,
} from '../../utils/colaboradores'
import { formatarDias } from '../../utils/format'

interface DrawerDetalhesColaboradorProps {
  colaboradorId: string | null
  statusEfetivo?: StatusColaborador
  onFechar: () => void
  /** Quando ausente, a ficha abre em modo somente leitura (sem botão Editar). */
  onEditar?: (colaborador: Colaborador) => void
}

export function DrawerDetalhesColaborador({
  colaboradorId,
  statusEfetivo,
  onFechar,
  onEditar,
}: DrawerDetalhesColaboradorProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [abaFicha, setAbaFicha] = useState<'HISTORICO' | 'CADASTRO'>('HISTORICO')
  const [colaborador, setColaborador] = useState<Colaborador | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async (id: string) => {
    setCarregando(true)
    setErro(null)
    try {
      setColaborador(await getColaboradorPorId(id))
    } catch (e) {
      setErro(getErrorMessage(e))
      setColaborador(null)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    if (!colaboradorId) return
    setAbaFicha('HISTORICO')
    void carregar(colaboradorId)
  }, [colaboradorId, carregar])

  useEffect(() => {
    if (!colaboradorId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [colaboradorId, onFechar])

  return (
    <AnimatePresence>
      {colaboradorId && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-drawer-colaborador"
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
                <IconBox icon={User} cor="sky" />
                <div>
                  <h2 id="titulo-drawer-colaborador" className="text-lg font-bold tracking-tight text-main">
                    Detalhes do Colaborador
                  </h2>
                  <p className="text-xs text-muted">Informações cadastrais e tempo de casa</p>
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

            {/* Conteúdo */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {carregando && (
                <div className="space-y-4">
                  <Skeleton className="h-20 w-full rounded-2xl" />
                  <Skeleton className="h-14 w-full rounded-2xl" />
                  <Skeleton className="h-14 w-full rounded-2xl" />
                  <Skeleton className="h-14 w-full rounded-2xl" />
                </div>
              )}

              {!carregando && erro && (
                <div className="rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm text-risk">
                  <p className="font-semibold">{erro}</p>
                  <button
                    type="button"
                    onClick={() => void carregar(colaboradorId)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Tentar novamente
                  </button>
                </div>
              )}

              {!carregando && !erro && colaborador && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-line bg-subcard p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-bold text-main">{colaborador.nomeCompleto}</p>
                        <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-muted tabular-nums">
                          <Hash className="h-3.5 w-3.5" />
                          {colaborador.matricula ?? 'Sem matrícula'} · {colaborador.nomeSetor}
                        </p>
                      </div>
                      <Badge tom={STATUS_COLABORADOR_TOM[statusEfetivo ?? colaborador.status]}>
                        {STATUS_COLABORADOR_LABEL[statusEfetivo ?? colaborador.status]}
                      </Badge>
                    </div>
                  </div>

                  {/* Abas da ficha: Histórico (padrão) | Dados Cadastrais */}
                  <div
                    role="tablist"
                    aria-label="Seções da ficha do colaborador"
                    className="inline-flex w-full items-center gap-1 rounded-full border border-line bg-subcard p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={abaFicha === 'HISTORICO'}
                      onClick={() => setAbaFicha('HISTORICO')}
                      className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        abaFicha === 'HISTORICO' ? 'bg-anchor text-anchor-text' : 'text-body hover:text-main'
                      }`}
                    >
                      Histórico
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={abaFicha === 'CADASTRO'}
                      onClick={() => setAbaFicha('CADASTRO')}
                      className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        abaFicha === 'CADASTRO' ? 'bg-anchor text-anchor-text' : 'text-body hover:text-main'
                      }`}
                    >
                      Dados Cadastrais
                    </button>
                  </div>

                  {abaFicha === 'HISTORICO' ? (
                    <TimelineColaborador colaboradorId={colaborador.id} onNavegar={onFechar} />
                  ) : (
                    <>
                      <dl className="space-y-3">
                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5">
                          <IconBox icon={Briefcase} cor="slate" />
                          <div className="min-w-0">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted">Cargo</dt>
                            <dd className="mt-0.5 text-sm font-semibold text-main">{colaborador.cargo}</dd>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5">
                          <IconBox icon={Building2} cor="sky" />
                          <div className="min-w-0">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted">Setor</dt>
                            <dd className="mt-0.5 text-sm font-semibold text-main">{colaborador.nomeSetor}</dd>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5">
                          <IconBox icon={Clock} cor="amber" />
                          <div className="min-w-0">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted">Turno</dt>
                            <dd className="mt-0.5 text-sm font-semibold text-main">{formatarTurno(colaborador.turno)}</dd>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5">
                          <IconBox icon={Calendar} cor="emerald" />
                          <div className="min-w-0">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                              Admissão &amp; Tempo de Casa
                            </dt>
                            <dd className="mt-0.5 text-sm font-semibold text-main tabular-nums">
                              {formatarDataBr(colaborador.dataAdmissao)} ·{' '}
                              {colaborador.diasDeCasaAtuais !== null
                                ? formatarDias(colaborador.diasDeCasaAtuais)
                                : 'Aguardando ASO'}
                            </dd>
                          </div>
                        </div>
                      </dl>

                      {user?.papel === 'SAUDE' && (
                        <button
                          type="button"
                          onClick={() => {
                            onFechar()
                            navigate(`/saude/prontuario/${colaborador.id}`)
                          }}
                          className="btn-action group inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-subcard px-4 py-3 text-xs font-bold text-main hover:border-line-strong"
                        >
                          <FileHeart className="h-4 w-4 text-accent transition-transform duration-150 group-hover:scale-110" />
                          Abrir Prontuário Digital de Saúde
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Rodapé */}
            <div className="flex items-center gap-3 border-t border-line px-6 py-4">
              {colaborador && !carregando && onEditar && (
                <button
                  type="button"
                  onClick={() => onEditar(colaborador)}
                  className="btn-action group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95"
                >
                  <Pencil className="h-4 w-4 transition-transform duration-150 group-hover:-rotate-12" />
                  Editar
                </button>
              )}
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
