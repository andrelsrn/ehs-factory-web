import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckSquare, Loader2, X } from 'lucide-react'
import { getErrorMessage, getFieldErrors, tratarObservacao } from '../../services/api'
import type { Observacao, StatusObservacao } from '../../services/api'
import { Badge } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import {
  STATUS_OBSERVACAO_OPCOES,
  TIPO_OBSERVACAO_LABEL,
  TIPO_OBSERVACAO_TOM,
} from '../../utils/observacoes'
import { formatarDataHoraBr } from '../../utils/acidentes'

interface ModalTratarObservacaoProps {
  observacao: Observacao | null
  nomeSetorOcorrencia: string
  nomeSetorTrabalho: string
  onFechar: () => void
  onSucesso: (atualizada: Observacao) => void
}

export function ModalTratarObservacao({
  observacao,
  nomeSetorOcorrencia,
  nomeSetorTrabalho,
  onFechar,
  onSucesso,
}: ModalTratarObservacaoProps) {
  const [status, setStatus] = useState<StatusObservacao>('IN_ACTION')
  const [acaoTomada, setAcaoTomada] = useState('')
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!observacao) return
    setStatus(observacao.status === 'OPEN' ? 'IN_ACTION' : observacao.status)
    setAcaoTomada(observacao.acaoTomada ?? '')
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
  }, [observacao])

  useEffect(() => {
    if (!observacao) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [observacao, enviando, onFechar])

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!observacao || enviando) return

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const atualizada = await tratarObservacao(observacao.id, {
        status,
        acaoTomada: acaoTomada.trim() || undefined,
      })
      onSucesso(atualizada)
      onFechar()
    } catch (err) {
      setErroGeral(getErrorMessage(err))
      const errosBackend = getFieldErrors(err)
      if (Object.keys(errosBackend).length > 0) {
        setErrosCampo(errosBackend)
      }
    } finally {
      setEnviando(false)
    }
  }

  const inputBase =
    'mt-1 block w-full rounded-xl border bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const classeInput = (campo: string) =>
    `${inputBase} ${errosCampo[campo] ? 'border-risk focus:border-risk focus:ring-risk/20' : 'border-line'}`

  return (
    <AnimatePresence>
      {observacao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-tratar-observacao"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !enviando && onFechar()}
            className="fixed inset-0 bg-[#061326]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={CheckSquare} cor="sky" />
                <div>
                  <h2 id="titulo-modal-tratar-observacao" className="text-lg font-bold tracking-tight text-main">
                    Tratar Observação
                  </h2>
                  <p className="font-mono text-xs text-muted tabular-nums">{observacao.numeroProtocolo}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onFechar}
                disabled={enviando}
                aria-label="Fechar modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Conteúdo */}
            <form onSubmit={aoEnviar} noValidate className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
              {/* Resumo da observação */}
              <div className="mb-4 space-y-2 rounded-2xl border border-line bg-subcard p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tom={TIPO_OBSERVACAO_TOM[observacao.tipoObservacao]}>
                    {TIPO_OBSERVACAO_LABEL[observacao.tipoObservacao]}
                  </Badge>
                  <span className="font-mono text-muted tabular-nums">
                    {formatarDataHoraBr(observacao.criadoEm)}
                  </span>
                </div>
                <p className="text-sm font-bold text-main">{observacao.itemSelecionado}</p>
                <p className="text-body">
                  Área: <strong className="text-main">{nomeSetorOcorrencia}</strong> · Reportante:{' '}
                  <strong className="text-main">{observacao.nomeReportante}</strong> ({observacao.matriculaReportante}{' '}
                  · {nomeSetorTrabalho})
                </p>
                {observacao.detalhes && (
                  <p className="rounded-xl border border-line bg-card px-3 py-2 text-body">
                    {observacao.detalhes}
                  </p>
                )}
              </div>

              {erroGeral && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erroGeral}</span>
                </div>
              )}

              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Status do Tratamento *
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StatusObservacao)}
                    className={classeInput('status')}
                  >
                    {STATUS_OBSERVACAO_OPCOES.map((op) => (
                      <option key={op.valor} value={op.valor}>
                        {op.rotulo}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Ação Tomada / Plano de Contenção (opcional)
                  </span>
                  <textarea
                    rows={4}
                    maxLength={800}
                    value={acaoTomada}
                    onChange={(e) => setAcaoTomada(e.target.value)}
                    placeholder="Descreva a ação corretiva executada, manutenção acionada ou orientação dada à equipe..."
                    className={classeInput('acaoTomada')}
                  />
                  {errosCampo.acaoTomada && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.acaoTomada}</span>
                  )}
                </label>
              </div>

              {/* Rodapé */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onFechar}
                  disabled={enviando}
                  className="btn-action rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 disabled:opacity-60"
                >
                  {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {enviando ? 'Salvando...' : 'Salvar Tratamento'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
