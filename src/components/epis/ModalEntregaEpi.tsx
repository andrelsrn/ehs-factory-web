import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, AlertTriangle, Ban, FileSignature, Loader2, RefreshCw, X } from 'lucide-react'
import {
  getColaboradores,
  getErrorMessage,
  getFieldErrors,
  registrarEntregaEpi,
} from '../../services/api'
import type { Colaborador, EntregaEpi, Epi, MotivoEntregaEpi } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { MOTIVOS_ENTREGA_OPCOES, MOTIVO_BLOQUEIO_CA_VENCIDO, isCaVencido } from '../../utils/epis'
import { STATUS_COLABORADOR_LABEL, formatarDataBr } from '../../utils/colaboradores'
import { formatarUnidades } from '../../utils/format'

interface ModalEntregaEpiProps {
  aberto: boolean
  epis: Epi[]
  epiInicialId?: string
  onFechar: () => void
  onSucesso: (entrega: EntregaEpi) => void
}

interface FormEntregaState {
  colaboradorId: string
  epiId: string
  quantidade: string
  motivoEntrega: MotivoEntregaEpi
  tokenAssinaturaColaborador: string
}

export function ModalEntregaEpi({ aberto, epis, epiInicialId = '', onFechar, onSucesso }: ModalEntregaEpiProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [carregandoColab, setCarregandoColab] = useState(false)
  const [erroColab, setErroColab] = useState<string | null>(null)

  const [form, setForm] = useState<FormEntregaState>({
    colaboradorId: '',
    epiId: '',
    quantidade: '1',
    motivoEntrega: 'ADMISSION',
    tokenAssinaturaColaborador: '',
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarListaColaboradores = useCallback(async () => {
    setCarregandoColab(true)
    setErroColab(null)
    try {
      const pagina = await getColaboradores({ page: 0, size: 1000 })
      setColaboradores(pagina.content ?? [])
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
      epiId: epiInicialId,
      quantidade: '1',
      motivoEntrega: 'ADMISSION',
      tokenAssinaturaColaborador: '',
    })
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarListaColaboradores()
  }, [aberto, epiInicialId, carregarListaColaboradores])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const epiSelecionado = useMemo(() => epis.find((e) => e.id === form.epiId) ?? null, [epis, form.epiId])
  const caSelecionadoVencido = Boolean(epiSelecionado && isCaVencido(epiSelecionado))

  const atualizarCampo = <K extends keyof FormEntregaState>(campo: K, valor: FormEntregaState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const qtd = Number(form.quantidade)

    if (!form.colaboradorId) erros.colaboradorId = 'Selecione o colaborador.'
    if (!form.epiId) {
      erros.epiId = 'Selecione o EPI.'
    } else if (caSelecionadoVencido) {
      erros.epiId = MOTIVO_BLOQUEIO_CA_VENCIDO
    }

    if (form.quantidade.trim() === '' || !Number.isInteger(qtd) || qtd < 1) {
      erros.quantidade = 'A quantidade deve ser um número inteiro maior ou igual a 1.'
    }

    if (!form.motivoEntrega) erros.motivoEntrega = 'Selecione o motivo da entrega.'

    if (!form.tokenAssinaturaColaborador.trim()) {
      erros.tokenAssinaturaColaborador = 'Informe a assinatura / PIN do colaborador.'
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de registrar a entrega.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const entrega = await registrarEntregaEpi({
        colaboradorId: form.colaboradorId,
        epiId: form.epiId,
        quantidade: Number(form.quantidade),
        motivoEntrega: form.motivoEntrega,
        tokenAssinaturaColaborador: form.tokenAssinaturaColaborador.trim(),
      })
      onSucesso(entrega)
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
          aria-labelledby="titulo-modal-entrega-epi"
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
                <IconBox icon={FileSignature} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-entrega-epi" className="text-lg font-bold tracking-tight text-main">
                    Registrar Entrega de EPI
                  </h2>
                  <p className="text-xs text-muted">
                    Entrega rastreável conforme NR-06 com confirmação por assinatura/PIN.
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
                    onClick={() => void carregarListaColaboradores()}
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

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Equipamento (EPI) *</span>
                  <select
                    value={form.epiId}
                    onChange={(e) => atualizarCampo('epiId', e.target.value)}
                    className={classeInput('epiId')}
                  >
                    <option value="">Selecione o EPI...</option>
                    {epis.map((epi) => {
                      const vencido = isCaVencido(epi)
                      return (
                        <option key={epi.id} value={epi.id}>
                          {epi.nome} — {epi.numeroCa} (Estoque: {formatarUnidades(epi.quantidadeEstoque)}
                          {vencido ? ` · ${MOTIVO_BLOQUEIO_CA_VENCIDO}` : ''})
                        </option>
                      )
                    })}
                  </select>
                  {errosCampo.epiId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.epiId}</span>
                  )}
                </label>

                {epiSelecionado && caSelecionadoVencido && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-risk/35 bg-risk-bg px-3.5 py-2.5 text-xs font-semibold text-risk sm:col-span-2"
                  >
                    <Ban className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p>{MOTIVO_BLOQUEIO_CA_VENCIDO}</p>
                      <p className="mt-0.5 font-normal">
                        {`O CA ${epiSelecionado.numeroCa} venceu em ${formatarDataBr(epiSelecionado.validadeCa)}. Selecione um EPI com CA válido para prosseguir.`}
                      </p>
                    </div>
                  </div>
                )}

                {epiSelecionado && !caSelecionadoVencido && epiSelecionado.quantidadeEstoque <= 0 && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn-bg px-3.5 py-2.5 text-xs font-medium text-warn sm:col-span-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Atenção: este EPI está com estoque zerado no catálogo.</span>
                  </div>
                )}

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Quantidade *</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={form.quantidade}
                    onChange={(e) => atualizarCampo('quantidade', e.target.value)}
                    className={`${classeInput('quantidade')} tabular-nums`}
                  />
                  {errosCampo.quantidade && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.quantidade}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Motivo da Entrega *</span>
                  <select
                    value={form.motivoEntrega}
                    onChange={(e) => atualizarCampo('motivoEntrega', e.target.value as MotivoEntregaEpi)}
                    className={classeInput('motivoEntrega')}
                  >
                    {MOTIVOS_ENTREGA_OPCOES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.rotulo}
                      </option>
                    ))}
                  </select>
                  {errosCampo.motivoEntrega && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.motivoEntrega}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Assinatura / PIN do Colaborador *
                  </span>
                  <input
                    type="password"
                    autoComplete="off"
                    value={form.tokenAssinaturaColaborador}
                    onChange={(e) => atualizarCampo('tokenAssinaturaColaborador', e.target.value)}
                    placeholder="Digite o PIN ou código de assinatura do colaborador"
                    className={`${classeInput('tokenAssinaturaColaborador')} font-mono`}
                  />
                  {errosCampo.tokenAssinaturaColaborador && (
                    <span className="mt-1 block text-xs font-medium text-risk">
                      {errosCampo.tokenAssinaturaColaborador}
                    </span>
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
                <span title={caSelecionadoVencido ? MOTIVO_BLOQUEIO_CA_VENCIDO : undefined}>
                  <button
                    type="submit"
                    disabled={enviando || caSelecionadoVencido}
                    title={caSelecionadoVencido ? MOTIVO_BLOQUEIO_CA_VENCIDO : undefined}
                    className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                    {caSelecionadoVencido ? 'Entregar (Bloqueado)' : enviando ? 'Registrando...' : 'Entregar'}
                  </button>
                </span>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
