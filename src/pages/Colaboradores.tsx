import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react'
import { getColaboradores, getErrorMessage, getSetores } from '../services/api'
import type { Colaborador, Setor, StatusColaborador } from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalNovoColaborador } from '../components/colaboradores/ModalNovoColaborador'
import { ModalEditarColaborador } from '../components/colaboradores/ModalEditarColaborador'
import { DrawerDetalhesColaborador } from '../components/colaboradores/DrawerDetalhesColaborador'
import {
  STATUS_COLABORADOR_LABEL,
  STATUS_COLABORADOR_TOM,
  formatarDataBr,
} from '../utils/colaboradores'
import { formatarDias, formatarNumero, pluralizar } from '../utils/format'

const TAMANHO_PAGINA = 10
const LOTE_BUSCA_GLOBAL = 1000

export default function Colaboradores() {
  const [todosColaboradores, setTodosColaboradores] = useState<Colaborador[]>([])
  const [setores, setSetores] = useState<Setor[]>([])
  const [pagina, setPagina] = useState(0)

  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  // Filtros globais sobre toda a base em cache no cliente
  const [busca, setBusca] = useState('')
  const [setorFiltro, setSetorFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<'' | StatusColaborador>('')

  // Modais / Toast
  const [modalAberto, setModalAberto] = useState(false)
  const [editando, setEditando] = useState<Colaborador | null>(null)
  const [detalheId, setDetalheId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const carregarBaseCompleta = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const primeira = await getColaboradores({ page: 0, size: LOTE_BUSCA_GLOBAL })
      let acumulado = [...(primeira.content ?? [])]
      const paginasRestantes = (primeira.totalPages ?? 1) - 1

      if (paginasRestantes > 0) {
        const promessas = Array.from({ length: paginasRestantes }, (_, idx) =>
          getColaboradores({ page: idx + 1, size: LOTE_BUSCA_GLOBAL })
        )
        const extras = await Promise.all(promessas)
        for (const p of extras) {
          acumulado = acumulado.concat(p.content ?? [])
        }
      }

      setTodosColaboradores(acumulado)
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

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return todosColaboradores.filter((c) => {
      if (setorFiltro && c.setorId !== setorFiltro) return false
      if (statusFiltro && c.status !== statusFiltro) return false
      if (!termo) return true
      return (
        c.nomeCompleto.toLowerCase().includes(termo) ||
        (c.matricula ?? '').toLowerCase().includes(termo) ||
        c.cargo.toLowerCase().includes(termo)
      )
    })
  }, [todosColaboradores, busca, setorFiltro, statusFiltro])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / TAMANHO_PAGINA))
  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const itensPagina = useMemo(() => {
    const inicio = paginaSegura * TAMANHO_PAGINA
    return filtrados.slice(inicio, inicio + TAMANHO_PAGINA)
  }, [filtrados, paginaSegura])

  const temFiltroAtivo = Boolean(busca.trim() || setorFiltro || statusFiltro)

  const limparFiltros = () => {
    setBusca('')
    setSetorFiltro('')
    setStatusFiltro('')
    setPagina(0)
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
        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Novo Colaborador
        </button>
      </div>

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
                setStatusFiltro(e.target.value as '' | StatusColaborador)
                setPagina(0)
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
              className="w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main transition-colors hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-50"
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
          {temFiltroAtivo && !carregando && <span className="text-accent">Busca global ativa em toda a base</span>}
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
            onClick={() => void carregarBaseCompleta()}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Tabela de Colaboradores */}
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
                          className="mt-1 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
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
                        {colab.turno}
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
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            abrirEdicao(colab)
                          }}
                          title="Editar colaborador"
                          aria-label={`Editar ${colab.nomeCompleto}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3 py-1.5 text-xs font-semibold text-main transition-colors hover:border-line-strong"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDetalheId(colab.id)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main transition-colors hover:border-line-strong"
                        >
                          <Eye className="h-3.5 w-3.5" />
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
              className="inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main transition-colors hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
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
              className="inline-flex items-center gap-1 rounded-full border border-line bg-subcard px-3.5 py-1.5 font-semibold text-main transition-colors hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              Próxima
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </Card>

      {/* Modais */}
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

      <DrawerDetalhesColaborador
        colaboradorId={detalheId}
        onFechar={() => setDetalheId(null)}
        onEditar={abrirEdicao}
      />
    </div>
  )
}
