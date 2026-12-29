import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Hash,
  IdCard,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import {
  cacheKeyCarteirinha,
  cacheKeyColaboradores,
  cacheKeyTreinamentosCatalogo,
  getCarteirinhaTreinamento,
  getColaboradores,
  getErrorMessage,
  getTreinamentosCatalogo,
  peekCache,
} from '../services/api'
import type {
  CarteirinhaTreinamento,
  Colaborador,
  Page,
  TreinamentoCatalogo,
} from '../services/api'
import { obterIniciais, useAuth } from '../contexts/auth'
import { formatarDataBr, hojeIso } from '../utils/colaboradores'
import { formatarNumero } from '../utils/format'
import {
  STATUS_TREINAMENTO_LABEL,
  STATUS_TREINAMENTO_TOM,
  formatarCargaHoraria,
  formatarValidadeMeses,
} from '../utils/treinamentos'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { OrbisMark } from '../components/ui/OrbisLogo'
import { PaginacaoTabela } from '../components/ui/PaginacaoTabela'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovaNr } from '../components/treinamentos/ModalNovaNr'
import { ModalRegistrarTreinamento } from '../components/treinamentos/ModalRegistrarTreinamento'

type AbaTreinamentos = 'CATALOGO' | 'CARTEIRINHA'
const TAMANHO_PAGINA_CATALOGO = 10

export default function Treinamentos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const isSupervisor = user?.papel === 'SUPERVISOR'

  const colaboradorUrl = searchParams.get('colaboradorId') ?? ''
  const [abaAtiva, setAbaAtiva] = useState<AbaTreinamentos>(() => {
    const abaParam = (searchParams.get('aba') ?? '').toUpperCase()
    if (abaParam === 'CATALOGO') return 'CATALOGO'
    if (abaParam === 'CARTEIRINHA' || colaboradorUrl) return 'CARTEIRINHA'
    return 'CARTEIRINHA'
  })

  // Catálogo de NRs
  const [catalogo, setCatalogo] = useState<TreinamentoCatalogo[]>(
    () => peekCache<TreinamentoCatalogo[]>(cacheKeyTreinamentosCatalogo()) ?? []
  )
  const [carregandoCatalogo, setCarregandoCatalogo] = useState<boolean>(
    () => peekCache<TreinamentoCatalogo[]>(cacheKeyTreinamentosCatalogo()) === null
  )
  const [erroCatalogo, setErroCatalogo] = useState<string | null>(null)
  const [buscaCatalogo, setBuscaCatalogo] = useState('')
  const [paginaCatalogo, setPaginaCatalogo] = useState(0)

  // Colaboradores (select da carteirinha + modal de registro)
  const [colaboradores, setColaboradores] = useState<Colaborador[]>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 }))?.content ?? []
  )
  const [carregandoColab, setCarregandoColab] = useState<boolean>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 })) === null
  )
  const [erroColab, setErroColab] = useState<string | null>(null)

  // Carteirinha digital selecionada
  const [colaboradorSelecionadoId, setColaboradorSelecionadoId] = useState<string>(colaboradorUrl)
  const [carteirinha, setCarteirinha] = useState<CarteirinhaTreinamento | null>(() =>
    colaboradorUrl ? peekCache<CarteirinhaTreinamento>(cacheKeyCarteirinha(colaboradorUrl)) : null
  )
  const [carregandoCarteirinha, setCarregandoCarteirinha] = useState<boolean>(false)
  const [erroCarteirinha, setErroCarteirinha] = useState<string | null>(null)

  // Modais e notificações
  const [modalNovaNrAberto, setModalNovaNrAberto] = useState(false)
  const [modalRegistrarAberto, setModalRegistrarAberto] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const carregarCatalogo = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<TreinamentoCatalogo[]>(cacheKeyTreinamentosCatalogo()) !== null
    if (!temCache) setCarregandoCatalogo(true)
    setErroCatalogo(null)
    try {
      const lista = await getTreinamentosCatalogo(forcar)
      const ordenada = [...lista].sort((a, b) => a.codigoNr.localeCompare(b.codigoNr))
      setCatalogo(ordenada)
    } catch (e) {
      setErroCatalogo(getErrorMessage(e))
    } finally {
      setCarregandoCatalogo(false)
    }
  }, [])

  const carregarColaboradores = useCallback(async (forcar = false) => {
    const temCache =
      !forcar && peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 })) !== null
    if (!temCache) setCarregandoColab(true)
    setErroColab(null)
    try {
      const pag = await getColaboradores({ page: 0, size: 1000 }, forcar)
      const ativosPrimeiro = [...(pag.content ?? [])].sort((a, b) =>
        a.nomeCompleto.localeCompare(b.nomeCompleto)
      )
      setColaboradores(ativosPrimeiro)
    } catch (e) {
      setErroColab(getErrorMessage(e))
    } finally {
      setCarregandoColab(false)
    }
  }, [])

  const carregarCarteirinha = useCallback(async (colaboradorId: string, forcar = false) => {
    if (!colaboradorId) {
      setCarteirinha(null)
      setErroCarteirinha(null)
      return
    }
    const temCache = !forcar && peekCache<CarteirinhaTreinamento>(cacheKeyCarteirinha(colaboradorId)) !== null
    if (!temCache) setCarregandoCarteirinha(true)
    setErroCarteirinha(null)
    try {
      const dados = await getCarteirinhaTreinamento(colaboradorId, forcar)
      setCarteirinha(dados)
    } catch (e) {
      setCarteirinha(null)
      setErroCarteirinha(getErrorMessage(e))
    } finally {
      setCarregandoCarteirinha(false)
    }
  }, [])

  useEffect(() => {
    void carregarCatalogo()
    void carregarColaboradores()
  }, [carregarCatalogo, carregarColaboradores])

  useEffect(() => {
    void carregarCarteirinha(colaboradorSelecionadoId)
  }, [colaboradorSelecionadoId, carregarCarteirinha])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const trocarAba = (novaAba: AbaTreinamentos) => {
    setAbaAtiva(novaAba)
    const params = new URLSearchParams()
    params.set('aba', novaAba)
    if (novaAba === 'CARTEIRINHA' && colaboradorSelecionadoId) {
      params.set('colaboradorId', colaboradorSelecionadoId)
    }
    setSearchParams(params, { replace: true })
  }

  const selecionarColaborador = (id: string) => {
    setColaboradorSelecionadoId(id)
    const params = new URLSearchParams()
    params.set('aba', 'CARTEIRINHA')
    if (id) params.set('colaboradorId', id)
    setSearchParams(params, { replace: true })
  }

  const catalogoFiltrado = useMemo(() => {
    const termo = buscaCatalogo.trim().toLowerCase()
    if (!termo) return catalogo
    return catalogo.filter(
      (item) =>
        item.codigoNr.toLowerCase().includes(termo) ||
        item.nome.toLowerCase().includes(termo)
    )
  }, [catalogo, buscaCatalogo])

  const totalPaginasCatalogo = Math.max(
    1,
    Math.ceil(catalogoFiltrado.length / TAMANHO_PAGINA_CATALOGO)
  )
  const paginaSegura = Math.min(paginaCatalogo, totalPaginasCatalogo - 1)
  const catalogoPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA_CATALOGO
    return catalogoFiltrado.slice(inicio, inicio + TAMANHO_PAGINA_CATALOGO)
  }, [catalogoFiltrado, paginaSegura])

  const resumoCarteirinha = useMemo(() => {
    const itens = carteirinha?.treinamentos ?? []
    let validos = 0
    let aVencer = 0
    let vencidos = 0
    for (const item of itens) {
      if (item.status === 'VALID') validos += 1
      else if (item.status === 'EXPIRING') aVencer += 1
      else if (item.status === 'EXPIRED') vencidos += 1
    }
    return { total: itens.length, validos, aVencer, vencidos }
  }, [carteirinha])

  const urlCarteirinha =
    typeof window !== 'undefined' && colaboradorSelecionadoId
      ? `${window.location.origin}/treinamentos?aba=CARTEIRINHA&colaboradorId=${colaboradorSelecionadoId}`
      : ''

  const inputCls =
    'w-full rounded-xl border border-line bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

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
            className="fixed top-4 right-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl border border-success/30 bg-card px-4 py-3 text-sm font-semibold text-main shadow-hover sm:top-5 sm:right-6 sm:left-auto sm:max-w-md print:hidden"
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
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">
            Treinamentos (NRs)
          </h1>
          <p className="mt-0.5 text-sm text-body">
            Catálogo de Normas Regulamentadoras e Carteirinha Digital com QR Code
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
          <button
            type="button"
            onClick={() => setModalNovaNrAberto(true)}
            className="btn-action group inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-bold text-main shadow-card hover:border-line-strong sm:flex-initial sm:px-5"
          >
            <Plus className="h-4 w-4 shrink-0 text-success transition-transform duration-150 group-hover:scale-110" />
            Nova NR
          </button>
          <button
            type="button"
            onClick={() => setModalRegistrarAberto(true)}
            className="btn-action inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-anchor px-4 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:flex-initial sm:px-5"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Registrar Treinamento
          </button>
        </div>
      </div>

      {/* Abas */}
      <div
        role="tablist"
        aria-label="Seções de Treinamentos"
        className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full border border-line bg-subcard p-1 print:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'CARTEIRINHA'}
          onClick={() => trocarAba('CARTEIRINHA')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            abaAtiva === 'CARTEIRINHA'
              ? 'bg-anchor text-anchor-text shadow-xs'
              : 'text-body hover:text-main'
          }`}
        >
          <IdCard className="h-4 w-4" />
          <span>Carteirinha Digital</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'CATALOGO'}
          onClick={() => trocarAba('CATALOGO')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            abaAtiva === 'CATALOGO'
              ? 'bg-anchor text-anchor-text shadow-xs'
              : 'text-body hover:text-main'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Catálogo de NRs</span>
          {!carregandoCatalogo && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                abaAtiva === 'CATALOGO' ? 'bg-white/20 text-anchor-text' : 'bg-card text-muted'
              }`}
            >
              {formatarNumero(catalogo.length)}
            </span>
          )}
        </button>
      </div>

      {/* ==================== ABA 1: CARTEIRINHA DIGITAL ==================== */}
      {abaAtiva === 'CARTEIRINHA' && (
        <div className="flex min-w-0 flex-col gap-5">
          {/* Barra de seleção de colaborador + botão imprimir */}
          <Card className="min-w-0 p-4 print:hidden">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-[260px] flex-1">
                <label
                  htmlFor="select-colaborador-carteirinha"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Colaborador
                </label>
                <select
                  id="select-colaborador-carteirinha"
                  value={colaboradorSelecionadoId}
                  onChange={(e) => selecionarColaborador(e.target.value)}
                  disabled={carregandoColab}
                  className={inputCls}
                >
                  <option value="">
                    {carregandoColab
                      ? 'Carregando colaboradores...'
                      : !erroColab && colaboradores.length === 0
                        ? isSupervisor
                          ? 'Nenhum colaborador encontrado no seu setor'
                          : 'Nenhum colaborador cadastrado'
                        : 'Selecione um colaborador para ver a carteirinha...'}
                  </option>
                  {colaboradores.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeCompleto}
                      {c.matricula ? ` (${c.matricula})` : ''} — {c.nomeSetor}
                    </option>
                  ))}
                </select>
                {erroColab && (
                  <p className="mt-1.5 text-xs font-medium text-risk">{erroColab}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={!carteirinha || carregandoCarteirinha}
                  onClick={() => window.print()}
                  className="btn-action inline-flex items-center gap-2 rounded-full border border-line bg-subcard px-4 py-2.5 text-[13px] font-bold text-main hover:border-line-strong disabled:opacity-50"
                >
                  <Printer className="h-4 w-4 text-accent" />
                  Imprimir Carteirinha
                </button>
              </div>
            </div>
          </Card>

          {/* Estado inicial sem colaborador selecionado */}
          {!colaboradorSelecionadoId && (
            <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center print:hidden">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-subcard text-accent">
                <IdCard className="h-7 w-7" />
              </div>
              {!carregandoColab && !erroColab && colaboradores.length === 0 ? (
                <div>
                  <h2 className="text-base font-bold text-main">
                    {isSupervisor
                      ? 'Nenhum colaborador encontrado no seu setor'
                      : 'Nenhum colaborador cadastrado'}
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-muted">
                    {isSupervisor
                      ? user?.nomeSetor
                        ? `Ainda não há colaboradores vinculados à área ${user.nomeSetor} para exibir a carteirinha digital.`
                        : 'Ainda não há colaboradores vinculados ao seu setor para exibir a carteirinha digital.'
                      : 'Cadastre colaboradores no módulo de RH para emitir a carteirinha digital de NRs.'}
                  </p>
                </div>
              ) : (
                <div>
                  <h2 className="text-base font-bold text-main">Selecione um colaborador</h2>
                  <p className="mt-1 max-w-md text-sm text-muted">
                    Escolha um colaborador acima para emitir a carteirinha digital de NRs com QR Code,
                    status de validade e histórico de capacitações.
                  </p>
                </div>
              )}
            </Card>
          )}

          {/* Skeleton de carregamento */}
          {colaboradorSelecionadoId && carregandoCarteirinha && (
            <Card className="overflow-hidden p-0 print:hidden">
              <div className="bg-[#0B2545] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-2xl bg-white/15" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-52 bg-white/15" />
                      <Skeleton className="h-4 w-36 bg-white/15" />
                    </div>
                  </div>
                  <Skeleton className="h-28 w-28 rounded-2xl bg-white/15" />
                </div>
              </div>
              <div className="space-y-3 p-6">
                <Skeleton className="h-14 w-full rounded-2xl" />
                <Skeleton className="h-14 w-full rounded-2xl" />
                <Skeleton className="h-14 w-full rounded-2xl" />
              </div>
            </Card>
          )}

          {/* Erro ao buscar carteirinha */}
          {colaboradorSelecionadoId && !carregandoCarteirinha && erroCarteirinha && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk print:hidden"
            >
              <span>{erroCarteirinha}</span>
              <button
                type="button"
                onClick={() => void carregarCarteirinha(colaboradorSelecionadoId, true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          {/* ==================== CARD VISUAL: CARTEIRINHA / CRACHÁ ==================== */}
          {colaboradorSelecionadoId && !carregandoCarteirinha && !erroCarteirinha && carteirinha && (
            <article
              aria-label={`Carteirinha Digital de ${carteirinha.nomeCompleto}`}
              className="overflow-hidden rounded-[26px] border border-line bg-card shadow-card print:rounded-2xl print:border-slate-300 print:bg-white print:text-[#0B2545] print:shadow-none"
            >
              {/* Topo estilo crachá Orbis */}
              <div
                style={{ background: 'linear-gradient(135deg, #0B2545 0%, #0F3460 100%)' }}
                className="relative overflow-hidden p-6 text-white sm:p-7 print:bg-[#0B2545] print:text-white"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-[#38BDF8]/15 blur-3xl print:hidden"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 left-12 h-52 w-52 rounded-full bg-[#10B981]/15 blur-3xl print:hidden"
                />

                <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
                  {/* Identificação do colaborador */}
                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white">
                        <OrbisMark className="h-7 w-7 shrink-0" />
                        Orbis
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                        Carteirinha Digital de NRs
                      </span>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xl font-bold text-white shadow-inner">
                        {obterIniciais(carteirinha.nomeCompleto)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                          {carteirinha.nomeCompleto}
                        </h2>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-sky-100/85">
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                            <Hash className="h-3.5 w-3.5 text-[#38BDF8]" />
                            {carteirinha.matricula ?? 'Sem matrícula'}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-[#38BDF8]" />
                            {carteirinha.cargo}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                            {carteirinha.nomeSetor}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* QR Code */}
                  <div className="flex shrink-0 flex-col items-center rounded-2xl border border-white/20 bg-white p-3 text-center shadow-md">
                    <QRCodeSVG
                      value={urlCarteirinha}
                      size={112}
                      level="M"
                      fgColor="#0B2545"
                      bgColor="#FFFFFF"
                    />
                    <span className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2545]">
                      Validação QR
                    </span>
                  </div>
                </div>
              </div>

              {/* Faixa de resumo de status */}
              <div className="grid grid-cols-2 gap-3 border-b border-line bg-subcard/60 px-6 py-4 sm:grid-cols-4 print:border-slate-200 print:bg-slate-50">
                <div className="rounded-xl border border-line bg-card px-3.5 py-2.5 print:border-slate-200 print:bg-white">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                    Total de NRs
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-main tabular-nums print:text-[#0B2545]">
                    {formatarNumero(resumoCarteirinha.total)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/25 bg-mint px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-mint-text">
                    Válidos
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-mint-text tabular-nums">
                    {formatarNumero(resumoCarteirinha.validos)}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/25 bg-warn-bg px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-warn">
                    A vencer
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-warn tabular-nums">
                    {formatarNumero(resumoCarteirinha.aVencer)}
                  </p>
                </div>
                <div className="rounded-xl border border-red-500/25 bg-risk-bg px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-risk">
                    Vencidos
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-risk tabular-nums">
                    {formatarNumero(resumoCarteirinha.vencidos)}
                  </p>
                </div>
              </div>

              {/* Lista de NRs do colaborador */}
              <div className="p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted">
                    Capacitações &amp; Habilitações (NRs)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalRegistrarAberto(true)}
                    className="btn-table-action inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main print:hidden"
                  >
                    <Plus className="h-3.5 w-3.5 text-success" />
                    Adicionar treinamento
                  </button>
                </div>

                {carteirinha.treinamentos.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-subcard/40 px-4 py-12 text-center text-muted">
                    <Award className="h-8 w-8 opacity-45" />
                    <p className="text-sm font-medium text-main">
                      Nenhum treinamento registrado para este colaborador
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalRegistrarAberto(true)}
                      className="btn-action mt-1 inline-flex items-center gap-1.5 rounded-full bg-anchor px-4 py-2 text-xs font-bold text-anchor-text print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Registrar primeiro treinamento
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 print:grid-cols-2">
                    {carteirinha.treinamentos.map((item) => {
                      const corBordaStatus =
                        item.status === 'VALID'
                          ? 'border-l-[#10B981]'
                          : item.status === 'EXPIRING'
                            ? 'border-l-[#F59E0B]'
                            : 'border-l-[#EF4444]'

                      return (
                        <div
                          key={item.id}
                          className={`flex break-inside-avoid flex-col justify-between gap-3 rounded-2xl border border-l-4 border-line bg-subcard/50 p-4 ${corBordaStatus} print:border-slate-300 print:bg-white`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-flex rounded-lg bg-card px-2 py-0.5 font-mono text-xs font-bold text-main shadow-xs print:bg-slate-100 print:text-[#0B2545]">
                                {item.codigoNr}
                              </span>
                              <h4 className="mt-1.5 text-sm font-bold text-main print:text-[#0B2545]">
                                {item.nomeTreinamento}
                              </h4>
                            </div>

                            <Badge tom={STATUS_TREINAMENTO_TOM[item.status]}>
                              {item.status === 'EXPIRED' && (
                                <AlertTriangle className="mr-1 h-3 w-3" />
                              )}
                              {item.status === 'EXPIRING' && (
                                <Clock className="mr-1 h-3 w-3" />
                              )}
                              {item.status === 'VALID' && (
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                              )}
                              {STATUS_TREINAMENTO_LABEL[item.status]}
                            </Badge>
                          </div>

                          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 text-xs">
                            <div>
                              <dt className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                                Realizado em
                              </dt>
                              <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-main tabular-nums">
                                <CalendarCheck className="h-3.5 w-3.5 text-accent" />
                                {formatarDataBr(item.dataRealizacao)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                                Vencimento
                              </dt>
                              <dd className="mt-0.5 font-semibold text-main tabular-nums">
                                {formatarDataBr(item.dataVencimento)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                                Carga horária
                              </dt>
                              <dd className="mt-0.5 font-semibold text-body tabular-nums">
                                {formatarCargaHoraria(item.cargaHorariaHoras)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                                Instrutor
                              </dt>
                              <dd className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-medium text-body">
                                <UserCheck className="h-3.5 w-3.5 shrink-0 text-muted" />
                                <span className="truncate">{item.nomeInstrutor ?? '—'}</span>
                              </dd>
                            </div>
                          </dl>

                          {item.urlCertificado && (
                            <div className="flex justify-end border-t border-line pt-2.5 print:hidden">
                              <a
                                href={item.urlCertificado}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-table-action inline-flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold text-accent"
                              >
                                Ver certificado
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Rodapé de impressão */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-muted">
                  <span>Orbis — Saúde, Segurança e Gestão 360°</span>
                  <span className="font-mono tabular-nums">
                    Emitida em {formatarDataBr(hojeIso())}
                  </span>
                </div>
              </div>
            </article>
          )}
        </div>
      )}

      {/* ==================== ABA 2: CATÁLOGO DE NRs ==================== */}
      {abaAtiva === 'CATALOGO' && (
        <div className="flex min-w-0 flex-col gap-4 print:hidden">
          <Card className="min-w-0 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={buscaCatalogo}
                  onChange={(e) => {
                    setBuscaCatalogo(e.target.value)
                    setPaginaCatalogo(0)
                  }}
                  placeholder="Buscar por código (ex.: NR-35) ou nome do treinamento..."
                  aria-label="Buscar NR no catálogo"
                  className={`${inputCls} pr-9 pl-10`}
                />
                {buscaCatalogo && (
                  <button
                    type="button"
                    onClick={() => {
                      setBuscaCatalogo('')
                      setPaginaCatalogo(0)
                    }}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setModalNovaNrAberto(true)}
                className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-4 py-2.5 text-xs font-bold text-anchor-text hover:opacity-95"
              >
                <Plus className="h-4 w-4" />
                Nova NR
              </button>
            </div>
          </Card>

          {erroCatalogo && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
            >
              <span>{erroCatalogo}</span>
              <button
                type="button"
                onClick={() => void carregarCatalogo(true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          <Card className="min-w-0 overflow-hidden p-0">
            <TabelaResponsiva>
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subcard/60">
                    {['Código NR', 'Nome do Treinamento', 'Carga Horária', 'Validade'].map((col) => (
                      <th
                        key={col}
                        className="px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carregandoCatalogo &&
                    Array.from({ length: 4 }, (_, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0">
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-20 rounded-lg" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-56" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-16" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                      </tr>
                    ))}

                  {!carregandoCatalogo && !erroCatalogo && catalogoPagina.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-14 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted">
                          <IconBox icon={BookOpen} cor="slate" />
                          <p className="text-sm font-medium text-main">
                            {buscaCatalogo.trim()
                              ? 'Nenhuma NR encontrada para a busca'
                              : 'Nenhuma NR cadastrada no catálogo'}
                          </p>
                          {!buscaCatalogo.trim() && (
                            <button
                              type="button"
                              onClick={() => setModalNovaNrAberto(true)}
                              className="btn-action mt-1 inline-flex items-center gap-1.5 rounded-full bg-anchor px-4 py-1.5 text-xs font-bold text-anchor-text"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Cadastrar primeira NR
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}

                  {!carregandoCatalogo &&
                    catalogoPagina.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                      >
                        <td className="px-5 py-3.5">
                          <span className="inline-flex rounded-lg bg-subcard px-2.5 py-1 font-mono text-xs font-bold text-main tabular-nums">
                            {item.codigoNr}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-sm font-semibold text-main">{item.nome}</td>
                        <td className="px-5 py-3.5 text-sm font-medium text-body tabular-nums">
                          {formatarCargaHoraria(item.cargaHorariaHoras)}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-body tabular-nums">
                          {formatarValidadeMeses(item.validadeMeses)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </TabelaResponsiva>

            {!carregandoCatalogo && catalogoFiltrado.length > 0 && (
              <PaginacaoTabela
                carregando={carregandoCatalogo}
                paginaAtual={paginaSegura}
                totalPaginas={totalPaginasCatalogo}
                totalItens={catalogoFiltrado.length}
                rotuloSingular="NR cadastrada"
                rotuloPlural="NRs cadastradas"
                onMudarPagina={setPaginaCatalogo}
              />
            )}
          </Card>
        </div>
      )}

      {/* Modais */}
      <ModalNovaNr
        aberto={modalNovaNrAberto}
        onFechar={() => setModalNovaNrAberto(false)}
        onSucesso={(criado) => {
          setToast(`NR "${criado.codigoNr} — ${criado.nome}" cadastrada no catálogo.`)
          void carregarCatalogo(true)
        }}
      />

      <ModalRegistrarTreinamento
        aberto={modalRegistrarAberto}
        colaboradores={colaboradores}
        catalogo={catalogo}
        colaboradorPreSelecionado={colaboradorSelecionadoId}
        onFechar={() => setModalRegistrarAberto(false)}
        onSucesso={(colabId, rotulo) => {
          setToast(`${rotulo} registrado com sucesso na carteirinha!`)
          setAbaAtiva('CARTEIRINHA')
          selecionarColaborador(colabId)
          void carregarCarteirinha(colabId, true)
        }}
      />
    </div>
  )
}
