import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CalendarPlus, Loader2, RefreshCw, X } from 'lucide-react'
import {
  agendarConsulta,
  getColaboradores,
  getErrorMessage,
  getFieldErrors,
} from '../../services/api'
import type {
  Colaborador,
  ConsultaOcupacional,
  MembroEquipeMedica,
  TipoConsulta,
} from '../../services/api'
import { IconBox } from '../ui/IconBox'
import {
  ESPECIALIDADE_MEDICA_LABEL,
  TIPOS_CONSULTA_OPCOES,
  proximaHoraDatetimeLocal,
} from '../../utils/saude'
import { agoraDatetimeLocal, normalizarDataHoraIso } from '../../utils/acidentes'
import { STATUS_COLABORADOR_LABEL } from '../../utils/colaboradores'

interface ModalAgendarConsultaProps {
  aberto: boolean
  equipeMedica: MembroEquipeMedica[]
  onFechar: () => void
  onSucesso: (consulta: ConsultaOcupacional) => void
}

interface FormConsultaState {
  colaboradorId: string
  medicoId: string
  tipoConsulta: TipoConsulta
  agendadaPara: string
}

export function ModalAgendarConsulta({
  aberto,
  equipeMedica,
  onFechar,
  onSucesso,
}: ModalAgendarConsultaProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [carregandoColab, setCarregandoColab] = useState(false)
  const [erroColab, setErroColab] = useState<string | null>(null)

  const [form, setForm] = useState<FormConsultaState>({
    colaboradorId: '',
    medicoId: '',
    tipoConsulta: 'ASO_PERIODIC',
    agendadaPara: proximaHoraDatetimeLocal(),
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarColaboradoresLista = useCallback(async () => {
    setCarregandoColab(true)
    setErroColab(null)
    try {
      const pag = await getColaboradores({ page: 0, size: 200 })
      setColaboradores(pag.content ?? [])
    } catch (e) {
      setErroColab(getErrorMessage(e))
    } finally {
      setCarregandoColab(false)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    setForm({
      colaboradorId: '',
      medicoId: '',
      tipoConsulta: 'ASO_PERIODIC',
      agendadaPara: proximaHoraDatetimeLocal(),
    })
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarColaboradoresLista()
  }, [aberto, carregarColaboradoresLista])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormConsultaState>(campo: K, valor: FormConsultaState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const profissionaisAtivos = equipeMedica.filter((m) => m.ativo !== false)

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}

    if (!form.colaboradorId) erros.colaboradorId = 'Selecione o colaborador.'
    if (!form.medicoId) erros.medicoId = 'Selecione o profissional de saúde.'
    if (!form.tipoConsulta) erros.tipoConsulta = 'Selecione o tipo de exame ou consulta.'

    if (!form.agendadaPara) {
      erros.agendadaPara = 'Informe a data e hora do agendamento.'
    } else {
      const timestamp = new Date(form.agendadaPara).getTime()
      if (Number.isNaN(timestamp) || timestamp <= Date.now()) {
        erros.agendadaPara = 'A data e hora do agendamento devem ser futuras.'
      }
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de confirmar o agendamento.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criada = await agendarConsulta({
        colaboradorId: form.colaboradorId,
        medicoId: form.medicoId,
        tipoConsulta: form.tipoConsulta,
        agendadaPara: normalizarDataHoraIso(form.agendadaPara),
      })
      onSucesso(criada)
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
          aria-labelledby="titulo-modal-agendar-consulta"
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
                <IconBox icon={CalendarPlus} cor="sky" />
                <div>
                  <h2 id="titulo-modal-agendar-consulta" className="text-lg font-bold tracking-tight text-main">
                    Agendar Consulta / Exame ASO
                  </h2>
                  <p className="text-xs text-muted">
                    Agende exames ocupacionais (NR-07 / PCMSO) ou consultas especializadas.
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

              {erroColab && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-warn/25 bg-warn-bg px-4 py-3 text-xs font-medium text-warn">
                  <span>Não foi possível carregar colaboradores: {erroColab}</span>
                  <button
                    type="button"
                    onClick={() => void carregarColaboradoresLista()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Colaborador *</span>
                  <select
                    value={form.colaboradorId}
                    disabled={carregandoColab}
                    onChange={(e) => atualizarCampo('colaboradorId', e.target.value)}
                    className={classeInput('colaboradorId')}
                  >
                    <option value="">
                      {carregandoColab ? 'Carregando colaboradores...' : 'Selecione o colaborador...'}
                    </option>
                    {colaboradores.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeCompleto} ({c.matricula ?? 'Sem matrícula'})
                        {c.status !== 'ACTIVE' ? ` — ${STATUS_COLABORADOR_LABEL[c.status]}` : ''}
                      </option>
                    ))}
                  </select>
                  {errosCampo.colaboradorId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.colaboradorId}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Profissional de Saúde *
                  </span>
                  <select
                    value={form.medicoId}
                    onChange={(e) => atualizarCampo('medicoId', e.target.value)}
                    className={classeInput('medicoId')}
                  >
                    <option value="">
                      {profissionaisAtivos.length === 0
                        ? 'Nenhum profissional cadastrado na equipe médica'
                        : 'Selecione o médico / profissional...'}
                    </option>
                    {profissionaisAtivos.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nomeCompleto} — {ESPECIALIDADE_MEDICA_LABEL[m.especialidade]} ({m.registroConselho})
                      </option>
                    ))}
                  </select>
                  {errosCampo.medicoId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.medicoId}</span>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Tipo de Exame / Consulta *
                    </span>
                    <select
                      value={form.tipoConsulta}
                      onChange={(e) => atualizarCampo('tipoConsulta', e.target.value as TipoConsulta)}
                      className={classeInput('tipoConsulta')}
                    >
                      {TIPOS_CONSULTA_OPCOES.map((op) => (
                        <option key={op.valor} value={op.valor}>
                          {op.rotulo}
                        </option>
                      ))}
                    </select>
                    {errosCampo.tipoConsulta && (
                      <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.tipoConsulta}</span>
                    )}
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Data e Hora (Futura) *
                    </span>
                    <input
                      type="datetime-local"
                      min={agoraDatetimeLocal()}
                      value={form.agendadaPara}
                      onChange={(e) => atualizarCampo('agendadaPara', e.target.value)}
                      className={`${classeInput('agendadaPara')} tabular-nums`}
                    />
                    {errosCampo.agendadaPara && (
                      <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.agendadaPara}</span>
                    )}
                  </label>
                </div>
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
                  {enviando ? 'Agendando...' : 'Confirmar Agendamento'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
