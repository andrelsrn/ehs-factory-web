import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Ban,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ClockAlert,
  FileSignature,
  HardHat,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react'
import {
  cacheKeyEntregasVencendo,
  cacheKeyEpis,
  getEntregasEpiVencendo,
  getEpis,
  getErrorMessage,
  peekCache,
} from '../services/api'
import type { EntregaEpi, Epi } from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, CardHeader, SeloFiltroAtivo } from '../components/ui/Card'
import { rolarParaSecao } from '../utils/scroll'
import { IconBox } from '../components/ui/IconBox'
import { PaginacaoTabela } from '../components/ui/PaginacaoTabela'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovoEpi } from '../components/epis/ModalNovoEpi'
import { ModalEntregaEpi } from '../components/epis/ModalEntregaEpi'
import {
  MOTIVO_BLOQUEIO_CA_VENCIDO,
  MOTIVO_ENTREGA_LABEL,
  avaliarPrazoTroca,
  avaliarValidadeCa,
  diasAteData,
  isCaVencido,
} from '../utils/epis'
import { formatarDataBr } from '../utils/colaboradores'
import { formatarDias, formatarNumero, formatarUnidades, pluralizar } from '../utils/format'

type FiltroCatalogo = 'TODOS' | 'CA_VALIDO' | 'CA_VENCIDO' | 'CA_VENCENDO_30D' | 'ESTOQUE_BAIXO'
type FiltroAlertasEntrega = 'TODAS' | 'VENCENDO' | 'ATRASADAS'
type FocoSecaoEpi = 'CATALOGO' | 'ALERTAS'
const TAMANHO_PAGINA_EPIS = 10

export default function Epis() {
  const [searchParams, setSearchParams] = useSearchParams()
  const alertasRef = useRef<HTMLDivElement | null>(null)
  const catalogoRef = useRef<HTMLDivElement | null>(null)

  const [epis, setEpis] = useState<Epi[]>(() => peekCache<Epi[]>(cacheKeyEpis()) ?? [])
  const [carregandoEpis, setCarregandoEpis] = useState<boolean>(
    () => peekCache<Epi[]>(cacheKeyEpis()) === null
  )
  const [erroEpis, setErroEpis] = useState<string | null>(null)

  const [diasAlerta, setDiasAlerta] = useState<15 | 30>(15)
  const [entregasVencendo, setEntregasVencendo] = useState<EntregaEpi[]>(
    () => peekCache<EntregaEpi[]>(cacheKeyEntregasVencendo(15)) ?? []
  )
  const [carregandoVencendo, setCarregandoVencendo] = useState<boolean>(
    () => peekCache<EntregaEpi[]>(cacheKeyEntregasVencendo(15)) === null
  )
  const [erroVencendo, setErroVencendo] = useState<string | null>(null)

  // Foco e filtros sincronizados com query params (?filtro=vencendo | atrasados | ca_vencido | estoque_baixo)
  const [focoSecao, setFocoSecao] = useState<FocoSecaoEpi>(() => {
    const f = (searchParams.get('filtro') ?? '').toLowerCase()
    return f === 'vencendo' || f === 'atrasados' ? 'ALERTAS' : 'CATALOGO'
  })
  const [filtroAlertas, setFiltroAlertas] = useState<FiltroAlertasEntrega>(() => {
    const f = (searchParams.get('filtro') ?? '').toLowerCase()
    if (f === 'vencendo') return 'VENCENDO'
    if (f === 'atrasados') return 'ATRASADAS'
    return 'TODAS'
  })

  // Busca e filtro do catálogo
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const [filtro, setFiltro] = useState<FiltroCatalogo>(() => {
    const f = (searchParams.get('filtro') ?? '').toLowerCase()
    if (f === 'ca_vencido') return 'CA_VENCIDO'
    if (f === 'estoque_baixo') return 'ESTOQUE_BAIXO'
    return 'TODOS'
  })

  // Modais e notificações
  const [modalNovoAberto, setModalNovoAberto] = useState(false)
  const [modalEntregaAberto, setModalEntregaAberto] = useState(false)
  const [epiPreSelecionado, setEpiPreSelecionado] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  const carregarCatalogo = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<Epi[]>(cacheKeyEpis()) !== null
    if (!temCache) setCarregandoEpis(true)
    setErroEpis(null)
    try {
      setEpis(await getEpis(forcar))
    } catch (e) {
      setErroEpis(getErrorMessage(e))
    } finally {
      setCarregandoEpis(false)
    }
  }, [])

  const carregarAlertasTroca = useCallback(async (dias: number, forcar = false) => {
    const temCache = !forcar && peekCache<EntregaEpi[]>(cacheKeyEntregasVencendo(dias)) !== null
    if (!temCache) setCarregandoVencendo(true)
    setErroVencendo(null)
    try {
      setEntregasVencendo(await getEntregasEpiVencendo(dias, forcar))
    } catch (e) {
      setErroVencendo(getErrorMessage(e))
    } finally {
      setCarregandoVencendo(false)
    }
  }, [])

  useEffect(() => {
    void carregarCatalogo()
  }, [carregarCatalogo])

  useEffect(() => {
    void carregarAlertasTroca(diasAlerta)
  }, [diasAlerta, carregarAlertasTroca])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const resumo = useMemo(() => {
    const totalUnidades = epis.reduce((acc, item) => acc + item.quantidadeEstoque, 0)
    const semEstoque = epis.filter((item) => item.quantidadeEstoque <= 0).length
    const estoqueBaixo = epis.filter((item) => item.quantidadeEstoque <= 10).length
    const casVencidos = epis.filter((item) => isCaVencido(item)).length
    const casVencendo30d = epis.filter(
      (item) => !isCaVencido(item) && avaliarValidadeCa(item).vencidoOuProximo
    ).length
    return { totalUnidades, semEstoque, estoqueBaixo, casVencidos, casVencendo30d }
  }, [epis])

  const entregasOrdenadas = useMemo(
    () => [...entregasVencendo].sort((a, b) => a.dataPrevistaTroca.localeCompare(b.dataPrevistaTroca)),
    [entregasVencendo]
  )

  const resumoAlertas = useMemo(() => {
    let atrasadas = 0
    let vencendo = 0
    for (const e of entregasOrdenadas) {
      const d = diasAteData(e.dataPrevistaTroca)
      if (d !== null && d < 0) atrasadas += 1
      else vencendo += 1
    }
    return { atrasadas, vencendo }
  }, [entregasOrdenadas])

  const entregasFiltradas = useMemo(() => {
    if (filtroAlertas === 'TODAS') return entregasOrdenadas
    return entregasOrdenadas.filter((e) => {
      const d = diasAteData(e.dataPrevistaTroca)
      const isAtrasada = d !== null && d < 0
      return filtroAlertas === 'ATRASADAS' ? isAtrasada : !isAtrasada
    })
  }, [entregasOrdenadas, filtroAlertas])

  const episFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return epis.filter((epi) => {
      const statusCa = avaliarValidadeCa(epi)
      if (filtro === 'CA_VALIDO' && statusCa.vencidoOuProximo) return false
      if (filtro === 'CA_VENCIDO' && !isCaVencido(epi)) return false
      if (filtro === 'CA_VENCENDO_30D' && (isCaVencido(epi) || !statusCa.vencidoOuProximo)) return false
      if (filtro === 'ESTOQUE_BAIXO' && epi.quantidadeEstoque > 10) return false

      if (!termo) return true
      return epi.nome.toLowerCase().includes(termo) || epi.numeroCa.toLowerCase().includes(termo)
    })
  }, [epis, busca, filtro])

  const totalPaginas = Math.max(1, Math.ceil(episFiltrados.length / TAMANHO_PAGINA_EPIS))
  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const episPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA_EPIS
    return episFiltrados.slice(inicio, inicio + TAMANHO_PAGINA_EPIS)
  }, [episFiltrados, paginaSegura])

  const temFiltroAtivo = Boolean(busca.trim() || filtro !== 'TODOS')

  const atualizarParametroFiltro = (valor: string) => {
    const params = new URLSearchParams()
    if (valor) params.set('filtro', valor)
    setSearchParams(params, { replace: true })
  }

  const selecionarCardCatalogo = (alvo: FiltroCatalogo, slugUrl: string) => {
    const jaAtivo = focoSecao === 'CATALOGO' && filtro === alvo && alvo !== 'TODOS'
    const proximo: FiltroCatalogo = jaAtivo ? 'TODOS' : alvo
    setFocoSecao('CATALOGO')
    setFiltroAlertas('TODAS')
    setFiltro(proximo)
    atualizarParametroFiltro(proximo === 'TODOS' ? '' : slugUrl)
    rolarParaSecao(catalogoRef.current)
  }

  const selecionarCardAlerta = (alvo: Exclude<FiltroAlertasEntrega, 'TODAS'>, slugUrl: string) => {
    const jaAtivo = focoSecao === 'ALERTAS' && filtroAlertas === alvo
    if (jaAtivo) {
      setFiltroAlertas('TODAS')
      setFocoSecao('CATALOGO')
      atualizarParametroFiltro('')
    } else {
      setFocoSecao('ALERTAS')
      setFiltroAlertas(alvo)
      atualizarParametroFiltro(slugUrl)
    }
    rolarParaSecao(alertasRef.current)
  }

  const limparFiltroAlertas = () => {
    setFiltroAlertas('TODAS')
    setFocoSecao('CATALOGO')
    atualizarParametroFiltro('')
  }

  const limparFiltros = () => {
    setBusca('')
    setFiltro('TODOS')
    setPagina(0)
    if (focoSecao === 'CATALOGO') atualizarParametroFiltro('')
  }

  const abrirModalEntrega = (epiId = '') => {
    setEpiPreSelecionado(epiId)
    setModalEntregaAberto(true)
  }

  const aoCriarEpi = (criado: Epi) => {
    setToast(`EPI "${criado.nome}" (${criado.numeroCa}) cadastrado com sucesso.`)
    void carregarCatalogo()
  }

  const aoRegistrarEntrega = (entrega: EntregaEpi) => {
    setToast(`Entrega de "${entrega.nomeEpi}" registrada para ${entrega.nomeColaborador}.`)
    void carregarCatalogo()
    void carregarAlertasTroca(diasAlerta)
  }

  const inputCls =
    'w-full rounded-xl border border-line bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* Toast de sucesso */}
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
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">Controle de EPIs (NR-06)</h1>
          <p className="mt-0.5 text-sm text-body">Catálogo, validade de CA, estoque e entregas com assinatura</p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
          <button
            type="button"
            onClick={() => abrirModalEntrega('')}
            className="btn-action group inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-bold text-main shadow-card hover:border-line-strong sm:flex-initial sm:px-5"
          >
            <FileSignature className="h-4 w-4 shrink-0 text-success transition-transform duration-150 group-hover:scale-110" />
            Registrar Entrega
          </button>
          <button
            type="button"
            onClick={() => setModalNovoAberto(true)}
            className="btn-action inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-anchor px-4 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:flex-initial sm:px-5"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Cadastrar EPI
          </button>
        </div>
      </div>

      {/* Resumo rápido — Cards interativos (Catálogo + Alertas de Entregas) */}
      {(!erroEpis || epis.length > 0) && (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {carregandoEpis ? (
          Array.from({ length: 5 }, (_, i) => (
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
              ativo={focoSecao === 'CATALOGO' && filtro === 'TODOS'}
              onClick={() => selecionarCardCatalogo('TODOS', '')}
              ariaLabel="Mostrar todos os EPIs do catálogo"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={HardHat} cor="sky" />
                  {focoSecao === 'CATALOGO' && filtro === 'TODOS' && (
                    <SeloFiltroAtivo destaque rotulo="Catálogo" />
                  )}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">Total no Catálogo</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(epis.length)}
                </p>
              </div>
              <p className="mt-2 text-xs text-[var(--featured-label)] tabular-nums">
                {`${formatarUnidades(resumo.totalUnidades)} em estoque`}
              </p>
            </Card>

            <Card
              ativo={focoSecao === 'CATALOGO' && filtro === 'CA_VENCIDO'}
              onClick={() => selecionarCardCatalogo('CA_VENCIDO', 'ca_vencido')}
              ariaLabel="Filtrar EPIs com CA vencido no catálogo"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ShieldAlert} cor={resumo.casVencidos > 0 ? 'red' : 'emerald'} />
                  {focoSecao === 'CATALOGO' && filtro === 'CA_VENCIDO' && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">CA Vencido</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.casVencidos)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted tabular-nums">
                {pluralizar(resumo.casVencendo30d, 'vencendo em 30 dias', 'vencendo em 30 dias')}
              </p>
            </Card>

            <Card
              ativo={focoSecao === 'CATALOGO' && filtro === 'ESTOQUE_BAIXO'}
              onClick={() => selecionarCardCatalogo('ESTOQUE_BAIXO', 'estoque_baixo')}
              ariaLabel="Filtrar EPIs com estoque baixo no catálogo"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Boxes} cor={resumo.semEstoque > 0 ? 'red' : 'amber'} />
                  {focoSecao === 'CATALOGO' && filtro === 'ESTOQUE_BAIXO' && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Estoque Baixo</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.estoqueBaixo)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted tabular-nums">
                {resumo.semEstoque > 0
                  ? pluralizar(resumo.semEstoque, 'item sem estoque', 'itens sem estoque')
                  : 'Limite ≤ 10 un. no catálogo'}
              </p>
            </Card>

            <Card
              ativo={focoSecao === 'ALERTAS' && filtroAlertas === 'VENCENDO'}
              onClick={() => selecionarCardAlerta('VENCENDO', 'vencendo')}
              ariaLabel="Filtrar entregas de EPI vencendo nos próximos dias"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              {carregandoVencendo ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-36" />
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <IconBox icon={CalendarClock} cor="amber" />
                      {focoSecao === 'ALERTAS' && filtroAlertas === 'VENCENDO' && <SeloFiltroAtivo />}
                    </div>
                    <p className="mt-3 text-[12.5px] font-semibold text-body">
                      {`Vencendo (${formatarDias(diasAlerta)})`}
                    </p>
                    <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(resumoAlertas.vencendo)}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-muted">Trocas preventivas no prazo</p>
                </>
              )}
            </Card>

            <Card
              ativo={focoSecao === 'ALERTAS' && filtroAlertas === 'ATRASADAS'}
              onClick={() => selecionarCardAlerta('ATRASADAS', 'atrasados')}
              ariaLabel="Filtrar entregas de EPI atrasadas"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              {carregandoVencendo ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-36" />
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <IconBox icon={ClockAlert} cor={resumoAlertas.atrasadas > 0 ? 'red' : 'emerald'} />
                      {focoSecao === 'ALERTAS' && filtroAlertas === 'ATRASADAS' && <SeloFiltroAtivo />}
                    </div>
                    <p className="mt-3 text-[12.5px] font-semibold text-body">Entregas Atrasadas</p>
                    <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(resumoAlertas.atrasadas)}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-muted">Substituição NR-06 vencida</p>
                </>
              )}
            </Card>
          </>
        )}
      </div>
      )}

      {/* Alertas de Troca Preventiva NR-06 em destaque no topo (/entregas-epi/vencendo) */}
      <div ref={alertasRef} className="min-w-0 scroll-mt-4">
        <Card
          className={`min-w-0 p-[22px] ${
            !carregandoVencendo && resumoAlertas.atrasadas > 0
              ? 'border-risk/40'
              : !carregandoVencendo && entregasOrdenadas.length > 0
                ? 'border-warn/40'
                : ''
          }`}
        >
          <CardHeader
            titulo="Alertas de Troca Preventiva e Vencimentos (NR-06)"
            subtitulo="Entregas atrasadas ou cuja vida útil vence nos próximos dias — priorizadas antes do catálogo"
            extra={
              <div className="flex flex-wrap items-center gap-2">
                {filtroAlertas !== 'TODAS' && !carregandoVencendo && (
                  <button
                    type="button"
                    onClick={limparFiltroAlertas}
                    className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
                  >
                    <X className="h-3 w-3" />
                    Limpar filtro
                  </button>
                )}

                {carregandoVencendo ? (
                  <Skeleton className="h-5 w-24 rounded-full" />
                ) : entregasOrdenadas.length > 0 ? (
                  <>
                    {resumoAlertas.atrasadas > 0 && (
                      <Badge tom="perigo">
                        {pluralizar(resumoAlertas.atrasadas, 'atrasada', 'atrasadas')}
                      </Badge>
                    )}
                    <Badge tom={resumoAlertas.atrasadas > 0 ? 'alerta' : 'info'}>
                      {pluralizar(entregasFiltradas.length, 'entrega exibida', 'entregas exibidas')}
                    </Badge>
                  </>
                ) : (
                  <Badge tom="sucesso">Em dia</Badge>
                )}

                <div className="inline-flex rounded-full border border-line bg-subcard p-1 text-xs font-semibold">
                  {([15, 30] as const).map((janela) => (
                    <button
                      key={janela}
                      type="button"
                      onClick={() => setDiasAlerta(janela)}
                      className={`rounded-full px-3 py-1 transition-colors tabular-nums ${
                        diasAlerta === janela ? 'bg-card text-main shadow-sm' : 'text-muted hover:text-main'
                      }`}
                    >
                      {formatarDias(janela)}
                    </button>
                  ))}
                </div>
              </div>
            }
          />

        {erroVencendo && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk">
            <span>{erroVencendo}</span>
            <button
              type="button"
              onClick={() => void carregarAlertasTroca(diasAlerta, true)}
              className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
              Tentar novamente
            </button>
          </div>
        )}

        {carregandoVencendo && (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        )}

        {!carregandoVencendo && !erroVencendo && entregasFiltradas.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted">
            <AlertTriangle className="h-7 w-7 opacity-45" />
            <p className="text-sm font-medium">
              {filtroAlertas === 'ATRASADAS'
                ? 'Nenhuma entrega atrasada no momento'
                : `Nenhuma troca preventiva pendente nos próximos ${formatarDias(diasAlerta)}`}
            </p>
            {filtroAlertas !== 'TODAS' && entregasOrdenadas.length > 0 && (
              <button
                type="button"
                onClick={limparFiltroAlertas}
                className="btn-action mt-1 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
              >
                Exibir todos os alertas
              </button>
            )}
          </div>
        )}

        {!carregandoVencendo && !erroVencendo && entregasFiltradas.length > 0 && (
          <TabelaResponsiva>
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  {[
                    'Colaborador',
                    'Equipamento & CA',
                    'Qtd.',
                    'Motivo',
                    'Troca Prevista',
                    'Assinatura Digital',
                    'Ação',
                  ].map((col) => (
                    <th
                      key={col}
                      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted ${
                        col === 'Ação' ? 'text-right' : ''
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entregasFiltradas.map((entrega) => {
                  const prazo = avaliarPrazoTroca(entrega.dataPrevistaTroca)
                  const epiRef = epis.find((item) => item.id === entrega.epiId)
                  const caEpiVencido = epiRef ? isCaVencido(epiRef) : false

                  return (
                    <tr key={entrega.id} className="border-b border-line last:border-b-0">
                      <td className="px-3 py-3">
                        <p className="text-sm font-semibold text-main">{entrega.nomeColaborador}</p>
                        <p className="font-mono text-xs text-muted tabular-nums">{entrega.matriculaColaborador}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-sm font-medium text-main">{entrega.nomeEpi}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs text-muted tabular-nums">{entrega.numeroCa}</span>
                          {caEpiVencido && <Badge tom="perigo">CA Vencido</Badge>}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm font-semibold text-body tabular-nums">
                        {formatarNumero(entrega.quantidade)}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-body">
                        {MOTIVO_ENTREGA_LABEL[entrega.motivoEntrega] ?? entrega.motivoEntrega}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-main">
                            {formatarDataBr(entrega.dataPrevistaTroca)}
                          </span>
                          <Badge tom={prazo.tom}>{prazo.rotulo}</Badge>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          title={entrega.hashAssinaturaDigital}
                          className="inline-flex rounded-lg bg-subcard px-2 py-1 font-mono text-[11px] text-muted tabular-nums"
                        >
                          {entrega.hashAssinaturaDigital.slice(0, 12)}…
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => abrirModalEntrega(caEpiVencido ? '' : entrega.epiId)}
                          title={
                            caEpiVencido
                              ? 'CA atual vencido — selecione outro EPI com CA válido no modal'
                              : 'Registrar entrega de substituição'
                          }
                          className="btn-table-action inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3 py-1 text-xs font-semibold text-main"
                        >
                          Substituir
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TabelaResponsiva>
        )}
        </Card>
      </div>

      {/* Barra de Busca e Filtros do Catálogo */}
      <div ref={catalogoRef} className="flex min-w-0 scroll-mt-4 flex-col gap-5">
      <Card className="min-w-0 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                setPagina(0)
              }}
              placeholder="Buscar por nome do EPI ou número do CA..."
              aria-label="Buscar por nome do EPI ou número do CA"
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

          <div className="md:col-span-4">
            <select
              value={filtro}
              onChange={(e) => {
                const novo = e.target.value as FiltroCatalogo
                setFocoSecao('CATALOGO')
                setFiltro(novo)
                atualizarParametroFiltro(
                  novo === 'CA_VENCIDO' ? 'ca_vencido' : novo === 'ESTOQUE_BAIXO' ? 'estoque_baixo' : ''
                )
              }}
              aria-label="Filtrar catálogo de EPIs"
              className={inputCls}
            >
              <option value="TODOS">Todos os EPIs</option>
              <option value="CA_VALIDO">Somente CA válido</option>
              <option value="CA_VENCIDO">Somente CA vencido</option>
              <option value="CA_VENCENDO_30D">CA vencendo em 30 dias</option>
              <option value="ESTOQUE_BAIXO">Estoque baixo (≤ 10 un.)</option>
            </select>
          </div>

          <div className="flex items-center justify-end md:col-span-2">
            <button
              type="button"
              onClick={limparFiltros}
              disabled={!temFiltroAtivo}
              className="btn-action w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
            >
              Limpar filtros
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
          {carregandoEpis ? (
            <Skeleton className="h-4 w-48" />
          ) : (
            <span className="tabular-nums">
              Exibindo <strong className="font-semibold text-main">{formatarNumero(episFiltrados.length)}</strong> de{' '}
              <strong className="font-semibold text-main">{formatarNumero(epis.length)}</strong>{' '}
              {pluralizar(epis.length, 'equipamento', 'equipamentos', false)}
            </span>
          )}
          {temFiltroAtivo && !carregandoEpis && (
            <button
              type="button"
              onClick={limparFiltros}
              className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
            >
              <X className="h-3 w-3" />
              Limpar filtro
            </button>
          )}
        </div>
      </Card>

      {/* Erro ao carregar catálogo */}
      {erroEpis && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
        >
          <span>{erroEpis}</span>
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

      {/* Tabela: Catálogo de EPIs */}
      <Card className="min-w-0 overflow-hidden p-0">
        <TabelaResponsiva>
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-subcard/60">
                {[
                  'Nome do EPI',
                  'Nº do CA',
                  'Validade do CA',
                  'Vida Útil',
                  'Estoque Atual',
                  'Ação',
                ].map((col) => (
                  <th
                    key={col}
                    className={`px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${
                      col === 'Ação' ? 'text-right' : ''
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {carregandoEpis &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-48" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-16" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Skeleton className="ml-auto h-7 w-24 rounded-full" />
                    </td>
                  </tr>
                ))}

              {!carregandoEpis && !erroEpis && episFiltrados.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <HardHat className="h-8 w-8 opacity-50" />
                      <p className="text-sm font-medium">Nenhum EPI encontrado</p>
                      {temFiltroAtivo && (
                        <button
                          type="button"
                          onClick={limparFiltros}
                          className="btn-action mt-1 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                        >
                          Limpar filtros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {!carregandoEpis &&
                episPagina.map((epi) => {
                  const statusCa = avaliarValidadeCa(epi)
                  const caBloqueado = isCaVencido(epi)
                  const semEstoque = epi.quantidadeEstoque <= 0
                  const estoqueBaixo = epi.quantidadeEstoque > 0 && epi.quantidadeEstoque <= 10

                  return (
                    <tr
                      key={epi.id}
                      className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-main">{epi.nome}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg bg-subcard px-2.5 py-1 font-mono text-xs font-semibold text-main tabular-nums">
                          {epi.numeroCa}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2 tabular-nums">
                          <span className="text-sm font-medium text-main">{formatarDataBr(epi.validadeCa)}</span>
                          <Badge tom={statusCa.tom}>{statusCa.rotulo}</Badge>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-body tabular-nums">
                        {formatarDias(epi.vidaUtilDias)}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-main">
                            {formatarUnidades(epi.quantidadeEstoque)}
                          </span>
                          {semEstoque && <Badge tom="perigo">Sem estoque</Badge>}
                          {estoqueBaixo && <Badge tom="alerta">Estoque baixo</Badge>}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {caBloqueado ? (
                          <div
                            className="inline-flex flex-col items-end gap-1"
                            title={MOTIVO_BLOQUEIO_CA_VENCIDO}
                          >
                            <button
                              type="button"
                              disabled
                              title={MOTIVO_BLOQUEIO_CA_VENCIDO}
                              aria-label={`${MOTIVO_BLOQUEIO_CA_VENCIDO} — ${epi.nome}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-risk/30 bg-risk-bg px-3.5 py-1.5 text-xs font-semibold text-risk opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:scale-100 disabled:hover:shadow-none disabled:active:scale-100"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Entregar
                            </button>
                            <span className="text-[11px] font-semibold text-risk">
                              {MOTIVO_BLOQUEIO_CA_VENCIDO}
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => abrirModalEntrega(epi.id)}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                          >
                            <FileSignature className="h-3.5 w-3.5 text-success transition-transform duration-150 group-hover:translate-x-0.5" />
                            Entregar
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </TabelaResponsiva>

        <PaginacaoTabela
          carregando={carregandoEpis}
          paginaAtual={paginaSegura}
          totalPaginas={totalPaginas}
          totalItens={episFiltrados.length}
          rotuloSingular="equipamento"
          rotuloPlural="equipamentos"
          onMudarPagina={setPagina}
        />
      </Card>
      </div>

      {/* Modais */}
      <ModalNovoEpi
        aberto={modalNovoAberto}
        onFechar={() => setModalNovoAberto(false)}
        onSucesso={aoCriarEpi}
      />

      <ModalEntregaEpi
        aberto={modalEntregaAberto}
        epis={epis}
        epiInicialId={epiPreSelecionado}
        onFechar={() => setModalEntregaAberto(false)}
        onSucesso={aoRegistrarEntrega}
      />
    </div>
  )
}
