import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  ExternalLink,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Triangle,
  X,
} from 'lucide-react'
import {
  cacheKeyObservacoes,
  cacheKeyPiramide,
  cacheKeySetores,
  getErrorMessage,
  getObservacoes,
  getPiramideBird,
  getSetores,
  peekCache,
} from '../services/api'
import type {
  Observacao,
  PiramideBirdResponse,
  Setor,
  StatusObservacao,
  TipoObservacao,
} from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, CardHeader, SeloFiltroAtivo } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalQrCodesSetores } from '../components/seguranca/ModalQrCodesSetores'
import { ModalTratarObservacao } from '../components/seguranca/ModalTratarObservacao'
import {
  STATUS_OBSERVACAO_LABEL,
  STATUS_OBSERVACAO_OPCOES,
  STATUS_OBSERVACAO_TOM,
  TIPO_OBSERVACAO_LABEL,
  TIPO_OBSERVACAO_TOM,
} from '../utils/observacoes'
import { formatarDataHoraBr } from '../utils/acidentes'
import { formatarNumero, formatarPercentual, pluralizar } from '../utils/format'
import { rolarParaSecao } from '../utils/scroll'

function mascararDataBr(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 8)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`
}

function dataBrParaIso(dataBr: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dataBr.trim())
  if (!match) return ''
  const [, dia, mes, ano] = match
  const d = Number(dia)
  const m = Number(mes)
  const a = Number(ano)
  if (m < 1 || m > 12 || d < 1 || d > 31) return ''
  return `${a}-${mes}-${dia}`
}

export default function PiramideBird() {
  const tabelaRef = useRef<HTMLDivElement | null>(null)

  // Filtro de período da Pirâmide de Bird (dd/mm/aaaa na UI, YYYY-MM-DD na API)
  const [dataInicioBr, setDataInicioBr] = useState('')
  const [dataFimBr, setDataFimBr] = useState('')
  const dataInicio = dataBrParaIso(dataInicioBr)
  const dataFim = dataBrParaIso(dataFimBr)
  const [piramide, setPiramide] = useState<PiramideBirdResponse | null>(() =>
    peekCache<PiramideBirdResponse>(cacheKeyPiramide({}))
  )
  const [carregandoPiramide, setCarregandoPiramide] = useState<boolean>(
    () => peekCache<PiramideBirdResponse>(cacheKeyPiramide({})) === null
  )
  const [erroPiramide, setErroPiramide] = useState<string | null>(null)

  // Observações e setores
  const [observacoes, setObservacoes] = useState<Observacao[]>(() => {
    const cached = peekCache<Observacao[]>(cacheKeyObservacoes())
    return cached ? [...cached].sort((a, b) => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? '')) : []
  })
  const [carregandoObs, setCarregandoObs] = useState<boolean>(
    () => peekCache<Observacao[]>(cacheKeyObservacoes()) === null
  )
  const [erroObs, setErroObs] = useState<string | null>(null)
  const [setores, setSetores] = useState<Setor[]>(() => peekCache<Setor[]>(cacheKeySetores()) ?? [])

  // Filtros da tabela de observações
  const [busca, setBusca] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState<'' | TipoObservacao>('')
  const [statusFiltro, setStatusFiltro] = useState<'' | StatusObservacao>('')
  const [setorFiltro, setSetorFiltro] = useState('')

  // Modais e notificações
  const [modalQrAberto, setModalQrAberto] = useState(false)
  const [tratando, setTratando] = useState<Observacao | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const carregarPiramide = useCallback(async (inicio: string, fim: string, forcar = false) => {
    const filtros = { dataInicio: inicio, dataFim: fim }
    const temCache = !forcar && peekCache<PiramideBirdResponse>(cacheKeyPiramide(filtros)) !== null
    if (!temCache) setCarregandoPiramide(true)
    setErroPiramide(null)
    try {
      setPiramide(await getPiramideBird(filtros, forcar))
    } catch (e) {
      setErroPiramide(getErrorMessage(e))
    } finally {
      setCarregandoPiramide(false)
    }
  }, [])

  const carregarObservacoes = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<Observacao[]>(cacheKeyObservacoes()) !== null
    if (!temCache) setCarregandoObs(true)
    setErroObs(null)
    try {
      const lista = await getObservacoes(forcar)
      const ordenada = [...lista].sort((a, b) => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? ''))
      setObservacoes(ordenada)
    } catch (e) {
      setErroObs(getErrorMessage(e))
    } finally {
      setCarregandoObs(false)
    }
  }, [])

  useEffect(() => {
    void carregarPiramide('', '')
    void carregarObservacoes()
    void getSetores()
      .then(setSetores)
      .catch(() => { })
  }, [carregarPiramide, carregarObservacoes])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const mapaSetores = useMemo(() => {
    const m = new Map<string, Setor>()
    for (const s of setores) m.set(s.id, s)
    return m
  }, [setores])

  const nomeSetor = useCallback(
    (id: string, fallback?: string) => fallback || mapaSetores.get(id)?.nome || 'Setor',
    [mapaSetores]
  )

  const resumoObs = useMemo(() => {
    const abertas = observacoes.filter((o) => o.status === 'OPEN').length
    const condicoes = observacoes.filter((o) => o.tipoObservacao === 'UNSAFE_CONDITION').length
    const comportamentos = observacoes.filter((o) => o.tipoObservacao === 'UNSAFE_ACT').length
    const resolvidas = observacoes.filter((o) => o.status === 'RESOLVED').length
    return { abertas, condicoes, comportamentos, resolvidas }
  }, [observacoes])

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return observacoes.filter((o) => {
      if (tipoFiltro && o.tipoObservacao !== tipoFiltro) return false
      if (statusFiltro && o.status !== statusFiltro) return false
      if (setorFiltro && o.setorOcorrenciaId !== setorFiltro) return false
      if (!termo) return true
      return (
        o.numeroProtocolo.toLowerCase().includes(termo) ||
        o.nomeReportante.toLowerCase().includes(termo) ||
        o.matriculaReportante.toLowerCase().includes(termo) ||
        o.itemSelecionado.toLowerCase().includes(termo) ||
        (o.detalhes ?? '').toLowerCase().includes(termo)
      )
    })
  }, [observacoes, busca, tipoFiltro, statusFiltro, setorFiltro])

  const temFiltroAtivo = Boolean(busca.trim() || tipoFiltro || statusFiltro || setorFiltro)

  const limparFiltrosTabela = () => {
    setBusca('')
    setTipoFiltro('')
    setStatusFiltro('')
    setSetorFiltro('')
  }

  const limparPeriodo = () => {
    setDataInicioBr('')
    setDataFimBr('')
    void carregarPiramide('', '')
  }

  const selecionarCardTipo = (alvo: TipoObservacao) => {
    const jaAtivo = tipoFiltro === alvo && !statusFiltro
    setStatusFiltro('')
    setTipoFiltro(jaAtivo ? '' : alvo)
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardStatus = (alvo: StatusObservacao) => {
    const jaAtivo = statusFiltro === alvo && !tipoFiltro
    setTipoFiltro('')
    setStatusFiltro(jaAtivo ? '' : alvo)
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardTodos = () => {
    setTipoFiltro('')
    setStatusFiltro('')
    rolarParaSecao(tabelaRef.current)
  }

  const aoTratarSucesso = (atualizada: Observacao) => {
    setToast(
      `Observação ${atualizada.numeroProtocolo} atualizada para "${STATUS_OBSERVACAO_LABEL[atualizada.status]}".`
    )
    void carregarObservacoes()
    void carregarPiramide(dataInicio, dataFim)
  }

  const totalPiramide = piramide
    ? piramide.acidentesComAfastamentoEFatais +
      piramide.acidentesSemAfastamento +
      piramide.quaseAcidentes +
      piramide.totalBaseDesvios
    : 0

  const pctBase =
    piramide && totalPiramide > 0 ? (piramide.totalBaseDesvios / totalPiramide) * 100 : 0

  const maxCamada = piramide
    ? Math.max(
        1,
        piramide.acidentesComAfastamentoEFatais,
        piramide.acidentesSemAfastamento,
        piramide.quaseAcidentes,
        piramide.totalBaseDesvios
      )
    : 1

  const larguraProporcional = (valor: number): number => {
    if (valor <= 0) return 26
    return Math.round(28 + (valor / maxCamada) * 72)
  }

  const piramideInvertida = Boolean(
    piramide &&
      totalPiramide > 0 &&
      piramide.totalBaseDesvios <
        piramide.acidentesComAfastamentoEFatais + piramide.acidentesSemAfastamento + piramide.quaseAcidentes
  )

  const inputCls =
    'w-full rounded-xl border border-line bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const inputDateCls =
    'mt-1 block w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-mono tabular-nums text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            role="status"
            className="fixed top-4 right-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl border border-success/30 bg-card px-4 py-3 text-sm font-semibold text-main shadow-hover sm:top-5 sm:right-6 sm:left-auto sm:max-w-md"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Fechar notificação"
              className="ml-2 text-muted hover:text-main"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Ações */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">
            Pirâmide de Bird &amp; Observações
          </h1>
          <p className="mt-0.5 text-sm text-body">
            Captura de desvios em campo via QR Code, condições/comportamentos inseguros e estratificação preventiva
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
          <a
            href="/reportar"
            target="_blank"
            rel="noreferrer"
            className="btn-action group inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-bold text-main shadow-card hover:border-line-strong sm:flex-initial sm:px-5"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-accent transition-transform duration-150 group-hover:translate-x-0.5" />
            Abrir /reportar
          </a>
          <button
            type="button"
            onClick={() => setModalQrAberto(true)}
            className="btn-action inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-anchor px-4 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:flex-initial sm:px-5"
          >
            <QrCode className="h-4 w-4 shrink-0" />
            QR Codes dos Setores
          </button>
        </div>
      </div>

      {/* ==================== PIRÂMIDE DE BIRD (4 CAMADAS) ==================== */}
      <Card className="min-w-0 p-[22px]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-main">
              <Triangle className="h-4 w-4 text-accent" />
              Pirâmide de Segurança de Bird
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Relação entre desvios da base (QR Code), quase-acidentes e ocorrências reais no período
            </p>
          </div>

          <form
            className="grid w-full min-w-0 grid-cols-2 items-end gap-2.5 sm:flex sm:w-auto sm:flex-wrap"
            onSubmit={(e) => {
              e.preventDefault()
              void carregarPiramide(dataInicio, dataFim)
            }}
          >
            <label className="text-xs font-medium uppercase tracking-wide text-muted">
              Data início
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="dd/mm/aaaa"
                value={dataInicioBr}
                onChange={(e) => setDataInicioBr(mascararDataBr(e.target.value))}
                className={inputDateCls}
              />
            </label>
            <label className="text-xs font-medium uppercase tracking-wide text-muted">
              Data fim
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="dd/mm/aaaa"
                value={dataFimBr}
                onChange={(e) => setDataFimBr(mascararDataBr(e.target.value))}
                className={inputDateCls}
              />
            </label>
            <button
              type="submit"
              className="btn-action rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95"
            >
              Filtrar
            </button>
            <button
              type="button"
              onClick={limparPeriodo}
              className="btn-action rounded-full border border-line bg-subcard px-4 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong"
            >
              Limpar
            </button>
          </form>
        </div>

        {erroPiramide && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
          >
            <span>{erroPiramide}</span>
            <button
              type="button"
              onClick={() => void carregarPiramide(dataInicio, dataFim, true)}
              className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
              Tentar novamente
            </button>
          </div>
        )}

        {carregandoPiramide ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center gap-2.5 lg:col-span-7">
              <Skeleton className="h-14 w-[34%] rounded-xl" />
              <Skeleton className="h-14 w-[54%] rounded-xl" />
              <Skeleton className="h-14 w-[76%] rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
            <div className="space-y-3 lg:col-span-5">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          </div>
        ) : piramide ? (
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Pirâmide com larguras proporcionais aos valores reais */}
            <div className="flex flex-col items-center gap-2.5 lg:col-span-7">
              <div className="mb-1 flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>Largura de cada faixa proporcional à quantidade real no período</span>
                {piramideInvertida && (
                  <Badge tom="perigo">Pirâmide invertida: subnotificação na base</Badge>
                )}
              </div>

              {/* Topo — #EF4444 */}
              <div className="flex w-full justify-center">
                <div
                  style={{ width: `${larguraProporcional(piramide.acidentesComAfastamentoEFatais)}%` }}
                  className="flex min-h-[64px] min-w-[210px] flex-col items-center justify-center rounded-2xl bg-[#EF4444] px-4 py-2.5 text-center text-white shadow-sm transition-all duration-300"
                >
                  <span className="text-2xl font-bold leading-none tabular-nums">
                    {formatarNumero(piramide.acidentesComAfastamentoEFatais)}
                  </span>
                  <span className="mt-1 text-[11px] font-bold leading-tight">
                    Afastamento / Fatais
                  </span>
                </div>
              </div>

              {/* Nível 2 — #F59E0B */}
              <div className="flex w-full justify-center">
                <div
                  style={{ width: `${larguraProporcional(piramide.acidentesSemAfastamento)}%` }}
                  className="flex min-h-[64px] min-w-[210px] flex-col items-center justify-center rounded-2xl bg-[#F59E0B] px-4 py-2.5 text-center text-[#0B2545] shadow-sm transition-all duration-300"
                >
                  <span className="text-2xl font-bold leading-none tabular-nums">
                    {formatarNumero(piramide.acidentesSemAfastamento)}
                  </span>
                  <span className="mt-1 text-[11px] font-bold leading-tight">
                    Acidentes sem Afastamento
                  </span>
                </div>
              </div>

              {/* Nível 3 — #38BDF8 */}
              <div className="flex w-full justify-center">
                <div
                  style={{ width: `${larguraProporcional(piramide.quaseAcidentes)}%` }}
                  className="flex min-h-[64px] min-w-[210px] flex-col items-center justify-center rounded-2xl bg-[#38BDF8] px-4 py-2.5 text-center text-[#0B2545] shadow-sm transition-all duration-300"
                >
                  <span className="text-2xl font-bold leading-none tabular-nums">
                    {formatarNumero(piramide.quaseAcidentes)}
                  </span>
                  <span className="mt-1 text-[11px] font-bold leading-tight">Quase-Acidentes</span>
                </div>
              </div>

              {/* Base — #10B981 */}
              <button
                type="button"
                onClick={selecionarCardTodos}
                className="flex w-full justify-center focus-visible:outline-none"
                title="Ver observações da base na tabela abaixo"
              >
                <div
                  style={{ width: `${larguraProporcional(piramide.totalBaseDesvios)}%` }}
                  className="flex min-h-[78px] min-w-[230px] flex-col items-center justify-center rounded-2xl bg-[#10B981] px-4 py-3 text-center text-white shadow-sm transition-all duration-300 hover:brightness-105"
                >
                  <span className="text-3xl font-bold leading-none tabular-nums">
                    {formatarNumero(piramide.totalBaseDesvios)}
                  </span>
                  <span className="mt-1 text-xs font-bold leading-tight">
                    Condições e Comportamentos Inseguros
                  </span>
                  <span className="mt-1 text-[11px] font-semibold text-white/90 tabular-nums">
                    {`${pluralizar(piramide.condicoesInseguras, 'Condição', 'Condições')} · ${pluralizar(
                      piramide.comportamentosInseguros,
                      'Comportamento',
                      'Comportamentos'
                    )}`}
                  </span>
                </div>
              </button>
            </div>

            {/* Painel lateral de detalhamento da Pirâmide */}
            <div className="space-y-3 lg:col-span-5">
              <div className="rounded-2xl border border-line bg-subcard p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Participação da Base Preventiva
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-bold tracking-tight text-main tabular-nums">
                    {formatarPercentual(pctBase)}
                  </span>
                  <span className="text-xs text-muted tabular-nums">
                    {`de ${pluralizar(totalPiramide, 'evento registrado', 'eventos registrados')}`}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-body">
                  Quanto maior a captura na base (desvios via QR Code), maior a prevenção antes de ocorrências graves.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-subcard p-3.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                  <p className="mt-2 text-xs font-semibold text-body">Condições Inseguras</p>
                  <p className="mt-0.5 font-mono text-2xl font-bold text-main tabular-nums">
                    {formatarNumero(piramide.condicoesInseguras)}
                  </p>
                </div>

                <div className="rounded-2xl border border-line bg-subcard p-3.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
                  <p className="mt-2 text-xs font-semibold text-body">Comportamentos</p>
                  <p className="mt-0.5 font-mono text-2xl font-bold text-main tabular-nums">
                    {formatarNumero(piramide.comportamentosInseguros)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-subcard p-3.5 text-xs">
                <div className="flex items-center justify-between py-1">
                  <span className="flex items-center gap-2 font-medium text-body">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
                    Com Afastamento / Fatais
                  </span>
                  <strong className="font-mono text-main tabular-nums">
                    {formatarNumero(piramide.acidentesComAfastamentoEFatais)}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-t border-line py-1">
                  <span className="flex items-center gap-2 font-medium text-body">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    Sem Afastamento
                  </span>
                  <strong className="font-mono text-main tabular-nums">
                    {formatarNumero(piramide.acidentesSemAfastamento)}
                  </strong>
                </div>
                <div className="flex items-center justify-between border-t border-line py-1">
                  <span className="flex items-center gap-2 font-medium text-body">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
                    Quase-Acidentes
                  </span>
                  <strong className="font-mono text-main tabular-nums">
                    {formatarNumero(piramide.quaseAcidentes)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      {/* ==================== CARDS INTERATIVOS DAS OBSERVAÇÕES ==================== */}
      {(!erroObs || observacoes.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {carregandoObs ? (
            Array.from({ length: 4 }, (_, i) => (
              <Card key={i} className="flex h-full min-w-0 flex-col gap-3 p-[18px]">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-36" />
              </Card>
            ))
          ) : (
            <>
              <Card
                destaque
                ativo={!tipoFiltro && !statusFiltro}
                onClick={selecionarCardTodos}
                ariaLabel="Exibir todas as observações"
                className="flex h-full min-w-0 flex-col justify-between p-[18px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <IconBox icon={ClipboardList} cor="sky" />
                    {!tipoFiltro && !statusFiltro && <SeloFiltroAtivo destaque rotulo="Todas" />}
                  </div>
                  <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">
                    Observações Capturadas
                  </p>
                  <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                    {formatarNumero(observacoes.length)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-[var(--featured-label)] tabular-nums">
                  {pluralizar(resumoObs.resolvidas, 'resolvida', 'resolvidas')}
                </p>
              </Card>

              <Card
                ativo={statusFiltro === 'OPEN' && !tipoFiltro}
                onClick={() => selecionarCardStatus('OPEN')}
                ariaLabel="Filtrar observações abertas"
                className="flex h-full min-w-0 flex-col justify-between p-[18px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <IconBox icon={AlertTriangle} cor={resumoObs.abertas > 0 ? 'amber' : 'emerald'} />
                    {statusFiltro === 'OPEN' && !tipoFiltro && <SeloFiltroAtivo />}
                  </div>
                  <p className="mt-3 text-[12.5px] font-semibold text-body">Abertas (Pendentes)</p>
                  <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                    {formatarNumero(resumoObs.abertas)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-muted">Aguardando triagem ou plano de ação</p>
              </Card>

              <Card
                ativo={tipoFiltro === 'UNSAFE_CONDITION' && !statusFiltro}
                onClick={() => selecionarCardTipo('UNSAFE_CONDITION')}
                ariaLabel="Filtrar condições inseguras"
                className="flex h-full min-w-0 flex-col justify-between p-[18px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <IconBox icon={AlertTriangle} cor="amber" />
                    {tipoFiltro === 'UNSAFE_CONDITION' && !statusFiltro && <SeloFiltroAtivo />}
                  </div>
                  <p className="mt-3 text-[12.5px] font-semibold text-body">Condições Inseguras</p>
                  <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                    {formatarNumero(resumoObs.condicoes)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-muted">Desvios físicos, máquinas e ambiente</p>
              </Card>

              <Card
                ativo={tipoFiltro === 'UNSAFE_ACT' && !statusFiltro}
                onClick={() => selecionarCardTipo('UNSAFE_ACT')}
                ariaLabel="Filtrar comportamentos inseguros"
                className="flex h-full min-w-0 flex-col justify-between p-[18px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <IconBox icon={ShieldAlert} cor="sky" />
                    {tipoFiltro === 'UNSAFE_ACT' && !statusFiltro && <SeloFiltroAtivo />}
                  </div>
                  <p className="mt-3 text-[12.5px] font-semibold text-body">Comportamentos Inseguros</p>
                  <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                    {formatarNumero(resumoObs.comportamentos)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-muted">Atos inseguros, EPI e procedimentos</p>
              </Card>
            </>
          )}
        </div>
      )}

      {/* ==================== FILTROS E TABELA DE OBSERVAÇÕES ==================== */}
      <div ref={tabelaRef} className="flex min-w-0 scroll-mt-4 flex-col gap-4">
        <Card className="min-w-0 p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por protocolo, reportante, matrícula ou item..."
                aria-label="Buscar observações"
                className={`${inputCls} pr-9 pl-10`}
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca('')}
                  aria-label="Limpar busca"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="lg:col-span-2">
              <select
                value={tipoFiltro}
                onChange={(e) => setTipoFiltro(e.target.value as '' | TipoObservacao)}
                aria-label="Filtrar por tipo de observação"
                className={inputCls}
              >
                <option value="">Todos os tipos</option>
                <option value="UNSAFE_CONDITION">Condição Insegura</option>
                <option value="UNSAFE_ACT">Comportamento Inseguro</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value as '' | StatusObservacao)}
                aria-label="Filtrar por status da observação"
                className={inputCls}
              >
                <option value="">Todos os status</option>
                {STATUS_OBSERVACAO_OPCOES.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={setorFiltro}
                onChange={(e) => setSetorFiltro(e.target.value)}
                aria-label="Filtrar por setor onde ocorreu"
                className={inputCls}
              >
                <option value="">Todos os setores</option>
                {setores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end lg:col-span-2">
              <button
                type="button"
                onClick={limparFiltrosTabela}
                disabled={!temFiltroAtivo}
                className="btn-action w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
              >
                Limpar filtros
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
            {carregandoObs ? (
              <Skeleton className="h-4 w-48" />
            ) : (
              <span className="tabular-nums">
                Exibindo <strong className="font-semibold text-main">{formatarNumero(filtradas.length)}</strong> de{' '}
                <strong className="font-semibold text-main">{formatarNumero(observacoes.length)}</strong>{' '}
                {pluralizar(observacoes.length, 'observação', 'observações', false)}
              </span>
            )}
            {temFiltroAtivo && !carregandoObs && (
              <button
                type="button"
                onClick={limparFiltrosTabela}
                className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
              >
                <X className="h-3 w-3" />
                Limpar filtro
              </button>
            )}
          </div>
        </Card>

        {erroObs && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
          >
            <span>{erroObs}</span>
            <button
              type="button"
              onClick={() => void carregarObservacoes(true)}
              className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
              Tentar novamente
            </button>
          </div>
        )}

        <Card className="min-w-0 overflow-hidden p-0">
          <div className="border-b border-line px-5 pt-4 pb-1">
            <CardHeader
              titulo="Observações de Segurança (Base da Pirâmide)"
              subtitulo="Registros enviados pelos colaboradores via QR Code nos setores"
            />
          </div>

          <TabelaResponsiva>
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-subcard/60">
                  {[
                    'Data / Protocolo',
                    'Tipo & Item',
                    'Onde Ocorreu',
                    'Reportante',
                    'Status',
                    'Ação Tomada',
                    'Ação',
                  ].map((col) => (
                    <th
                      key={col}
                      className={`px-4 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${col === 'Ação' ? 'text-right' : ''
                        }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {carregandoObs &&
                  Array.from({ length: 5 }, (_, i) => (
                    <tr key={i} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-4">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="mt-1.5 h-3 w-24" />
                      </td>
                      <td className="px-4 py-4">
                        <Skeleton className="h-5 w-28 rounded-full" />
                        <Skeleton className="mt-1.5 h-4 w-44" />
                      </td>
                      <td className="px-4 py-4">
                        <Skeleton className="h-4 w-28" />
                      </td>
                      <td className="px-4 py-4">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="mt-1.5 h-3 w-20" />
                      </td>
                      <td className="px-4 py-4">
                        <Skeleton className="h-5 w-20 rounded-full" />
                      </td>
                      <td className="px-4 py-4">
                        <Skeleton className="h-4 w-36" />
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Skeleton className="ml-auto h-7 w-24 rounded-full" />
                      </td>
                    </tr>
                  ))}

                {!carregandoObs && !erroObs && filtradas.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted">
                        <QrCode className="h-8 w-8 opacity-50" />
                        <p className="text-sm font-medium">Nenhuma observação encontrada</p>
                        {temFiltroAtivo && (
                          <button
                            type="button"
                            onClick={limparFiltrosTabela}
                            className="btn-action mt-1 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                          >
                            Limpar filtros
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}

                {!carregandoObs &&
                  filtradas.map((obs) => (
                    <tr
                      key={obs.id}
                      onClick={() => setTratando(obs)}
                      className="cursor-pointer border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                    >
                      <td className="px-4 py-3.5 tabular-nums">
                        <p className="text-sm font-semibold text-main">{formatarDataHoraBr(obs.criadoEm)}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted">{obs.numeroProtocolo}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <Badge tom={TIPO_OBSERVACAO_TOM[obs.tipoObservacao]}>
                          {TIPO_OBSERVACAO_LABEL[obs.tipoObservacao]}
                        </Badge>
                        <p className="mt-1.5 text-sm font-semibold text-main">{obs.itemSelecionado}</p>
                        {obs.detalhes && (
                          <p title={obs.detalhes} className="mt-0.5 truncate text-xs text-muted">
                            {obs.detalhes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-body">
                        {nomeSetor(obs.setorOcorrenciaId, obs.nomeSetorOcorrencia)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-sm font-semibold text-main">{obs.nomeReportante}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                          {obs.matriculaReportante} · {nomeSetor(obs.setorTrabalhoId, obs.nomeSetorTrabalho)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tom={STATUS_OBSERVACAO_TOM[obs.status]}>
                          {STATUS_OBSERVACAO_LABEL[obs.status]}
                        </Badge>
                      </td>
                      <td className="max-w-[220px] px-4 py-3.5">
                        {obs.acaoTomada ? (
                          <p title={obs.acaoTomada} className="truncate text-xs text-body">
                            {obs.acaoTomada}
                          </p>
                        ) : (
                          <span className="text-sm text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setTratando(obs)
                          }}
                          className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                        >
                          <CheckSquare className="h-3.5 w-3.5 text-accent transition-transform duration-150 group-hover:scale-110" />
                          Tratar
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </TabelaResponsiva>
        </Card>
      </div>

      {/* Modais */}
      <ModalQrCodesSetores
        aberto={modalQrAberto}
        setores={setores}
        onFechar={() => setModalQrAberto(false)}
      />

      <ModalTratarObservacao
        observacao={tratando}
        nomeSetorOcorrencia={
          tratando ? nomeSetor(tratando.setorOcorrenciaId, tratando.nomeSetorOcorrencia) : ''
        }
        nomeSetorTrabalho={
          tratando ? nomeSetor(tratando.setorTrabalhoId, tratando.nomeSetorTrabalho) : ''
        }
        onFechar={() => setTratando(null)}
        onSucesso={aoTratarSucesso}
      />
    </div>
  )
}
