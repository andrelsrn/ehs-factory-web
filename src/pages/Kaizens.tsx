import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  Eye,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  cacheKeyKaizens,
  cacheKeySetores,
  getErrorMessage,
  getKaizens,
  getSetores,
  peekCache,
} from '../services/api'
import type { CategoriaKaizen, Kaizen, Setor, StatusKaizen } from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, SeloFiltroAtivo } from '../components/ui/Card'
import { rolarParaSecao } from '../utils/scroll'
import { IconBox } from '../components/ui/IconBox'
import { PaginacaoTabela } from '../components/ui/PaginacaoTabela'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovoKaizen } from '../components/kaizens/ModalNovoKaizen'
import { ModalAvaliarKaizen } from '../components/kaizens/ModalAvaliarKaizen'
import { DrawerDetalhesKaizen } from '../components/kaizens/DrawerDetalhesKaizen'
import {
  CATEGORIAS_KAIZEN_OPCOES,
  CATEGORIA_KAIZEN_LABEL,
  CATEGORIA_KAIZEN_TOM,
  STATUS_KAIZEN_LABEL,
  STATUS_KAIZEN_OPCOES,
  STATUS_KAIZEN_TOM,
} from '../utils/kaizens'
import { formatarDataHoraBr } from '../utils/acidentes'
import {
  agregarRebaKaizens,
  calcularReducaoReba,
  formatarNumero,
  isKaizenElegivelReba,
  pluralizar,
} from '../utils/format'

const STATUS_KAIZEN_VALIDOS: ReadonlyArray<StatusKaizen> = [
  'PENDING_REVIEW',
  'APPROVED',
  'IMPLEMENTED',
  'REJECTED',
]

type FiltroEspecialKaizen = '' | 'PIPELINE' | 'COM_REBA'
const TAMANHO_PAGINA_KAIZENS = 10

export default function Kaizens() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabelaRef = useRef<HTMLDivElement | null>(null)

  const [kaizens, setKaizens] = useState<Kaizen[]>(() => {
    const cached = peekCache<Kaizen[]>(cacheKeyKaizens())
    return cached ? [...cached].sort((a, b) => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? '')) : []
  })
  const [setores, setSetores] = useState<Setor[]>(() => peekCache<Setor[]>(cacheKeySetores()) ?? [])
  const [carregando, setCarregando] = useState<boolean>(() => peekCache<Kaizen[]>(cacheKeyKaizens()) === null)
  const [erro, setErro] = useState<string | null>(null)

  // Filtros inicializados a partir dos query params da URL
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const [setorFiltro, setSetorFiltro] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState<'' | CategoriaKaizen>('')
  const [statusFiltro, setStatusFiltro] = useState<'' | StatusKaizen>(() => {
    const param = (searchParams.get('status') ?? '').toUpperCase()
    return STATUS_KAIZEN_VALIDOS.includes(param as StatusKaizen) ? (param as StatusKaizen) : ''
  })
  const [filtroEspecial, setFiltroEspecial] = useState<FiltroEspecialKaizen>(() => {
    const f = (searchParams.get('filtro') ?? '').toUpperCase()
    if (f === 'PIPELINE') return 'PIPELINE'
    if (f === 'REBA' || f === 'COM_REBA') return 'COM_REBA'
    return ''
  })

  // Modais e notificações
  const [modalNovoAberto, setModalNovoAberto] = useState(false)
  const [avaliando, setAvaliando] = useState<Kaizen | null>(null)
  const [detalhe, setDetalhe] = useState<Kaizen | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const carregarKaizens = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<Kaizen[]>(cacheKeyKaizens()) !== null
    if (!temCache) setCarregando(true)
    setErro(null)
    try {
      const lista = await getKaizens(forcar)
      const ordenada = [...lista].sort((a, b) => (b.criadoEm ?? '').localeCompare(a.criadoEm ?? ''))
      setKaizens(ordenada)
    } catch (e) {
      setErro(getErrorMessage(e))
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregarKaizens()
  }, [carregarKaizens])

  useEffect(() => {
    void getSetores()
      .then(setSetores)
      .catch(() => {
        // Falha auxiliar de setores não bloqueia a listagem
      })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const resumo = useMemo(() => {
    const implantados = kaizens.filter((k) => k.status === 'IMPLEMENTED').length
    const emAnaliseOuAprovados = kaizens.filter(
      (k) => k.status === 'PENDING_REVIEW' || k.status === 'APPROVED'
    ).length
    const reba = agregarRebaKaizens(kaizens)
    return { implantados, emAnaliseOuAprovados, reba }
  }, [kaizens])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return kaizens.filter((k) => {
      if (setorFiltro && k.setorId !== setorFiltro) return false
      if (categoriaFiltro && k.categoria !== categoriaFiltro) return false
      if (filtroEspecial === 'PIPELINE') {
        if (k.status !== 'PENDING_REVIEW' && k.status !== 'APPROVED') return false
      } else if (filtroEspecial === 'COM_REBA') {
        if (!isKaizenElegivelReba(k)) return false
      } else if (statusFiltro && k.status !== statusFiltro) {
        return false
      }
      if (!termo) return true
      return (
        k.titulo.toLowerCase().includes(termo) ||
        k.nomeAutor.toLowerCase().includes(termo) ||
        k.descricaoProblema.toLowerCase().includes(termo) ||
        k.solucaoImplementada.toLowerCase().includes(termo)
      )
    })
  }, [kaizens, busca, setorFiltro, categoriaFiltro, statusFiltro, filtroEspecial])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / TAMANHO_PAGINA_KAIZENS))
  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const itensPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA_KAIZENS
    return filtrados.slice(inicio, inicio + TAMANHO_PAGINA_KAIZENS)
  }, [filtrados, paginaSegura])

  const temFiltroAtivo = Boolean(
    busca.trim() || setorFiltro || categoriaFiltro || statusFiltro || filtroEspecial
  )

  const sincronizarUrl = (proximoStatus: '' | StatusKaizen, proximoEspecial: FiltroEspecialKaizen) => {
    const params = new URLSearchParams()
    if (proximoStatus) params.set('status', proximoStatus)
    if (proximoEspecial) params.set('filtro', proximoEspecial)
    setSearchParams(params, { replace: true })
  }

  const limparFiltros = () => {
    setBusca('')
    setSetorFiltro('')
    setCategoriaFiltro('')
    setStatusFiltro('')
    setFiltroEspecial('')
    setPagina(0)
    setSearchParams({}, { replace: true })
  }

  const selecionarCardTodos = () => {
    setStatusFiltro('')
    setFiltroEspecial('')
    sincronizarUrl('', '')
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardStatus = (alvo: StatusKaizen) => {
    const jaAtivo = statusFiltro === alvo && !filtroEspecial
    const proximo = jaAtivo ? '' : alvo
    setFiltroEspecial('')
    setStatusFiltro(proximo)
    sincronizarUrl(proximo, '')
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardEspecial = (alvo: Exclude<FiltroEspecialKaizen, ''>) => {
    const jaAtivo = filtroEspecial === alvo
    const proximo: FiltroEspecialKaizen = jaAtivo ? '' : alvo
    setStatusFiltro('')
    setFiltroEspecial(proximo)
    sincronizarUrl('', proximo)
    rolarParaSecao(tabelaRef.current)
  }

  const cardTodosAtivo = !statusFiltro && !filtroEspecial
  const cardImplantadosAtivo = statusFiltro === 'IMPLEMENTED' && !filtroEspecial
  const cardPipelineAtivo = filtroEspecial === 'PIPELINE'
  const cardRebaAtivo = filtroEspecial === 'COM_REBA'

  const rotuloFiltroCard = cardImplantadosAtivo
    ? 'Status: Implantado'
    : cardPipelineAtivo
      ? 'Status: Em Análise / Aprovados'
      : cardRebaAtivo
        ? 'Implantados · Ergonomia (REBA)'
        : statusFiltro
          ? `Status: ${STATUS_KAIZEN_LABEL[statusFiltro]}`
          : null

  const aoCriarSucesso = (criado: Kaizen) => {
    setToast(`Kaizen "${criado.titulo}" cadastrado com sucesso.`)
    void carregarKaizens()
  }

  const aoAvaliarSucesso = (atualizado: Kaizen) => {
    if (detalhe?.id === atualizado.id) setDetalhe(atualizado)
    setToast(`Kaizen "${atualizado.titulo}" avaliado com sucesso.`)
    void carregarKaizens()
  }

  const abrirAvaliacao = (kaizen: Kaizen) => {
    setDetalhe(null)
    setAvaliando(kaizen)
  }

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

      {/* Header & Ação */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">
            Kaizens de Segurança e Ergonomia
          </h1>
          <p className="mt-0.5 text-sm text-body">
            Melhoria contínua, redução de risco ergonômico e proteção de áreas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalNovoAberto(true)}
          className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Novo Kaizen
        </button>
      </div>

      {/* Resumo Rápido */}
      {(!erro || kaizens.length > 0) && (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {carregando ? (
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
              ativo={cardTodosAtivo}
              onClick={selecionarCardTodos}
              ariaLabel="Mostrar todos os Kaizens registrados"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Lightbulb} cor="sky" />
                  {cardTodosAtivo && <SeloFiltroAtivo destaque rotulo="Todos" />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">Kaizens Registrados</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(kaizens.length)}
                </p>
              </div>
              <p className="mt-2 text-xs text-[var(--featured-label)]">Clique para exibir todos</p>
            </Card>

            <Card
              ativo={cardImplantadosAtivo}
              onClick={() => selecionarCardStatus('IMPLEMENTED')}
              ariaLabel="Filtrar Kaizens implantados"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Sparkles} cor="emerald" />
                  {cardImplantadosAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Kaizens Implantados</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.implantados)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Melhorias ativas na operação</p>
            </Card>

            <Card
              ativo={cardPipelineAtivo}
              onClick={() => selecionarCardEspecial('PIPELINE')}
              ariaLabel="Filtrar Kaizens em análise ou aprovados"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Clock} cor="amber" />
                  {cardPipelineAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Em Análise / Aprovados</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.emAnaliseOuAprovados)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Pipeline de avaliação e execução</p>
            </Card>

            <Card
              ativo={cardRebaAtivo}
              onClick={() => selecionarCardEspecial('COM_REBA')}
              ariaLabel="Filtrar Kaizens implantados de Ergonomia com avaliação REBA"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox
                    icon={resumo.reba.pioraLiquida ? TrendingUp : TrendingDown}
                    cor={resumo.reba.pioraLiquida ? 'red' : resumo.reba.melhoraLiquida ? 'emerald' : 'slate'}
                  />
                  {cardRebaAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">{resumo.reba.tituloCard}</p>
                <p
                  className={`mt-1 text-[30px] font-bold tracking-tight tabular-nums ${
                    resumo.reba.pioraLiquida
                      ? 'text-risk'
                      : resumo.reba.melhoraLiquida
                        ? 'text-success'
                        : 'text-main'
                  }`}
                >
                  {resumo.reba.valorCurto}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted tabular-nums">
                {resumo.reba.qtdAvaliados > 0
                  ? `${pluralizar(resumo.reba.qtdAvaliados, 'kaizen implantado', 'kaizens implantados')} de Ergonomia`
                  : 'Nenhum implantado de Ergonomia avaliado'}
              </p>
            </Card>
          </>
        )}
      </div>
      )}

      {/* Barra de Busca e Filtros */}
      <Card className="min-w-0 p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                setPagina(0)
              }}
              placeholder="Buscar por título, autor ou descrição..."
              aria-label="Buscar por título, autor ou descrição"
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
              value={setorFiltro}
              onChange={(e) => setSetorFiltro(e.target.value)}
              aria-label="Filtrar por setor"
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

          <div className="lg:col-span-2">
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value as '' | CategoriaKaizen)}
              aria-label="Filtrar por categoria"
              className={inputCls}
            >
              <option value="">Todas as categorias</option>
              {CATEGORIAS_KAIZEN_OPCOES.map((cat) => (
                <option key={cat.valor} value={cat.valor}>
                  {cat.rotulo}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFiltro}
              onChange={(e) => {
                const novoStatus = e.target.value as '' | StatusKaizen
                setFiltroEspecial('')
                setStatusFiltro(novoStatus)
                sincronizarUrl(novoStatus, '')
              }}
              aria-label="Filtrar por status"
              className={inputCls}
            >
              <option value="">Todos os status</option>
              {STATUS_KAIZEN_OPCOES.map((st) => (
                <option key={st.valor} value={st.valor}>
                  {st.rotulo}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end lg:col-span-2">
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
          {carregando ? (
            <Skeleton className="h-4 w-48" />
          ) : (
            <span className="tabular-nums">
              Exibindo <strong className="font-semibold text-main">{formatarNumero(filtrados.length)}</strong> de{' '}
              <strong className="font-semibold text-main">{formatarNumero(kaizens.length)}</strong>{' '}
              {pluralizar(kaizens.length, 'Kaizen', 'Kaizens', false)}
            </span>
          )}
          {temFiltroAtivo && !carregando && (
            <div className="flex flex-wrap items-center gap-2">
              {rotuloFiltroCard && <Badge tom="info">{rotuloFiltroCard}</Badge>}
              <button
                type="button"
                onClick={limparFiltros}
                className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
              >
                <X className="h-3 w-3" />
                Limpar filtro
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Erro de API */}
      {erro && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
        >
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => void carregarKaizens(true)}
            className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Tabela de Kaizens */}
      <div ref={tabelaRef} className="min-w-0 scroll-mt-4">
        <Card className="min-w-0 overflow-hidden p-0">
        <TabelaResponsiva>
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-subcard/60">
                {[
                  'Título',
                  'Autor',
                  'Setor',
                  'Categoria',
                  'Risco Ergonômico (REBA)',
                  'Status',
                  'Ações',
                ].map((col) => (
                  <th
                    key={col}
                    className={`px-4 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${
                      col === 'Ações' ? 'text-right' : ''
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {carregando &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-52" />
                      <Skeleton className="mt-1.5 h-3 w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-32" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-5 w-24 rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-5 w-28 rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Skeleton className="ml-auto h-7 w-36 rounded-full" />
                    </td>
                  </tr>
                ))}

              {!carregando && !erro && filtrados.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <Lightbulb className="h-8 w-8 opacity-50" />
                      <p className="text-sm font-medium">Nenhum Kaizen encontrado</p>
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

              {!carregando &&
                itensPagina.map((item) => {
                  const isErgonomia = item.categoria === 'ERGONOMICS'
                  const temAntesOuDepois =
                    isErgonomia &&
                    (item.pontuacaoErgonomicaAntes !== null || item.pontuacaoErgonomicaDepois !== null)
                  const reba = calcularReducaoReba(
                    item.pontuacaoErgonomicaAntes,
                    item.pontuacaoErgonomicaDepois
                  )

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setDetalhe(item)}
                      className="cursor-pointer border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                    >
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate text-sm font-semibold text-main" title={item.titulo}>
                          {item.titulo}
                        </p>
                        <p className="mt-0.5 text-xs text-muted tabular-nums">
                          {formatarDataHoraBr(item.criadoEm)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-body">{item.nomeAutor}</td>
                      <td className="px-4 py-3.5 text-sm text-body">{item.nomeSetor}</td>
                      <td className="px-4 py-3.5">
                        <Badge tom={CATEGORIA_KAIZEN_TOM[item.categoria]}>
                          {CATEGORIA_KAIZEN_LABEL[item.categoria]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        {temAntesOuDepois ? (
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-body">
                              Antes:{' '}
                              <strong className="font-mono text-main">
                                {item.pontuacaoErgonomicaAntes !== null
                                  ? formatarNumero(item.pontuacaoErgonomicaAntes)
                                  : '—'}
                              </strong>{' '}
                              → Depois:{' '}
                              <strong
                                className={`font-mono ${
                                  reba.piora
                                    ? 'text-risk'
                                    : reba.melhora
                                      ? 'text-success'
                                      : 'text-main'
                                }`}
                              >
                                {item.pontuacaoErgonomicaDepois !== null
                                  ? formatarNumero(item.pontuacaoErgonomicaDepois)
                                  : 'Pendente'}
                              </strong>
                            </span>
                            {reba.reducao !== null && (
                              <Badge tom={reba.piora ? 'perigo' : reba.melhora ? 'sucesso' : 'neutro'}>
                                ({reba.deltaRotulo}
                                {reba.piora ? ' · Piora' : ''})
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tom={STATUS_KAIZEN_TOM[item.status]}>{STATUS_KAIZEN_LABEL[item.status]}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setAvaliando(item)
                            }}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3 py-1.5 text-xs font-semibold text-main"
                          >
                            <CheckSquare className="h-3.5 w-3.5 text-accent transition-transform duration-150 group-hover:scale-110" />
                            Avaliar / Atualizar
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDetalhe(item)
                            }}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3 py-1.5 text-xs font-semibold text-main"
                          >
                            <Eye className="h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110" />
                            Ver detalhes
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
          </TabelaResponsiva>

          <PaginacaoTabela
            carregando={carregando}
            paginaAtual={paginaSegura}
            totalPaginas={totalPaginas}
            totalItens={filtrados.length}
            rotuloSingular="Kaizen"
            rotuloPlural="Kaizens"
            onMudarPagina={setPagina}
          />
        </Card>
      </div>

      {/* Modais e Gaveta */}
      <ModalNovoKaizen
        aberto={modalNovoAberto}
        setores={setores}
        onFechar={() => setModalNovoAberto(false)}
        onSucesso={aoCriarSucesso}
      />

      <ModalAvaliarKaizen
        kaizen={avaliando}
        onFechar={() => setAvaliando(null)}
        onSucesso={aoAvaliarSucesso}
      />

      <DrawerDetalhesKaizen
        kaizen={detalhe}
        onFechar={() => setDetalhe(null)}
        onAvaliar={abrirAvaliacao}
      />
    </div>
  )
}
