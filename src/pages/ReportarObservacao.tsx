import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  Moon,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  ShieldAlert,
  Sun,
} from 'lucide-react'
import { criarObservacao, getErrorMessage, getFieldErrors, getSetores } from '../services/api'
import type { Observacao, Setor, TipoObservacao } from '../services/api'
import {
  COMPORTAMENTOS_INSEGUROS,
  CONDICOES_INSEGURAS,
  TIPO_OBSERVACAO_LABEL,
} from '../utils/observacoes'
import { OrbisMark } from '../components/ui/OrbisLogo'
import { Badge } from '../components/ui/Badge'
import { Skeleton } from '../components/ui/Skeleton'
import { useTheme } from '../theme/theme'

interface FormReportarState {
  nomeReportante: string
  matriculaReportante: string
  setorTrabalhoId: string
  setorOcorrenciaId: string
  tipoObservacao: '' | TipoObservacao
  itemSelecionado: string
  detalhes: string
}

export default function ReportarObservacao() {
  const [searchParams] = useSearchParams()
  const setorQrParam = searchParams.get('setor') ?? ''
  const { tema, definirTema } = useTheme()

  const [setores, setSetores] = useState<Setor[]>([])
  const [carregandoSetores, setCarregandoSetores] = useState(true)
  const [erroSetores, setErroSetores] = useState<string | null>(null)

  const [form, setForm] = useState<FormReportarState>({
    nomeReportante: '',
    matriculaReportante: '',
    setorTrabalhoId: '',
    setorOcorrenciaId: setorQrParam,
    tipoObservacao: '',
    itemSelecionado: '',
    detalhes: '',
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [protocoloConfirmado, setProtocoloConfirmado] = useState<Observacao | null>(null)

  const carregarSetores = useCallback(async () => {
    setCarregandoSetores(true)
    setErroSetores(null)
    try {
      const lista = await getSetores()
      setSetores(lista)
      if (setorQrParam && lista.some((s) => s.id === setorQrParam)) {
        setForm((prev) => (prev.setorOcorrenciaId ? prev : { ...prev, setorOcorrenciaId: setorQrParam }))
      }
    } catch (e) {
      setErroSetores(getErrorMessage(e))
    } finally {
      setCarregandoSetores(false)
    }
  }, [setorQrParam])

  useEffect(() => {
    void carregarSetores()
  }, [carregarSetores])

  const mapaSetores = useMemo(() => {
    const mapa = new Map<string, Setor>()
    for (const s of setores) mapa.set(s.id, s)
    return mapa
  }, [setores])

  const setorQrReconhecido = setorQrParam ? mapaSetores.get(setorQrParam) ?? null : null

  const listaItens =
    form.tipoObservacao === 'UNSAFE_CONDITION'
      ? CONDICOES_INSEGURAS
      : form.tipoObservacao === 'UNSAFE_ACT'
        ? COMPORTAMENTOS_INSEGUROS
        : []

  const atualizarCampo = <K extends keyof FormReportarState>(campo: K, valor: FormReportarState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const selecionarTipo = (tipo: TipoObservacao) => {
    setForm((prev) => ({
      ...prev,
      tipoObservacao: tipo,
      itemSelecionado: prev.tipoObservacao === tipo ? prev.itemSelecionado : '',
    }))
    setErrosCampo((prev) => {
      const copia = { ...prev }
      delete copia.tipoObservacao
      delete copia.itemSelecionado
      return copia
    })
  }

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    if (!form.nomeReportante.trim()) erros.nomeReportante = 'Informe seu nome completo.'
    if (!form.matriculaReportante.trim()) erros.matriculaReportante = 'Informe sua matrícula.'
    if (!form.setorTrabalhoId) erros.setorTrabalhoId = 'Selecione o setor onde você trabalha.'
    if (!form.setorOcorrenciaId) erros.setorOcorrenciaId = 'Selecione a área onde viu a ocorrência.'
    if (!form.tipoObservacao) erros.tipoObservacao = 'Selecione se é Condição ou Comportamento Inseguro.'
    if (!form.itemSelecionado) erros.itemSelecionado = 'Escolha um item da lista abaixo.'
    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Preencha os campos obrigatórios destacados antes de enviar.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criada = await criarObservacao({
        nomeReportante: form.nomeReportante.trim(),
        matriculaReportante: form.matriculaReportante.trim().toUpperCase(),
        setorTrabalhoId: form.setorTrabalhoId,
        setorOcorrenciaId: form.setorOcorrenciaId,
        tipoObservacao: form.tipoObservacao as TipoObservacao,
        itemSelecionado: form.itemSelecionado,
        detalhes: form.detalhes.trim() || undefined,
      })
      setProtocoloConfirmado(criada)
      window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const registrarNova = () => {
    setProtocoloConfirmado(null)
    setErroGeral(null)
    setErrosCampo({})
    setForm((prev) => ({
      ...prev,
      setorOcorrenciaId: setorQrReconhecido ? setorQrReconhecido.id : '',
      tipoObservacao: '',
      itemSelecionado: '',
      detalhes: '',
    }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const inputBase =
    'mt-1.5 block min-h-[44px] w-full rounded-xl border bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const classeInput = (campo: string) =>
    `${inputBase} ${errosCampo[campo] ? 'border-risk focus:border-risk focus:ring-risk/20' : 'border-line'}`

  return (
    <div className="min-h-screen w-full bg-page px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {/* Cabeçalho compacto mobile-first */}
        <header className="flex items-center justify-between gap-3 rounded-[22px] border border-line bg-card px-4 py-3 shadow-card sm:px-5">
          <div className="flex items-center gap-2.5">
            <OrbisMark className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-base font-bold leading-tight tracking-tight text-main">Orbis Segurança</p>
              <p className="text-[11px] font-medium text-muted">Registro Rápido via QR Code</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => definirTema(tema === 'light' ? 'dark' : 'light')}
            title={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            aria-label={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            className="btn-action flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body hover:border-line-strong hover:text-main"
          >
            {tema === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </header>

        <AnimatePresence mode="wait">
          {protocoloConfirmado ? (
            /* ==================== TELA DE CONFIRMAÇÃO ==================== */
            <motion.section
              key="confirmacao"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[26px] border border-success/35 bg-card p-6 text-center shadow-card sm:p-8"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint text-success">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-main">Observação registrada!</h1>
              <p className="mt-1.5 text-sm text-body">
                Obrigado por contribuir para a segurança de toda a fábrica. A equipe de EHS já recebeu o relato.
              </p>

              <div className="mt-5 rounded-2xl border border-line bg-subcard p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Número do Protocolo</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-main tabular-nums">
                  {protocoloConfirmado.numeroProtocolo}
                </p>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-subcard/60 px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Classificação</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-main">
                    {TIPO_OBSERVACAO_LABEL[protocoloConfirmado.tipoObservacao]}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-subcard/60 px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Área / Setor</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-main">
                    {protocoloConfirmado.nomeSetorOcorrencia ??
                      mapaSetores.get(protocoloConfirmado.setorOcorrenciaId)?.nome ??
                      'Setor informado'}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-subcard/60 px-3.5 py-2.5 sm:col-span-2">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Item Reportado</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-main">
                    {protocoloConfirmado.itemSelecionado}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={registrarNova}
                className="btn-action mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-6 py-3 text-sm font-bold text-anchor-text hover:opacity-95 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Registrar nova observação
              </button>
            </motion.section>
          ) : (
            /* ==================== FORMULÁRIO RÁPIDO MOBILE-FIRST ==================== */
            <motion.section
              key="formulario"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-[26px] border border-line bg-card p-5 shadow-card sm:p-6"
            >
              <div className="border-b border-line pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tom="sucesso">
                    <QrCode className="mr-1 h-3 w-3" />
                    Prevenção Ativa
                  </Badge>
                  {setorQrReconhecido && (
                    <Badge tom="info">
                      <MapPin className="mr-1 h-3 w-3" />
                      QR Code: {setorQrReconhecido.nome}
                    </Badge>
                  )}
                </div>
                <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-main">
                  Reportar Condição ou Comportamento
                </h1>
                <p className="mt-1 text-sm text-body">
                  Relate desvios antes que virem acidentes. Leva menos de 1 minuto.
                </p>
              </div>

              {erroSetores && (
                <div
                  role="alert"
                  className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warn/30 bg-warn-bg px-4 py-3 text-xs font-medium text-warn"
                >
                  <span>Não foi possível carregar os setores: {erroSetores}</span>
                  <button
                    type="button"
                    onClick={() => void carregarSetores()}
                    className="btn-action inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                </div>
              )}

              {erroGeral && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erroGeral}</span>
                </div>
              )}

              <form onSubmit={aoEnviar} noValidate className="mt-5 space-y-5">
                {/* Identificação do reportante */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Nome completo *</span>
                    <input
                      type="text"
                      maxLength={150}
                      autoComplete="name"
                      value={form.nomeReportante}
                      onChange={(e) => atualizarCampo('nomeReportante', e.target.value)}
                      placeholder="Ex.: Carlos Eduardo"
                      className={classeInput('nomeReportante')}
                    />
                    {errosCampo.nomeReportante && (
                      <span className="mt-1 block text-xs font-medium text-risk">
                        {errosCampo.nomeReportante}
                      </span>
                    )}
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Matrícula *</span>
                    <input
                      type="text"
                      maxLength={30}
                      value={form.matriculaReportante}
                      onChange={(e) => atualizarCampo('matriculaReportante', e.target.value)}
                      placeholder="Ex.: MAT-2026-0014"
                      className={`${classeInput('matriculaReportante')} font-mono uppercase tabular-nums`}
                    />
                    {errosCampo.matriculaReportante && (
                      <span className="mt-1 block text-xs font-medium text-risk">
                        {errosCampo.matriculaReportante}
                      </span>
                    )}
                  </label>
                </div>

                {/* Setores: onde trabalha vs. onde viu */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Setor onde trabalha *
                    </span>
                    {carregandoSetores ? (
                      <Skeleton className="mt-1.5 h-[44px] w-full rounded-xl" />
                    ) : (
                      <select
                        value={form.setorTrabalhoId}
                        onChange={(e) => atualizarCampo('setorTrabalhoId', e.target.value)}
                        className={classeInput('setorTrabalhoId')}
                      >
                        <option value="">Selecione seu setor...</option>
                        {setores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome}
                          </option>
                        ))}
                      </select>
                    )}
                    {errosCampo.setorTrabalhoId && (
                      <span className="mt-1 block text-xs font-medium text-risk">
                        {errosCampo.setorTrabalhoId}
                      </span>
                    )}
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Onde viu (Área / Setor) *
                    </span>
                    {carregandoSetores ? (
                      <Skeleton className="mt-1.5 h-[44px] w-full rounded-xl" />
                    ) : (
                      <select
                        value={form.setorOcorrenciaId}
                        onChange={(e) => atualizarCampo('setorOcorrenciaId', e.target.value)}
                        className={classeInput('setorOcorrenciaId')}
                      >
                        <option value="">Selecione onde observou...</option>
                        {setores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome}
                          </option>
                        ))}
                      </select>
                    )}
                    {errosCampo.setorOcorrenciaId && (
                      <span className="mt-1 block text-xs font-medium text-risk">
                        {errosCampo.setorOcorrenciaId}
                      </span>
                    )}
                  </label>
                </div>

                {/* Tipo: 2 cards grandes */}
                <div>
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Tipo de Observação *
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => selecionarTipo('UNSAFE_CONDITION')}
                      aria-pressed={form.tipoObservacao === 'UNSAFE_CONDITION'}
                      className={`btn-action flex items-start gap-3.5 rounded-2xl border p-4 text-left ${
                        form.tipoObservacao === 'UNSAFE_CONDITION'
                          ? 'border-anchor bg-warn-bg/60 ring-2 ring-anchor/25'
                          : 'border-line bg-subcard hover:border-line-strong'
                      }`}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warn-bg text-[#F59E0B]">
                        <AlertTriangle className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-main">Condição Insegura</span>
                        <span className="mt-0.5 block text-xs text-body">
                          Ambiente, piso, máquina, vazamento, 5S ou estrutura
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => selecionarTipo('UNSAFE_ACT')}
                      aria-pressed={form.tipoObservacao === 'UNSAFE_ACT'}
                      className={`btn-action flex items-start gap-3.5 rounded-2xl border p-4 text-left ${
                        form.tipoObservacao === 'UNSAFE_ACT'
                          ? 'border-anchor bg-sky-500/10 ring-2 ring-anchor/25'
                          : 'border-line bg-subcard hover:border-line-strong'
                      }`}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-accent">
                        <ShieldAlert className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-main">Comportamento Inseguro</span>
                        <span className="mt-0.5 block text-xs text-body">
                          Uso de EPI, LOTO, postura, trânsito ou procedimento
                        </span>
                      </span>
                    </button>
                  </div>
                  {errosCampo.tipoObservacao && (
                    <span className="mt-1.5 block text-xs font-medium text-risk">
                      {errosCampo.tipoObservacao}
                    </span>
                  )}
                </div>

                {/* Lista dinâmica conforme tipo escolhido */}
                {form.tipoObservacao && (
                  <motion.div
                    key={form.tipoObservacao}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      {form.tipoObservacao === 'UNSAFE_CONDITION'
                        ? 'Qual condição insegura você observou? *'
                        : 'Qual comportamento inseguro você observou? *'}
                    </span>

                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {listaItens.map((item) => {
                        const selecionado = form.itemSelecionado === item
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => atualizarCampo('itemSelecionado', item)}
                            aria-pressed={selecionado}
                            className={`btn-table-action flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold ${
                              selecionado
                                ? 'border-anchor bg-anchor text-anchor-text shadow-sm'
                                : 'border-line bg-subcard text-main'
                            }`}
                          >
                            <span>{item}</span>
                            {selecionado && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                    {errosCampo.itemSelecionado && (
                      <span className="mt-1.5 block text-xs font-medium text-risk">
                        {errosCampo.itemSelecionado}
                      </span>
                    )}
                  </motion.div>
                )}

                {/* Observação rápida (opcional) */}
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Observação rápida (opcional)
                  </span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.detalhes}
                    onChange={(e) => atualizarCampo('detalhes', e.target.value)}
                    placeholder="Ex.: Próximo à linha 2, corredor B — óleo vazando da prensa hidráulica..."
                    className={classeInput('detalhes')}
                  />
                </label>

                <button
                  type="submit"
                  disabled={enviando}
                  className="btn-action inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-anchor px-6 py-3 text-sm font-bold text-anchor-text hover:opacity-95 disabled:opacity-60"
                >
                  {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {enviando ? 'Enviando registro...' : 'Enviar Observação de Segurança'}
                </button>
              </form>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
