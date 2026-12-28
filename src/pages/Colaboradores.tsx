import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FileHeart,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import {
  cacheKeyAfastamentos,
  cacheKeyColaboradores,
  cacheKeySetores,
  getAfastamentos,
  getColaboradores,
  getErrorMessage,
  getSetores,
  peekCache,
} from '../services/api'
import type { Afastamento, Colaborador, Page, Setor, StatusColaborador } from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, SeloFiltroAtivo } from '../components/ui/Card'
import { rolarParaSecao } from '../utils/scroll'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovoColaborador } from '../components/colaboradores/ModalNovoColaborador'
import { ModalEditarColaborador } from '../components/colaboradores/ModalEditarColaborador'
import { DrawerDetalhesColaborador } from '../components/colaboradores/DrawerDetalhesColaborador'
import { useAuth } from '../contexts/auth'
import {
  STATUS_COLABORADOR_LABEL,
  STATUS_COLABORADOR_TOM,
  derivarStatusColaborador,
  formatarDataBr,
  formatarTurno,
} from '../utils/colaboradores'
import { formatarDias, formatarNumero, pluralizar } from '../utils/format'

const TAMANHO_PAGINA = 10
const LOTE_BUSCA_GLOBAL = 1000
const STATUS_VALIDOS: ReadonlyArray<StatusColaborador> = [
  'ACTIVE',
  'ON_LEAVE',
  'TERMINATED',
  'PRE_ADMISSION',
  'UNFIT_ADMISSION',
]

export default function Colaboradores() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  // SAUDE acessa a listagem apenas para consulta (sem cadastro/edição)
  const somenteLeitura = user?.papel === 'SAUDE'
  const tabelaRef = useRef<HTMLDivElement | null>(null)

  const [todosColaboradores, setTodosColaboradores] = useState<Colaborador[]>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: LOTE_BUSCA_GLOBAL }))?.content ?? []
  )
  const [afastamentos, setAfastamentos] = useState<Afastamento[]>(
    () => peekCache<Afastamento[]>(cacheKeyAfastamentos()) ?? []
  )
  const [setores, setSetores] = useState<Setor[]>(() => peekCache<Setor[]>(cacheKeySetores()) ?? [])
  const [pagina, setPagina] = useState(0)

  const [carregando, setCarregando] = useState<boolean>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: LOTE_BUSCA_GLOBAL })) === null
  )
  const [erro, setErro] = useState<string | null>(null)

  // Filtros globais sobre toda a base em cache no cliente (inicializados via URL)
  const [busca, setBusca] = useState('')
  const [setorFiltro, setSetorFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<'' | StatusColaborador>(() => {
    const st = (searchParams.get('status') ?? '').toUpperCase()
    return STATUS_VALIDOS.includes(st as StatusColaborador) ? (st as StatusColaborador) : ''
  })

  // Modais / Toast
  const [modalAberto, setModalAberto] = useState(false)
  const [editando, setEditando] = useState<Colaborador | null>(null)
  const [detalheId, setDetalheId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const carregarBaseCompleta = useCallback(async (forcar = false) => {
    const temCache =
      !forcar && peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: LOTE_BUSCA_GLOBAL })) !== null
    if (!temCache) setCarregando(true)
    setErro(null)
    try {
      const [primeira, listaAfastamentos] = await Promise.all([
        getColaboradores({ page: 0, size: LOTE_BUSCA_GLOBAL }, forcar),
        getAfastamentos(forcar).catch(() => [] as Afastamento[]),
      ])
      let acumulado = [...(primeira.content ?? [])]
      const paginasRestantes = (primeira.totalPages ?? 1) - 1

      if (paginasRestantes > 0) {
        const promessas = Array.from({ length: paginasRestantes }, (_, idx) =>
          getColaboradores({ page: idx + 1, size: LOTE_BUSCA_GLOBAL }, forcar)
        )
        const extras = await Promise.all(promessas)
        for (const p of extras) {
          acumulado = acumulado.concat(p.content ?? [])
        }
      }

      setTodosColaboradores(acumulado)
      setAfastamentos(listaAfastamentos)
    } catch (e) {
      setErro(getErrorMessage(e))
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregarBaseCompleta()
  }, [carregarBaseCompleta])

  useEffect(() => {
    void getSetores()
      .then(setSetores)
      .catch(() => {
        // Setores são carregados de forma auxiliar; falha não bloqueia a listagem
      })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const colaboradoresComStatus = useMemo(
    () =>
      todosColaboradores.map((c) => ({
        ...c,
        status: derivarStatusColaborador(c, afastamentos),
      })),
    [todosColaboradores, afastamentos]
  )

  const resumo = useMemo(() => {
    const ativos = colaboradoresComStatus.filter((c) => c.status === 'ACTIVE').length
    const afastados = colaboradoresComStatus.filter((c) => c.status === 'ON_LEAVE').length
    const preAdmissao = colaboradoresComStatus.filter((c) => c.status === 'PRE_ADMISSION').length
    const desligados = colaboradoresComStatus.filter((c) => c.status === 'TERMINATED').length
    return { ativos, afastados, preAdmissao, desligados }
  }, [colaboradoresComStatus])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return colaboradoresComStatus.filter((c) => {
      if (setorFiltro && c.setorId !== setorFiltro) return false
      if (statusFiltro && c.status !== statusFiltro) return false
      if (!termo) return true
      return (
        c.nomeCompleto.toLowerCase().includes(termo) ||
        (c.matricula ?? '').toLowerCase().includes(termo) ||
        c.cargo.toLowerCase().includes(termo)
      )
    })
  }, [colaboradoresComStatus, busca, setorFiltro, statusFiltro])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / TAMANHO_PAGINA))
  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const itensPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA
    return filtrados.slice(inicio, inicio + TAMANHO_PAGINA)
  }, [filtrados, paginaSegura])

  const temFiltroAtivo = Boolean(busca.trim() || setorFiltro || statusFiltro)

  const sincronizarStatusUrl = (proximoStatus: '' | StatusColaborador) => {
    const params = new URLSearchParams()
    if (proximoStatus) params.set('status', proximoStatus)
    setSearchParams(params, { replace: true })
  }

  const selecionarCardStatus = (alvo: '' | StatusColaborador) => {
    const proximo: '' | StatusColaborador = alvo !== '' && statusFiltro === alvo ? '' : alvo
    setStatusFiltro(proximo)
    setPagina(0)
    sincronizarStatusUrl(proximo)
    rolarParaSecao(tabelaRef.current)
  }

  const limparFiltros = () => {
    setBusca('')
    setSetorFiltro('')
    setStatusFiltro('')
    setPagina(0)
    setSearchParams({}, { replace: true })
  }

  const aoCadastrarSucesso = (criado: Colaborador) => {
    setToast(`Colaborador "${criado.nomeCompleto}" cadastrado com sucesso.`)
    setPagina(0)
    void carregarBaseCompleta()
  }

  const aoEditarSucesso = (atualizado: Colaborador) => {
    setToast(`Dados de "${atualizado.nomeCompleto}" atualizados com sucesso.`)
    void carregarBaseCompleta()
  }

  const abrirEdicao = (colab: Colaborador) => {
    setDetalheId(null)
    setEditando(colab)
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

      {/* Header & Ação Principal */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">Colaboradores</h1>
          <p className="mt-0.5 text-sm text-body">Gestão de efetivo, turnos, setores e tempo de casa</p>
        </div>
        {somenteLeitura ? (
          <Badge tom="info">Modo leitura · Saúde</Badge>
        ) : (
          <button
            type="button"
            onClick={() => setModalAberto(true)}
            className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Novo Colaborador
          </button>
        )}
      </div>

      {/* Cards de KPI interativos */}
      {(!erro || todosColaboradores.length > 0) && (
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
              ativo={statusFiltro === ''}
              onClick={() => selecionarCardStatus('')}
              ariaLabel="Exibir todos os colaboradores"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Users} cor="sky" />
                  {statusFiltro === '' && <SeloFiltroAtivo destaque rotulo="Todos" />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">
                  Total de Colaboradores
                </p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(todosColaboradores.length)}
                </p>
              </div>
              <p className="mt-2 text-xs text-[var(--featured-label)] tabular-nums">
                {pluralizar(resumo.desligados, 'desligado no histórico', 'desligados no histórico')}
              </p>
            </Card>

            <Card
              ativo={statusFiltro === 'ACTIVE'}
              onClick={() => selecionarCardStatus('ACTIVE')}
              ariaLabel="Filtrar colaboradores ativos"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={UserCheck} cor="emerald" />
                  {statusFiltro === 'ACTIVE' && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Colaboradores Ativos</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.ativos)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Efetivo em operação regular</p>
            </Card>

            <Card
              ativo={statusFiltro === 'ON_LEAVE'}
              onClick={() => selecionarCardStatus('ON_LEAVE')}
              ariaLabel="Filtrar colaboradores afastados"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={CalendarX} cor={resumo.afastados > 0 ? 'amber' : 'emerald'} />
                  {statusFiltro === 'ON_LEAVE' && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Afastados</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.afastados)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Em afastamento médico / INSS</p>
            </Card>

            <Card
              ativo={statusFiltro === 'PRE_ADMISSION'}
              onClick={() => selecionarCardStatus('PRE_ADMISSION')}
              ariaLabel="Filtrar candidatos em pré-admissão"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ClipboardCheck} cor="sky" />
                  {statusFiltro === 'PRE_ADMISSION' && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Pré-admissão (ASO)</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.preAdmissao)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Aguardando conclusão admissional</p>
            </Card>
          </>
        )}
      </div>
      )}

      {/* Barra de Busca e Filtros */}
      <Card className="min-w-0 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                setPagina(0)
              }}
              placeholder="Buscar por nome, matrícula ou cargo em toda a base..."
              aria-label="Buscar por nome, matrícula ou cargo"
              className={`${inputCls} pr-9 pl-10`}
            />
            {busca && (
              <button
                type="button"
                onClick={() => {
                  setBusca('')
                  setPagina(0)
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={setorFiltro}
              onChange={(e) => {
                setSetorFiltro(e.target.value)
                setPagina(0)
              }}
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

          <div className="md:col-span-2">
            <select
              value={statusFiltro}
              onChange={(e) => {
                const novoStatus = e.target.value as '' | StatusColaborador
                setStatusFiltro(novoStatus)
                setPagina(0)
                sincronizarStatusUrl(novoStatus)
              }}
              aria-label="Filtrar por status"
              className={inputCls}
            >
              <option value="">Todos os status</option>
              <option value="ACTIVE">Ativo</option>
              <option value="PRE_ADMISSION">Pré-admissão</option>
              <option value="ON_LEAVE">Afastado</option>
              <option value="UNFIT_ADMISSION">Inapto na admissão</option>
              <option value="TERMINATED">Desligado</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 md:col-span-2">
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
            <Skeleton className="h-4 w-56" />
          ) : (
            <span className="tabular-nums">
              Exibindo <strong className="font-semibold text-main">{formatarNumero(itensPagina.length)}</strong> de{' '}
              <strong className="font-semibold text-main">{formatarNumero(filtrados.length)}</strong>{' '}
              {pluralizar(filtrados.length, 'registro', 'registros', false)}
              {temFiltroAtivo &&
                todosColaboradores.length !== filtrados.length &&
                ` · ${pluralizar(todosColaboradores.length, 'colaborador', 'colaboradores')} no total`}
            </span>
          )}
          {temFiltroAtivo && !carregando && (
            <div className="flex flex-wrap items-center gap-2">
              {statusFiltro && <Badge tom="info">{`Status: ${STATUS_COLABORADOR_LABEL[statusFiltro]}`}</Badge>}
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
            onClick={() => void carregarBaseCompleta(true)}
            className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Tabela de Colaboradores */}
      <div ref={tabelaRef} className="min-w-0 scroll-mt-4">
        <Card className="min-w-0 overflow-hidden p-0">
        <TabelaResponsiva>
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-subcard/60">
                {[
                  'Colaborador',
                  'Cargo',
                  'Setor',
                  'Turno',
                  'Admissão & Tempo de Casa',
                  'Status',
                  'Ação',
                ].map((coluna) => (
                  <th
                    key={coluna}
                    className={`px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${
                      coluna === 'Ação' ? 'text-right' : ''
                    }`}
                  >
                    {coluna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {carregando &&
                Array.from({ length: 6 }, (_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-44" />
                      <Skeleton className="mt-1.5 h-3 w-24" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-32" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-12" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="mt-1.5 h-3 w-16" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Skeleton className="ml-auto h-7 w-24 rounded-full" />
                    </td>
                  </tr>
                ))}

              {!carregando && !erro && itensPagina.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <Users className="h-8 w-8 opacity-50" />
                      <p className="text-sm font-medium">Nenhum colaborador encontrado</p>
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
                itensPagina.map((colab) => (
                  <tr
                    key={colab.id}
                    onClick={() => setDetalheId(colab.id)}
                    className="cursor-pointer border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-main">{colab.nomeCompleto}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                        {colab.matricula ?? 'Sem matrícula'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-body">{colab.cargo}</td>
                    <td className="px-5 py-3.5 text-sm text-body">{colab.nomeSetor}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-subcard px-2.5 py-0.5 text-xs font-semibold text-main">
                        {formatarTurno(colab.turno)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <p className="text-sm font-medium text-main">{formatarDataBr(colab.dataAdmissao)}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {colab.diasDeCasaAtuais !== null
                          ? formatarDias(colab.diasDeCasaAtuais)
                          : 'Aguardando ASO'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tom={STATUS_COLABORADOR_TOM[colab.status]}>
                        {STATUS_COLABORADOR_LABEL[colab.status]}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        {somenteLeitura ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/saude/prontuario/${colab.id}`)
                            }}
                            title="Abrir prontuário digital"
                            aria-label={`Abrir prontuário de ${colab.nomeCompleto}`}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3 py-1.5 text-xs font-semibold text-main"
                          >
                            <FileHeart className="h-3.5 w-3.5 text-accent transition-transform duration-150 group-hover:scale-110" />
                            Abrir Prontuário
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              abrirEdicao(colab)
                            }}
                            title="Editar colaborador"
                            aria-label={`Editar ${colab.nomeCompleto}`}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3 py-1.5 text-xs font-semibold text-main"
                          >
                            <Pencil className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-rotate-12" />
                            Editar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDetalheId(colab.id)
                          }}
                          className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                        >
                          <Eye className="h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110" />
                          Ver detalhes
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </TabelaResponsiva>

        {/* Rodapé de paginação */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3.5 text-xs text-muted sm:flex-row sm:px-5">
          {carregando ? (
            <Skeleton className="h-4 w-40" />
          ) : (
            <span className="tabular-nums">
              Total de <strong className="font-semibold text-main">{formatarNumero(filtrados.length)}</strong>{' '}
              {pluralizar(filtrados.length, 'colaborador', 'colaboradores', false)}
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={carregando || paginaSegura <= 0}
              onClick={() => setPagina(Math.max(0, paginaSegura - 1))}
              className="btn-action group inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main hover:border-line-strong disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 group-disabled:translate-x-0" />
              Anterior
            </button>
            {carregando ? (
              <Skeleton className="h-4 w-24" />
            ) : (
              <span className="px-2 font-medium text-body tabular-nums">
                Página <strong className="text-main">{paginaSegura + 1}</strong> de{' '}
                <strong className="text-main">{totalPaginas}</strong>
              </span>
            )}
            <button
              type="button"
              disabled={carregando || paginaSegura + 1 >= totalPaginas}
              onClick={() => setPagina(paginaSegura + 1)}
              className="btn-action group inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main hover:border-line-strong disabled:opacity-50"
            >
              Próxima
              <ChevronRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-disabled:translate-x-0" />
            </button>
          </div>
          </div>
        </Card>
      </div>

      {/* Modais (cadastro/edição indisponíveis em modo leitura) */}
      {!somenteLeitura && (
        <>
          <ModalNovoColaborador
            aberto={modalAberto}
            setores={setores}
            onFechar={() => setModalAberto(false)}
            onSucesso={aoCadastrarSucesso}
          />

          <ModalEditarColaborador
            colaborador={editando}
            setores={setores}
            onFechar={() => setEditando(null)}
            onSucesso={aoEditarSucesso}
          />
        </>
      )}

      <DrawerDetalhesColaborador
        colaboradorId={detalheId}
        statusEfetivo={
          detalheId ? colaboradoresComStatus.find((c) => c.id === detalheId)?.status : undefined
        }
        onFechar={() => setDetalheId(null)}
        onEditar={somenteLeitura ? undefined : abrirEdicao}
      />
    </div>
  )
}
