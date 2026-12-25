import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CalendarX, Loader2, RefreshCw, ShieldAlert, X } from 'lucide-react'
import {
  criarAfastamento,
  getAcidentes,
  getColaboradores,
  getErrorMessage,
  getFieldErrors,
} from '../../services/api'
import type { Acidente, Afastamento, Colaborador } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { STATUS_COLABORADOR_LABEL, formatarDataBr, hojeIso } from '../../utils/colaboradores'
import { formatarDias } from '../../utils/format'
import { calcularDiasAfastamento } from '../../utils/saude'

interface ModalNovoAfastamentoProps {
  aberto: boolean
  onFechar: () => void
  onSucesso: (afastamento: Afastamento) => void
}

interface FormAfastamentoState {
  colaboradorId: string
  acidenteId: string
  dataInicio: string
  dataFim: string
  codigoCid10: string
}

export function ModalNovoAfastamento({ aberto, onFechar, onSucesso }: ModalNovoAfastamentoProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [acidentes, setAcidentes] = useState<Acidente[]>([])
  const [carregandoAux, setCarregandoAux] = useState(false)
  const [erroAux, setErroAux] = useState<string | null>(null)

  const [form, setForm] = useState<FormAfastamentoState>({
    colaboradorId: '',
    acidenteId: '',
    dataInicio: hojeIso(),
    dataFim: '',
    codigoCid10: '',
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarListas = useCallback(async () => {
    setCarregandoAux(true)
    setErroAux(null)
    try {
      const [pagColab, listaAcidentes] = await Promise.all([
        getColaboradores({ page: 0, size: 1000 }),
        getAcidentes(),
      ])
      setColaboradores(pagColab.content ?? [])
      setAcidentes(listaAcidentes)
    } catch (e) {
      setErroAux(getErrorMessage(e))
    } finally {
      setCarregandoAux(false)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    setForm({
      colaboradorId: '',
      acidenteId: '',
      dataInicio: hojeIso(),
      dataFim: '',
      codigoCid10: '',
    })
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarListas()
  }, [aberto, carregarListas])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormAfastamentoState>(campo: K, valor: FormAfastamentoState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const previaDias = calcularDiasAfastamento(form.dataInicio, form.dataFim)

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}

    if (!form.colaboradorId) erros.colaboradorId = 'Selecione o colaborador.'
    if (!form.dataInicio) erros.dataInicio = 'Informe a data de início.'
    if (!form.dataFim) {
      erros.dataFim = 'Informe a data de término.'
    } else if (form.dataInicio && form.dataFim < form.dataInicio) {
      erros.dataFim = 'A data de término deve ser igual ou posterior à data de início.'
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de registrar o afastamento.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criado = await criarAfastamento({
        colaboradorId: form.colaboradorId,
        acidenteId: form.acidenteId || undefined,
        dataInicio: form.dataInicio,
        dataFim: form.dataFim,
        codigoCid10: form.codigoCid10.trim().toUpperCase() || undefined,
      })
      onSucesso(criado)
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
      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-novo-afastamento"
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
            className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={CalendarX} cor="amber" />
                <div>
                  <h2 id="titulo-modal-novo-afastamento" className="text-lg font-bold tracking-tight text-main">
                    Registrar Afastamento Médico
                  </h2>
                  <p className="text-xs text-muted">
                    Controle de atestados, vínculo com acidentes, LGPD (CID-10) e encaminhamento INSS.
                  </p>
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
              {erroGeral && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erroGeral}</span>
                </div>
              )}

              {erroAux && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-warn/25 bg-warn-bg px-4 py-3 text-xs font-medium text-warn">
                  <span>Não foi possível carregar dados auxiliares: {erroAux}</span>
                  <button
                    type="button"
                    onClick={() => void carregarListas()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Colaborador *</span>
                  <select
                    value={form.colaboradorId}
                    disabled={carregandoAux}
                    onChange={(e) => atualizarCampo('colaboradorId', e.target.value)}
                    className={classeInput('colaboradorId')}
                  >
                    <option value="">
                      {carregandoAux ? 'Carregando colaboradores...' : 'Selecione o colaborador...'}
                    </option>
                    {colaboradores.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeCompleto} ({c.matricula ?? 'Sem matrícula'}) — {STATUS_COLABORADOR_LABEL[c.status]}
                      </option>
                    ))}
                  </select>
                  {errosCampo.colaboradorId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.colaboradorId}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Acidente Vinculado (opcional)
                  </span>
                  <select
                    value={form.acidenteId}
                    disabled={carregandoAux}
                    onChange={(e) => atualizarCampo('acidenteId', e.target.value)}
                    className={classeInput('acidenteId')}
                  >
                    <option value="">Nenhum acidente vinculado (doença comum / clínico)</option>
                    {acidentes.map((ac) => (
                      <option key={ac.id} value={ac.id}>
                        {ac.numeroProtocolo} — {ac.nomeColaborador} ({formatarDataBr(ac.dataHoraOcorrencia)})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Data de Início *</span>
                  <input
                    type="date"
                    value={form.dataInicio}
                    onChange={(e) => atualizarCampo('dataInicio', e.target.value)}
                    className={`${classeInput('dataInicio')} tabular-nums`}
                  />
                  {errosCampo.dataInicio && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.dataInicio}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Data de Término *</span>
                  <input
                    type="date"
                    min={form.dataInicio || undefined}
                    value={form.dataFim}
                    onChange={(e) => atualizarCampo('dataFim', e.target.value)}
                    className={`${classeInput('dataFim')} tabular-nums`}
                  />
                  {errosCampo.dataFim && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.dataFim}</span>
                  )}
                </label>

                {previaDias !== null && (
                  <div
                    className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-medium tabular-nums sm:col-span-2 ${previaDias > 15
                        ? 'border-risk/30 bg-risk-bg text-risk'
                        : 'border-line bg-subcard text-body'
                      }`}
                  >
                    {previaDias > 15 && <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>
                      Período calculado: <strong>{formatarDias(previaDias)}</strong>.
                      {previaDias > 15
                        ? ' Superior a 15 dias — gera encaminhamento automático ao INSS e atualiza o status do colaborador para Afastado.'
                        : ''}
                    </span>
                  </div>
                )}

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Código CID-10 (opcional — protegido por LGPD)
                  </span>
                  <input
                    type="text"
                    maxLength={15}
                    value={form.codigoCid10}
                    onChange={(e) => atualizarCampo('codigoCid10', e.target.value)}
                    placeholder="Ex.: M54.5, S61.0"
                    className={`${classeInput('codigoCid10')} font-mono uppercase`}
                  />
                  {errosCampo.codigoCid10 && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.codigoCid10}</span>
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
                  {enviando ? 'Salvando...' : 'Registrar Afastamento'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
