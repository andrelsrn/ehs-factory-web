import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Eye,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  cacheKeyAcidentes,
  cacheKeySetores,
  getAcidentes,
  getErrorMessage,
  getSetores,
  peekCache,
} from '../services/api'
import type { Acidente, GravidadeAcidente, Setor, TipoAcidente } from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, SeloFiltroAtivo } from '../components/ui/Card'
import { rolarParaSecao } from '../utils/scroll'
import { IconBox } from '../components/ui/IconBox'
import { PaginacaoTabela } from '../components/ui/PaginacaoTabela'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovoAcidente } from '../components/acidentes/ModalNovoAcidente'
import { DrawerDetalhesAcidente } from '../components/acidentes/DrawerDetalhesAcidente'
import {
  GRAVIDADE_ACIDENTE_LABEL,
  GRAVIDADE_ACIDENTE_TOM,
  STATUS_ACIDENTE_LABEL,
  STATUS_ACIDENTE_TOM,
  TIPO_ACIDENTE_LABEL,
  TIPO_ACIDENTE_TOM,
  formatarDataHoraBr,
} from '../utils/acidentes'
import { formatarNumero, pluralizar } from '../utils/format'

const TIPOS_ACIDENTE_VALIDOS: ReadonlyArray<TipoAcidente> = ['TYPICAL', 'COMMUTE', 'NEAR_MISS']
const GRAVIDADES_VALIDAS: ReadonlyArray<GravidadeAcidente> = ['WITHOUT_LEAVE', 'WITH_LEAVE', 'FATAL']
const TAMANHO_PAGINA_ACIDENTES = 10

export default function Acidentes() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabelaRef = useRef<HTMLDivElement | null>(null)

  const [acidentes, setAcidentes] = useState<Acidente[]>(() => {
    const cached = peekCache<Acidente[]>(cacheKeyAcidentes())
    return cached ? [...cached].sort((a, b) => b.dataHoraOcorrencia.localeCompare(a.dataHoraOcorrencia)) : []
  })
  const [setores, setSetores] = useState<Setor[]>(() => peekCache<Setor[]>(cacheKeySetores()) ?? [])
  const [carregando, setCarregando] = useState<boolean>(() => peekCache<Acidente[]>(cacheKeyAcidentes()) === null)
  const [erro, setErro] = useState<string | null>(null)

  // Filtros inicializados a partir da URL (?tipo=WITH_LEAVE | ACIDENTES | NEAR_MISS | ... e ?gravidade=...)
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const [somenteAcidentes, setSomenteAcidentes] = useState<boolean>(() => {
    const t = (searchParams.get('tipo') ?? '').toUpperCase()
    return t === 'ACIDENTES'
  })
  const [tipoFiltro, setTipoFiltro] = useState<'' | TipoAcidente>(() => {
    const t = (searchParams.get('tipo') ?? '').toUpperCase()
    return TIPOS_ACIDENTE_VALIDOS.includes(t as TipoAcidente) ? (t as TipoAcidente) : ''
  })
  const [gravidadeFiltro, setGravidadeFiltro] = useState<'' | GravidadeAcidente>(() => {
    const g = (searchParams.get('gravidade') ?? searchParams.get('tipo') ?? '').toUpperCase()
    return GRAVIDADES_VALIDAS.includes(g as GravidadeAcidente) ? (g as GravidadeAcidente) : ''
  })
  const [setorFiltro, setSetorFiltro] = useState('')

  // Modais e notificações
  const [modalAberto, setModalAberto] = useState(false)
  const [selecionado, setSelecionado] = useState<Acidente | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const carregarOcorrencias = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<Acidente[]>(cacheKeyAcidentes()) !== null
    if (!temCache) setCarregando(true)
    setErro(null)
    try {
      const lista = await getAcidentes(forcar)
      // Ordena do mais recente para o mais antigo
      const ordenada = [...lista].sort((a, b) => b.dataHoraOcorrencia.localeCompare(a.dataHoraOcorrencia))
      setAcidentes(ordenada)
    } catch (e) {
      setErro(getErrorMessage(e))
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregarOcorrencias()
  }, [carregarOcorrencias])

  useEffect(() => {
    void getSetores()
      .then(setSetores)
      .catch(() => {
        // Falha auxiliar de setores não bloqueia a listagem principal
      })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const resumo = useMemo(() => {
    const acidentesReais = acidentes.filter((a) => a.tipoAcidente !== 'NEAR_MISS').length
    const quaseAcidentes = acidentes.filter((a) => a.tipoAcidente === 'NEAR_MISS').length
    const comAfastamento = acidentes.filter((a) => a.gravidade === 'WITH_LEAVE').length
    const comCat = acidentes.filter((a) => Boolean(a.numeroCat)).length
    return { acidentesReais, quaseAcidentes, comAfastamento, comCat }
  }, [acidentes])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return acidentes.filter((a) => {
      if (somenteAcidentes && a.tipoAcidente === 'NEAR_MISS') return false
      if (tipoFiltro && a.tipoAcidente !== tipoFiltro) return false
      if (gravidadeFiltro && a.gravidade !== gravidadeFiltro) return false
      if (setorFiltro && a.setorOcorrenciaId !== setorFiltro) return false
      if (!termo) return true
      return (
        a.descricao.toLowerCase().includes(termo) ||
        a.nomeColaborador.toLowerCase().includes(termo) ||
        a.matriculaColaborador.toLowerCase().includes(termo) ||
        (a.numeroCat ?? '').toLowerCase().includes(termo) ||
        a.numeroProtocolo.toLowerCase().includes(termo)
      )
    })
  }, [acidentes, busca, somenteAcidentes, tipoFiltro, gravidadeFiltro, setorFiltro])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / TAMANHO_PAGINA_ACIDENTES))
  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const itensPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA_ACIDENTES
    return filtrados.slice(inicio, inicio + TAMANHO_PAGINA_ACIDENTES)
  }, [filtrados, paginaSegura])

  const temFiltroAtivo = Boolean(
    busca.trim() || somenteAcidentes || tipoFiltro || gravidadeFiltro || setorFiltro
  )

  const sincronizarUrl = (
    acidentesFlag: boolean,
    proximoTipo: '' | TipoAcidente,
    proximaGravidade: '' | GravidadeAcidente
  ) => {
    const params = new URLSearchParams()
    if (acidentesFlag) params.set('tipo', 'ACIDENTES')
    else if (proximoTipo) params.set('tipo', proximoTipo)
    if (proximaGravidade) {
      if (!acidentesFlag && !proximoTipo && proximaGravidade === 'WITH_LEAVE') {
        params.set('tipo', 'WITH_LEAVE')
      } else {
        params.set('gravidade', proximaGravidade)
      }
    }
    setSearchParams(params, { replace: true })
  }

  const limparFiltros = () => {
    setBusca('')
    setSomenteAcidentes(false)
    setTipoFiltro('')
    setGravidadeFiltro('')
    setSetorFiltro('')
    setPagina(0)
    setSearchParams({}, { replace: true })
  }

  const cardTodosAtivo = !somenteAcidentes && !tipoFiltro && !gravidadeFiltro
  const cardAcidentesAtivo = somenteAcidentes && !tipoFiltro && !gravidadeFiltro
  const cardQuaseAcidentesAtivo = !somenteAcidentes && tipoFiltro === 'NEAR_MISS' && !gravidadeFiltro
  const cardComAfastamentoAtivo = !somenteAcidentes && !tipoFiltro && gravidadeFiltro === 'WITH_LEAVE'

  const selecionarCardTodos = () => {
    setSomenteAcidentes(false)
    setTipoFiltro('')
    setGravidadeFiltro('')
    sincronizarUrl(false, '', '')
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardAcidentes = () => {
    const proximo = !cardAcidentesAtivo
    setSomenteAcidentes(proximo)
    setTipoFiltro('')
    setGravidadeFiltro('')
    sincronizarUrl(proximo, '', '')
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardQuaseAcidentes = () => {
    const proximo: '' | TipoAcidente = cardQuaseAcidentesAtivo ? '' : 'NEAR_MISS'
    setSomenteAcidentes(false)
    setTipoFiltro(proximo)
    setGravidadeFiltro('')
    sincronizarUrl(false, proximo, '')
    rolarParaSecao(tabelaRef.current)
  }

  const selecionarCardComAfastamento = () => {
    const proximo: '' | GravidadeAcidente = cardComAfastamentoAtivo ? '' : 'WITH_LEAVE'
    setSomenteAcidentes(false)
    setTipoFiltro('')
    setGravidadeFiltro(proximo)
    sincronizarUrl(false, '', proximo)
    rolarParaSecao(tabelaRef.current)
  }

  const rotuloFiltroCard = cardAcidentesAtivo
    ? 'Tipo: Acidentes (Típicos e Trajeto)'
    : cardQuaseAcidentesAtivo
      ? 'Tipo: Quase-Acidentes'
      : cardComAfastamentoAtivo
        ? 'Gravidade: Com Afastamento'
        : null

  const aoRegistrarSucesso = (criado: Acidente) => {
    setToast(`Ocorrência ${criado.numeroProtocolo} registrada com sucesso.`)
    void carregarOcorrencias()
  }

  const aoAtualizarInvestigacao = (atualizado: Acidente) => {
    setSelecionado(atualizado)
    setToast(`Investigação de ${atualizado.numeroProtocolo} atualizada com sucesso.`)
    void carregarOcorrencias()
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
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">Acidentes e Ocorrências</h1>
          <p className="mt-0.5 text-sm text-body">
            Registro, acompanhamento de CAT, gravidade e análise de causas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Registrar Acidente
        </button>
      </div>

      {/* Cards de resumo */}
      {(!erro || acidentes.length > 0) && (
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
              ariaLabel="Exibir todas as ocorrências registradas"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ClipboardList} cor="sky" />
                  {cardTodosAtivo && <SeloFiltroAtivo destaque rotulo="Todos" />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">
                  Total de Ocorrências
                </p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(acidentes.length)}
                </p>
              </div>
              <p className="mt-2 text-xs text-[var(--featured-label)] tabular-nums">
                {pluralizar(resumo.comCat, 'CAT emitida', 'CATs emitidas')}
              </p>
            </Card>

            <Card
              ativo={cardAcidentesAtivo}
              onClick={selecionarCardAcidentes}
              ariaLabel="Filtrar acidentes típicos e de trajeto"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={AlertTriangle} cor="amber" />
                  {cardAcidentesAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Acidentes</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.acidentesReais)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Típicos e de trajeto (exclui quase-acidentes)</p>
            </Card>

            <Card
              ativo={cardQuaseAcidentesAtivo}
              onClick={selecionarCardQuaseAcidentes}
              ariaLabel="Filtrar quase-acidentes"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ShieldCheck} cor="emerald" />
                  {cardQuaseAcidentesAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Quase-Acidentes</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.quaseAcidentes)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Alertas preventivos reportados</p>
            </Card>

            <Card
              ativo={cardComAfastamentoAtivo}
              onClick={selecionarCardComAfastamento}
              ariaLabel="Filtrar ocorrências com afastamento"
              className="flex h-full min-w-0 flex-col justify-between p-[18px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ShieldAlert} cor="red" />
                  {cardComAfastamentoAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Com Afastamento</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.comAfastamento)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Ocorrências com afastamento laboral</p>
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
              placeholder="Buscar por descrição, colaborador ou nº da CAT..."
              aria-label="Buscar por descrição, colaborador ou nº da CAT"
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
              onChange={(e) => {
                const novoTipo = e.target.value as '' | TipoAcidente
                setSomenteAcidentes(false)
                setTipoFiltro(novoTipo)
                sincronizarUrl(false, novoTipo, gravidadeFiltro)
              }}
              aria-label="Filtrar por tipo de acidente"
              className={inputCls}
            >
              <option value="">{somenteAcidentes ? 'Típico + Trajeto' : 'Todos os tipos'}</option>
              <option value="TYPICAL">Típico</option>
              <option value="COMMUTE">Trajeto</option>
              <option value="NEAR_MISS">Quase-Acidente</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={gravidadeFiltro}
              onChange={(e) => {
                const novaGravidade = e.target.value as '' | GravidadeAcidente
                setGravidadeFiltro(novaGravidade)
                sincronizarUrl(somenteAcidentes, tipoFiltro, novaGravidade)
              }}
              aria-label="Filtrar por gravidade"
              className={inputCls}
            >
              <option value="">Todas as gravidades</option>
              <option value="WITHOUT_LEAVE">Sem Afastamento</option>
              <option value="WITH_LEAVE">Com Afastamento</option>
              <option value="FATAL">Fatal</option>
            </select>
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
              Exibindo <strong className="font-semibold text-main">{formatarNumero(itensPagina.length)}</strong> de{' '}
              <strong className="font-semibold text-main">{formatarNumero(filtrados.length)}</strong>{' '}
              {pluralizar(filtrados.length, 'ocorrência', 'ocorrências', false)}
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

      {/* Alerta de erro */}
      {erro && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
        >
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => void carregarOcorrencias(true)}
            className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Tabela de Ocorrências */}
      <div ref={tabelaRef} className="min-w-0 scroll-mt-4">
        <Card className="min-w-0 overflow-hidden p-0">
        <TabelaResponsiva>
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-subcard/60">
                {[
                  'Data / Hora',
                  'Colaborador',
                  'Setor',
                  'Tipo',
                  'Gravidade',
                  'Parte do Corpo',
                  'CAT',
                  'Ação',
                ].map((col) => (
                  <th
                    key={col}
                    className={`px-4 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${
                      col === 'Ação' ? 'text-right' : ''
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
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="mt-1.5 h-3 w-24" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="mt-1.5 h-3 w-20" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-5 w-28 rounded-full" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Skeleton className="ml-auto h-7 w-24 rounded-full" />
                    </td>
                  </tr>
                ))}

              {!carregando && !erro && filtrados.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <AlertTriangle className="h-8 w-8 opacity-50" />
                      <p className="text-sm font-medium">Nenhuma ocorrência encontrada</p>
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
                itensPagina.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelecionado(item)}
                    className="cursor-pointer border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                  >
                    <td className="px-4 py-3.5 tabular-nums">
                      <p className="text-sm font-semibold text-main">
                        {formatarDataHoraBr(item.dataHoraOcorrencia)}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-muted">{item.numeroProtocolo}</span>
                        <Badge tom={STATUS_ACIDENTE_TOM[item.status]}>{STATUS_ACIDENTE_LABEL[item.status]}</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-semibold text-main">{item.nomeColaborador}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">{item.matriculaColaborador}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-body">{item.nomeSetorOcorrencia}</td>
                    <td className="px-4 py-3.5">
                      <Badge tom={TIPO_ACIDENTE_TOM[item.tipoAcidente]}>
                        {TIPO_ACIDENTE_LABEL[item.tipoAcidente]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tom={GRAVIDADE_ACIDENTE_TOM[item.gravidade]}>
                        {GRAVIDADE_ACIDENTE_LABEL[item.gravidade]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-body">{item.parteCorpoAtingida ?? '—'}</td>
                    <td className="px-4 py-3.5">
                      {item.numeroCat ? (
                        <span className="inline-flex rounded-lg bg-subcard px-2.5 py-1 font-mono text-xs font-semibold text-main tabular-nums">
                          {item.numeroCat}
                        </span>
                      ) : (
                        <span className="text-sm text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelecionado(item)
                        }}
                        className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                      >
                        <Eye className="h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110" />
                        Ver detalhes
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          </TabelaResponsiva>

          <PaginacaoTabela
            carregando={carregando}
            paginaAtual={paginaSegura}
            totalPaginas={totalPaginas}
            totalItens={filtrados.length}
            rotuloSingular="ocorrência"
            rotuloPlural="ocorrências"
            onMudarPagina={setPagina}
          />
        </Card>
      </div>

      {/* Modais */}
      <ModalNovoAcidente
        aberto={modalAberto}
        setores={setores}
        onFechar={() => setModalAberto(false)}
        onSucesso={aoRegistrarSucesso}
      />

      <DrawerDetalhesAcidente
        acidente={selecionado}
        onFechar={() => setSelecionado(null)}
        onAtualizado={aoAtualizarInvestigacao}
      />
    </div>
  )
}
