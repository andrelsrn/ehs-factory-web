import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react'
import {
  criarAcidente,
  getColaboradores,
  getErrorMessage,
  getFieldErrors,
  getPartesCorpo,
} from '../../services/api'
import type {
  Acidente,
  Colaborador,
  GravidadeAcidente,
  ParteCorpo,
  Setor,
  TipoAcidente,
} from '../../services/api'
import { IconBox } from '../ui/IconBox'
import {
  agoraDatetimeLocal,
  formatarGrupoAnatomico,
  normalizarDataHoraIso,
} from '../../utils/acidentes'
import { STATUS_COLABORADOR_LABEL } from '../../utils/colaboradores'

interface ModalNovoAcidenteProps {
  aberto: boolean
  setores: Setor[]
  onFechar: () => void
  onSucesso: (acidente: Acidente) => void
}

interface FormAcidenteState {
  colaboradorId: string
  setorOcorrenciaId: string
  dataHoraOcorrencia: string
  tipoAcidente: TipoAcidente
  gravidade: GravidadeAcidente
  parteCorpoId: string
  numeroCat: string
  descricao: string
}

function criarEstadoInicial(): FormAcidenteState {
  return {
    colaboradorId: '',
    setorOcorrenciaId: '',
    dataHoraOcorrencia: agoraDatetimeLocal(),
    tipoAcidente: 'TYPICAL',
    gravidade: 'WITHOUT_LEAVE',
    parteCorpoId: '',
    numeroCat: '',
    descricao: '',
  }
}

export function ModalNovoAcidente({ aberto, setores, onFechar, onSucesso }: ModalNovoAcidenteProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [partesCorpo, setPartesCorpo] = useState<ParteCorpo[]>([])
  const [carregandoAux, setCarregandoAux] = useState(false)
  const [erroAux, setErroAux] = useState<string | null>(null)

  const [form, setForm] = useState<FormAcidenteState>(criarEstadoInicial)
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarDadosAuxiliares = useCallback(async () => {
    setCarregandoAux(true)
    setErroAux(null)
    try {
      const [pagColab, listaPartes] = await Promise.all([
        getColaboradores({ page: 0, size: 200 }),
        getPartesCorpo(),
      ])
      setColaboradores(pagColab.content ?? [])
      setPartesCorpo(listaPartes)
    } catch (e) {
      setErroAux(getErrorMessage(e))
    } finally {
      setCarregandoAux(false)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    setForm(criarEstadoInicial())
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarDadosAuxiliares()
  }, [aberto, carregarDadosAuxiliares])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormAcidenteState>(campo: K, valor: FormAcidenteState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const aoSelecionarColaborador = (colaboradorId: string) => {
    const colab = colaboradores.find((c) => c.id === colaboradorId)
    setForm((prev) => ({
      ...prev,
      colaboradorId,
      setorOcorrenciaId: prev.setorOcorrenciaId || colab?.setorId || '',
    }))
    if (errosCampo.colaboradorId) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia.colaboradorId
        return copia
      })
    }
  }

  const ehQuaseAcidente = form.tipoAcidente === 'NEAR_MISS'

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const agoraMax = agoraDatetimeLocal()

    if (!form.colaboradorId) erros.colaboradorId = 'Selecione o colaborador envolvido.'
    if (!form.setorOcorrenciaId) erros.setorOcorrenciaId = 'Selecione o setor da ocorrência.'

    if (!form.dataHoraOcorrencia) {
      erros.dataHoraOcorrencia = 'Informe a data e hora da ocorrência.'
    } else if (form.dataHoraOcorrencia.slice(0, 16) > agoraMax) {
      erros.dataHoraOcorrencia = 'A data e hora da ocorrência não podem ser futuras.'
    }

    if (!ehQuaseAcidente && !form.parteCorpoId) {
      erros.parteCorpoId = 'Selecione a parte do corpo atingida.'
    }

    if (!form.descricao.trim()) {
      erros.descricao = 'Descreva a dinâmica da ocorrência.'
    } else if (form.descricao.trim().length < 10) {
      erros.descricao = 'A descrição deve ter pelo menos 10 caracteres.'
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de registrar a ocorrência.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criado = await criarAcidente({
        colaboradorId: form.colaboradorId,
        setorOcorrenciaId: form.setorOcorrenciaId,
        dataHoraOcorrencia: normalizarDataHoraIso(form.dataHoraOcorrencia),
        tipoAcidente: form.tipoAcidente,
        gravidade: form.gravidade,
        parteCorpoId: form.parteCorpoId || undefined,
        numeroCat: form.numeroCat.trim() || undefined,
        descricao: form.descricao.trim(),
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
          aria-labelledby="titulo-modal-novo-acidente"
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
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={AlertTriangle} cor="red" />
                <div>
                  <h2 id="titulo-modal-novo-acidente" className="text-lg font-bold tracking-tight text-main">
                    Registrar Acidente ou Ocorrência
                  </h2>
                  <p className="text-xs text-muted">
                    Registre acidentes típicos, de trajeto ou quase-acidentes para rastreabilidade SST.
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
                  <span>Falha ao carregar listas auxiliares: {erroAux}</span>
                  <button
                    type="button"
                    onClick={() => void carregarDadosAuxiliares()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Colaborador *</span>
                  <select
                    value={form.colaboradorId}
                    disabled={carregandoAux}
                    onChange={(e) => aoSelecionarColaborador(e.target.value)}
                    className={classeInput('colaboradorId')}
                  >
                    <option value="">
                      {carregandoAux ? 'Carregando colaboradores...' : 'Selecione o colaborador...'}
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
                    Setor da Ocorrência *
                  </span>
                  <select
                    value={form.setorOcorrenciaId}
                    onChange={(e) => atualizarCampo('setorOcorrenciaId', e.target.value)}
                    className={classeInput('setorOcorrenciaId')}
                  >
                    <option value="">Selecione o setor...</option>
                    {setores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome} (GR {s.grauRisco})
                      </option>
                    ))}
                  </select>
                  {errosCampo.setorOcorrenciaId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.setorOcorrenciaId}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Data e Hora da Ocorrência *
                  </span>
                  <input
                    type="datetime-local"
                    max={agoraDatetimeLocal()}
                    value={form.dataHoraOcorrencia}
                    onChange={(e) => atualizarCampo('dataHoraOcorrencia', e.target.value)}
                    className={`${classeInput('dataHoraOcorrencia')} tabular-nums`}
                  />
                  {errosCampo.dataHoraOcorrencia && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.dataHoraOcorrencia}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Tipo de Acidente *</span>
                  <select
                    value={form.tipoAcidente}
                    onChange={(e) => {
                      const novoTipo = e.target.value as TipoAcidente
                      atualizarCampo('tipoAcidente', novoTipo)
                      if (novoTipo === 'NEAR_MISS') {
                        atualizarCampo('gravidade', 'WITHOUT_LEAVE')
                        if (errosCampo.parteCorpoId) {
                          setErrosCampo((prev) => {
                            const copia = { ...prev }
                            delete copia.parteCorpoId
                            return copia
                          })
                        }
                      }
                    }}
                    className={classeInput('tipoAcidente')}
                  >
                    <option value="TYPICAL">Típico</option>
                    <option value="COMMUTE">Trajeto</option>
                    <option value="NEAR_MISS">Quase-Acidente</option>
                  </select>
                  {errosCampo.tipoAcidente && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.tipoAcidente}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Gravidade *</span>
                  <select
                    value={form.gravidade}
                    onChange={(e) => atualizarCampo('gravidade', e.target.value as GravidadeAcidente)}
                    className={classeInput('gravidade')}
                  >
                    <option value="WITHOUT_LEAVE">Sem Afastamento</option>
                    <option value="WITH_LEAVE">Com Afastamento</option>
                    <option value="FATAL">Fatal</option>
                  </select>
                  {errosCampo.gravidade && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.gravidade}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Número da CAT (opcional)
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.numeroCat}
                    onChange={(e) => atualizarCampo('numeroCat', e.target.value)}
                    placeholder="Ex.: CAT-2026-001"
                    className={`${classeInput('numeroCat')} font-mono tabular-nums`}
                  />
                  {errosCampo.numeroCat && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.numeroCat}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Parte do Corpo Atingida {ehQuaseAcidente ? '(opcional para Quase-Acidente)' : '*'}
                  </span>
                  <select
                    value={form.parteCorpoId}
                    disabled={carregandoAux}
                    onChange={(e) => atualizarCampo('parteCorpoId', e.target.value)}
                    className={classeInput('parteCorpoId')}
                  >
                    <option value="">
                      {ehQuaseAcidente
                        ? 'Nenhuma lesão / Não aplicável'
                        : carregandoAux
                          ? 'Carregando partes do corpo (eSocial)...'
                          : 'Selecione a parte do corpo atingida...'}
                    </option>
                    {partesCorpo.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} — {formatarGrupoAnatomico(p.grupoAnatomico)} (eSocial {p.codigoEsocial})
                      </option>
                    ))}
                  </select>
                  {errosCampo.parteCorpoId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.parteCorpoId}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Descrição da Ocorrência *
                  </span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={form.descricao}
                    onChange={(e) => atualizarCampo('descricao', e.target.value)}
                    placeholder="Descreva o contexto, equipamento envolvido, atividade realizada e medidas imediatas adotadas..."
                    className={classeInput('descricao')}
                  />
                  {errosCampo.descricao && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.descricao}</span>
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
                  {enviando ? 'Registrando...' : 'Registrar Ocorrência'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
