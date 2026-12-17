import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ClipboardCheck, Loader2, X } from 'lucide-react'
import { concluirConsulta, getErrorMessage, getFieldErrors } from '../../services/api'
import type { ConsultaOcupacional, ResultadoAso } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { RESULTADOS_ASO_OPCOES, TIPO_CONSULTA_LABEL } from '../../utils/saude'
import { formatarDataHoraBr } from '../../utils/acidentes'

interface ModalConcluirConsultaProps {
  consulta: ConsultaOcupacional | null
  nomeColaborador: string
  nomeMedico: string
  onFechar: () => void
  onSucesso: (concluida: ConsultaOcupacional) => void
}

export function ModalConcluirConsulta({
  consulta,
  nomeColaborador,
  nomeMedico,
  onFechar,
  onSucesso,
}: ModalConcluirConsultaProps) {
  const [resultadoAso, setResultadoAso] = useState<ResultadoAso>('FIT')
  const [anotacoesClinicas, setAnotacoesClinicas] = useState('')
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!consulta) return
    setResultadoAso('FIT')
    setAnotacoesClinicas('')
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
  }, [consulta])

  useEffect(() => {
    if (!consulta) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [consulta, enviando, onFechar])

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!consulta || enviando) return

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const concluida = await concluirConsulta(consulta.id, {
        resultadoAso,
        anotacoesClinicas: anotacoesClinicas.trim() || undefined,
      })
      onSucesso(concluida)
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
      {consulta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-concluir-consulta"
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
                <IconBox icon={ClipboardCheck} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-concluir-consulta" className="text-lg font-bold tracking-tight text-main">
                    Concluir Consulta / Emitir ASO
                  </h2>
                  <p className="text-xs text-muted">Registre o parecer ocupacional e as anotações clínicas.</p>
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

            {/* Formulário */}
            <form onSubmit={aoEnviar} noValidate className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
              <div className="mb-4 rounded-2xl border border-line bg-subcard p-3.5 text-xs">
                <p className="text-sm font-bold text-main">{nomeColaborador}</p>
                <p className="mt-1 text-body">
                  {TIPO_CONSULTA_LABEL[consulta.tipoConsulta]} ·{' '}
                  <span className="tabular-nums">{formatarDataHoraBr(consulta.agendadaPara)}</span>
                </p>
                <p className="mt-0.5 text-muted">Profissional: {nomeMedico}</p>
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
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Resultado do ASO *</span>
                  <select
                    value={resultadoAso}
                    onChange={(e) => setResultadoAso(e.target.value as ResultadoAso)}
                    className={classeInput('resultadoAso')}
                  >
                    {RESULTADOS_ASO_OPCOES.map((op) => (
                      <option key={op.valor} value={op.valor}>
                        {op.rotulo}
                      </option>
                    ))}
                  </select>
                  {errosCampo.resultadoAso && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.resultadoAso}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Anotações Clínicas / Recomendações (opcional)
                  </span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={anotacoesClinicas}
                    onChange={(e) => setAnotacoesClinicas(e.target.value)}
                    placeholder="Observações do exame clínico, restrições ergonômicas temporárias ou recomendações..."
                    className={classeInput('anotacoesClinicas')}
                  />
                  {errosCampo.anotacoesClinicas && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.anotacoesClinicas}</span>
                  )}
                </label>
              </div>

              {/* Rodapé */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onFechar}
                  disabled={enviando}
                  className="rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {enviando ? 'Concluindo...' : 'Concluir Atendimento'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
