import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  FileHeart,
  HardHat,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import {
  cacheKeyConsultas,
  cacheKeyDashboard,
  cacheKeyKaizens,
  getConsultas,
  getDashboard,
  getErrorMessage,
  getKaizens,
  peekCache,
} from '../services/api'
import type {
  AcidentePorParteCorpo,
  AcidentePorSetor,
  ComparativoPeriodoAnterior,
  ConsultaOcupacional,
  DashboardCompletoResponse,
  Kaizen,
  KpisGerais,
} from '../services/api'
import { formatarMesReferencia } from '../utils/dashboard'
import {
  agregarRebaKaizens,
  formatarNumero,
  formatarPercentual,
  formatarSaldoReba,
  pluralizar,
} from '../utils/format'
import { formatarDataBr, formatarTurno, hojeIso } from '../utils/colaboradores'
import { formatarGrupoAnatomico } from '../utils/acidentes'
import {
  STATUS_CONSULTA_LABEL,
  STATUS_CONSULTA_TOM,
  TIPO_CONSULTA_LABEL,
  isConsultaVencida,
} from '../utils/saude'
import { Badge } from '../components/ui/Badge'
import type { TomSemantico } from '../components/ui/Badge'
import { Card, CardHeader } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ChartTooltip } from '../components/ui/ChartTooltip'
import { podeAcessarRota, useAuth } from '../contexts/auth'
import { CORES_GRAFICO, useTheme } from '../theme/theme'

function saudacao(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

function SemDados({ mensagem = 'Sem registros no período' }: { mensagem?: string }) {
  return <p className="flex h-full items-center justify-center text-sm text-muted">{mensagem}</p>
}

function PainelGrafico({
  titulo,
  subtitulo,
  carregando,
  altura = 280,
  extra,
  children,
  className = '',
}: {
  titulo: string
  subtitulo?: string
  carregando: boolean
  altura?: number
  extra?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={`flex h-full min-w-0 flex-col p-[22px] ${className}`}>
      <CardHeader titulo={titulo} subtitulo={subtitulo} extra={extra} />
      <div style={{ height: altura }} className="w-full min-w-0">
        {carregando ? <Skeleton className="h-full w-full" /> : children}
      </div>
    </Card>
  )
}

function TooltipSetor({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]?.payload as AcidentePorSetor | undefined
  if (!item) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#F1F5F9] shadow-xl">
      <p className="mb-1.5 text-sm font-bold text-[#F1F5F9]">{item.nomeSetor}</p>
      <div className="space-y-1 font-mono tabular-nums">
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-[#94A3B8]">Grau de Risco:</span>
          <span className="font-semibold text-amber-400">{formatarNumero(item.grauRisco)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-[#94A3B8]">Total de Acidentes:</span>
          <span className="font-semibold text-sky-400">{formatarNumero(item.totalAcidentes)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-[#94A3B8]">Com Afastamento:</span>
          <span className="font-semibold text-red-400">{formatarNumero(item.acidentesComAfastamento)}</span>
        </p>
      </div>
    </div>
  )
}

function TooltipParteCorpo({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]?.payload as AcidentePorParteCorpo | undefined
  if (!item) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#F1F5F9] shadow-xl">
      <p className="font-bold text-[#F1F5F9]">{item.parteCorpo}</p>
      <p className="mb-1.5 text-[11px] text-sky-300">{formatarGrupoAnatomico(item.grupoAnatomico)}</p>
      <p className="font-mono tabular-nums text-[#F1F5F9]">
        <span className="font-sans text-[#94A3B8]">Ocorrências: </span>
        <span className="font-semibold text-[#F1F5F9]">
          {formatarNumero(item.quantidadeAcidentes)} ({formatarPercentual(item.percentual)})
        </span>
      </p>
    </div>
  )
}

function rotuloPeriodoAnterior(
  dataInicio: string | null | undefined,
  dataFim: string | null | undefined
): string | null {
  if (!dataInicio || !dataFim) return null
  const [a1, m1, d1] = dataInicio.slice(0, 10).split('-').map(Number)
  const [a2, m2, d2] = dataFim.slice(0, 10).split('-').map(Number)
  if (!a1 || !m1 || !d1 || !a2 || !m2 || !d2) return null

  const inicioMs = Date.UTC(a1, m1 - 1, d1)
  const fimMs = Date.UTC(a2, m2 - 1, d2)
  if (fimMs < inicioMs) return null

  const duracaoDias = Math.round((fimMs - inicioMs) / 86_400_000) + 1
  const fimAnt = new Date(inicioMs - 86_400_000)
  const inicioAnt = new Date(inicioMs - duracaoDias * 86_400_000)
  const fmtCurto = (dt: Date) =>
    `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
  return `${fmtCurto(inicioAnt)}–${fmtCurto(fimAnt)}`
}

function badgeVariacao(
  variacao: number | undefined,
  periodoAnteriorRotulo: string | null
): { texto: string; tom: TomSemantico } | null {
  if (variacao === undefined || variacao === null || !periodoAnteriorRotulo) return null
  if (variacao > 0) {
    return { texto: `▲ +${formatarNumero(variacao)} vs. ${periodoAnteriorRotulo}`, tom: 'perigo' }
  }
  if (variacao < 0) {
    return { texto: `▼ ${formatarNumero(variacao)} vs. ${periodoAnteriorRotulo}`, tom: 'sucesso' }
  }
  return { texto: `= 0 vs. ${periodoAnteriorRotulo}`, tom: 'neutro' }
}

interface CartaoKpi {
  titulo: string
  valor: number
  subtitulo: string
  subtituloTom?: 'risco' | 'sucesso' | 'neutro'
  icon: ComponentType<{ className?: string }>
  cor: 'sky' | 'red' | 'amber' | 'emerald'
  destino: string
  comparativo?: { texto: string; tom: TomSemantico } | null
}

function montarKpis(
  k: KpisGerais,
  subtituloReba: string,
  rebaMelhora: boolean,
  rebaPiora: boolean,
  comp?: ComparativoPeriodoAnterior,
  periodoAnteriorRotulo: string | null = null
): CartaoKpi[] {
  const efetivoTotal = k.colaboradoresAtivos + k.colaboradoresAfastados
  const percentualAfastados = efetivoTotal > 0 ? (k.colaboradoresAfastados / efetivoTotal) * 100 : 0
  const totalOcorrencias = k.totalAcidentesTipicosETrajeto + k.totalQuaseAcidentes

  return [
    {
      titulo: 'Colaboradores Ativos',
      valor: k.colaboradoresAtivos,
      subtitulo: `${pluralizar(k.colaboradoresAfastados, 'afastado')} · ${formatarPercentual(
        percentualAfastados
      )} de ${pluralizar(efetivoTotal, 'colaborador', 'colaboradores')}`,
      icon: Users,
      cor: 'sky',
      destino: '/colaboradores?status=ACTIVE',
    },
    {
      titulo: 'Acidentes no Período',
      valor: k.totalAcidentesTipicosETrajeto,
      subtitulo: `${pluralizar(k.totalAcidentesTipicosETrajeto, 'acidente', 'acidentes')} · ${pluralizar(
        k.totalQuaseAcidentes,
        'quase-acidente',
        'quase-acidentes'
      )} (${pluralizar(totalOcorrencias, 'ocorrência', 'ocorrências')} no total)`,
      icon: AlertTriangle,
      cor: 'red',
      destino: '/acidentes?tipo=ACIDENTES',
      comparativo: badgeVariacao(comp?.variacaoAcidentes, periodoAnteriorRotulo),
    },
    {
      titulo: 'EPIs a Vencer (15 dias)',
      valor: k.episVencendoEm15Dias,
      subtitulo: 'Troca preventiva NR-06',
      icon: HardHat,
      cor: 'amber',
      destino: '/epis?filtro=vencendo',
    },
    {
      titulo: 'Kaizens (Seg. e Ergonomia)',
      valor: k.kaizensImplantados,
      subtitulo: subtituloReba,
      subtituloTom: rebaPiora ? 'risco' : rebaMelhora ? 'sucesso' : 'neutro',
      icon: Lightbulb,
      cor: rebaPiora ? 'red' : 'emerald',
      destino: '/kaizens?status=IMPLEMENTED',
    },
  ]
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { tema } = useTheme()
  const cores = CORES_GRAFICO[tema]
  const eixo = { fontSize: 12, fill: cores.eixo }

  const primeiroNome = user?.nomeCompleto.trim().split(/\s+/)[0] || 'Usuário'
  const podeVerSaude = podeAcessarRota(user?.papel, '/saude')
  const podeVerAcidentes = podeAcessarRota(user?.papel, '/acidentes')
  const podeVerKaizens = podeAcessarRota(user?.papel, '/kaizens')

  // Estado principal (/api/v1/dashboard) + Kaizens para cálculo REBA unificado (com cache)
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [exibirSetoresZerados, setExibirSetoresZerados] = useState(true)
  const [dados, setDados] = useState<DashboardCompletoResponse | null>(() =>
    peekCache<DashboardCompletoResponse>(cacheKeyDashboard({}))
  )
  const [kaizensLista, setKaizensLista] = useState<Kaizen[] | null>(() =>
    peekCache<Kaizen[]>(cacheKeyKaizens())
  )
  const [carregando, setCarregando] = useState<boolean>(
    () => peekCache<DashboardCompletoResponse>(cacheKeyDashboard({})) === null
  )
  const [erro, setErro] = useState<string | null>(null)

  // Agenda clínica do dia (/api/v1/saude/consultas)
  const [consultas, setConsultas] = useState<ConsultaOcupacional[] | null>(() =>
    peekCache<ConsultaOcupacional[]>(cacheKeyConsultas())
  )
  const [carregandoConsultas, setCarregandoConsultas] = useState<boolean>(
    () => peekCache<ConsultaOcupacional[]>(cacheKeyConsultas()) === null
  )
  const [erroConsultas, setErroConsultas] = useState<string | null>(null)
  const [agendaRestrita, setAgendaRestrita] = useState(false)

  const carregarDashboard = useCallback(async (inicio: string, fim: string, forcar = false) => {
    const filtros = { dataInicio: inicio, dataFim: fim }
    const temCache = !forcar && peekCache<DashboardCompletoResponse>(cacheKeyDashboard(filtros)) !== null
    if (!temCache) setCarregando(true)
    setErro(null)
    const [resDash, resKaizens] = await Promise.allSettled([
      getDashboard(filtros, forcar),
      podeVerKaizens ? getKaizens(forcar) : Promise.resolve(null),
    ])

    if (resDash.status === 'fulfilled') {
      setDados(resDash.value)
    } else {
      setErro(getErrorMessage(resDash.reason))
    }

    if (resKaizens.status === 'fulfilled' && resKaizens.value !== null) {
      setKaizensLista(resKaizens.value)
    } else if (!podeVerKaizens) {
      setKaizensLista(null)
    }

    setCarregando(false)
  }, [podeVerKaizens])

  const carregarAgenda = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<ConsultaOcupacional[]>(cacheKeyConsultas()) !== null
    if (!temCache) setCarregandoConsultas(true)
    setErroConsultas(null)
    setAgendaRestrita(false)
    try {
      setConsultas(await getConsultas(forcar))
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 403) {
        setAgendaRestrita(true)
        setConsultas([])
      } else {
        setErroConsultas(getErrorMessage(e))
      }
    } finally {
      setCarregandoConsultas(false)
    }
  }, [])

  useEffect(() => {
    void carregarDashboard('', '')
    void carregarAgenda()
  }, [carregarDashboard, carregarAgenda])

  const limpar = () => {
    setDataInicio('')
    setDataFim('')
    void carregarDashboard('', '')
  }

  const hojeData = hojeIso()
  const atendimentosHojeLista = useMemo(() => {
    return (consultas ?? [])
      .filter((c) => (c.agendadaPara ?? '').slice(0, 10) === hojeData)
      .sort((a, b) => a.agendadaPara.localeCompare(b.agendadaPara))
  }, [consultas, hojeData])

  const resumoOp = dados?.resumoOperacional
  const carregandoAtendimentosBadge = carregando && carregandoConsultas
  const qtdAtendimentosHoje = resumoOp?.atendimentosHoje ?? atendimentosHojeLista.length

  const rebaDashboard = useMemo(() => {
    if (kaizensLista !== null) {
      const inicioRef = dados?.dataInicioFiltro
      const fimRef = dados?.dataFimFiltro
      const filtradosNoPeriodo = kaizensLista.filter((k) => {
        const dataCriacao = (k.criadoEm ?? '').slice(0, 10)
        if (!dataCriacao) return true
        if (inicioRef && dataCriacao < inicioRef) return false
        if (fimRef && dataCriacao > fimRef) return false
        return true
      })
      return agregarRebaKaizens(filtradosNoPeriodo)
    }
    return formatarSaldoReba(resumoOp?.pontosRiscoErgonomicoReduzidos)
  }, [kaizensLista, dados?.dataInicioFiltro, dados?.dataFimFiltro, resumoOp?.pontosRiscoErgonomicoReduzidos])

  const periodoAntRotulo = rotuloPeriodoAnterior(
    dataInicio || dados?.dataInicioFiltro,
    dataFim || dados?.dataFimFiltro
  )

  const kpis = dados?.kpisGerais
    ? montarKpis(
        dados.kpisGerais,
        rebaDashboard.subtituloDashboard,
        rebaDashboard.melhoraLiquida,
        rebaDashboard.pioraLiquida,
        dados.comparativoPeriodoAnterior,
        periodoAntRotulo
      )
    : []

  const dadosTendencia = useMemo(
    () =>
      (dados?.tendenciaMensal ?? []).map((item) => ({
        ...item,
        mesCurto: formatarMesReferencia(item.mesReferencia),
      })),
    [dados]
  )

  const todosSetores = dados?.acidentesPorSetor ?? []
  const temSetoresZerados = todosSetores.some((s) => s.totalAcidentes === 0)
  const setores = exibirSetoresZerados ? todosSetores : todosSetores.filter((s) => s.totalAcidentes > 0)
  const alturaGraficoSetores = Math.max(280, setores.length * 36)
  const larguraEixoSetores = Math.min(
    230,
    Math.max(155, ...setores.map((s) => Math.ceil(s.nomeSetor.length * 7.4) + 18))
  )

  const partesCorpo = (dados?.acidentesPorParteCorpo ?? []).map((item) => ({
    ...item,
    rotuloValor: `${formatarNumero(item.quantidadeAcidentes)} (${formatarPercentual(item.percentual)})`,
  }))

  const diasSemana = dados?.acidentesPorDiaSemana ?? []
  const turnos = dados?.acidentesPorTurno ?? []
  const totalAcidentesTurnos = turnos.reduce((acc, t) => acc + t.totalAcidentes, 0)
  const maxTurno = Math.max(1, ...turnos.map((t) => t.totalAcidentes))
  const tempoCasa = useMemo(() => {
    const lista = dados?.acidentesPorTempoCasa ?? []
    if (lista.length === 0) return lista
    const possuiFaixa6m1a = lista.some((item) => /6\s*m|6\s*a\s*12|6.*1\s*ano/i.test(item.faixaTempoCasa))
    if (possuiFaixa6m1a) return lista
    const copia = [...lista]
    const idxPos6m = copia.findIndex((item) => /1\s*[-–a]\s*3|1\s*ano|>\s*1|mais\s*de\s*1/i.test(item.faixaTempoCasa))
    const faixaZero = { faixaTempoCasa: '6m–1 ano', quantidadeAcidentes: 0, percentual: 0 }
    if (idxPos6m >= 0) {
      copia.splice(idxPos6m, 0, faixaZero)
    } else {
      copia.push(faixaZero)
    }
    return copia
  }, [dados])

  const inputCls =
    'mt-1 block w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-mono tabular-nums text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* ==================== HEADER ==================== */}
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">{`${saudacao().trim()}, ${primeiroNome}`}</h1>
          <p className="mt-0.5 text-sm text-body">
            Telemetria 360° de segurança, saúde ocupacional, conformidade NR-06 e melhoria contínua.
          </p>
        </div>

        <form
          className="grid w-full min-w-0 grid-cols-2 items-end gap-2.5 sm:flex sm:w-auto sm:flex-wrap"
          onSubmit={(e) => {
            e.preventDefault()
            void carregarDashboard(dataInicio, dataFim)
          }}
        >
          <label className="text-xs font-medium uppercase tracking-wide text-muted">
            Data início
            <input
              type="date"
              value={dataInicio}
              max={dataFim || undefined}
              onChange={(e) => setDataInicio(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="text-xs font-medium uppercase tracking-wide text-muted">
            Data fim
            <input
              type="date"
              value={dataFim}
              min={dataInicio || undefined}
              onChange={(e) => setDataFim(e.target.value)}
              className={inputCls}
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
            onClick={limpar}
            className="btn-action rounded-full border border-line bg-subcard px-4 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong"
          >
            Limpar
          </button>
        </form>
      </div>

      {erro && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
        >
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => void carregarDashboard(dataInicio, dataFim, true)}
            className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* ==================== FAIXA 1: HERO DE FÁBRICA + GRADE 2x2 KPIs ==================== */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Bloco Hero (xl:col-span-4) — Dias Sem Acidentes com Afastamento */}
        <motion.div
          whileHover={podeVerAcidentes ? { y: -4 } : undefined}
          whileTap={podeVerAcidentes ? { scale: 0.99 } : undefined}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          role={podeVerAcidentes ? 'button' : undefined}
          tabIndex={podeVerAcidentes ? 0 : undefined}
          onClick={podeVerAcidentes ? () => navigate('/acidentes?tipo=WITH_LEAVE') : undefined}
          onKeyDown={
            podeVerAcidentes
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate('/acidentes?tipo=WITH_LEAVE')
                  }
                }
              : undefined
          }
          style={{ background: 'linear-gradient(145deg, #0B2545 0%, #0F3460 100%)' }}
          className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[26px] border border-[#10B981]/35 p-[22px] shadow-[0_10px_28px_rgba(11,37,69,0.2)] outline-none transition-shadow xl:col-span-4 ${
            podeVerAcidentes
              ? 'cursor-pointer hover:border-[#38BDF8]/60 hover:shadow-hover focus-visible:ring-2 focus-visible:ring-accent'
              : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[#10B981]/15 blur-2xl"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-3 py-1 text-[11px] font-bold text-[#6EE7B7]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                Operação de Fábrica
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981]" />
            </div>

            <p className="mt-3.5 text-xs font-semibold uppercase tracking-wider text-sky-200/80">
              Dias Sem Acidentes c/ Afastamento
            </p>

            {carregando || (!dados && !erro) ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-12 w-32 bg-white/15" />
                <Skeleton className="h-3.5 w-48 bg-white/15" />
              </div>
            ) : resumoOp && resumoOp.diasSemAcidenteComAfastamento !== null ? (
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono text-5xl font-bold tracking-tight text-[#F1F5F9] tabular-nums">
                  {formatarNumero(resumoOp.diasSemAcidenteComAfastamento)}
                </span>
                <span className="text-sm font-semibold text-[#6EE7B7]">
                  {pluralizar(
                    resumoOp.diasSemAcidenteComAfastamento,
                    'dia consecutivo',
                    'dias consecutivos',
                    false
                  )}
                </span>
              </div>
            ) : (
              <p className="mt-3 text-lg font-bold tracking-tight text-[#F1F5F9]">Sem registro c/ afastamento</p>
            )}

            {!carregando && dados && (
              <p className="mt-1.5 text-xs text-sky-100/75 tabular-nums">
                {resumoOp?.ultimoAcidenteComAfastamento
                  ? `Último registro c/ afastamento: ${formatarDataBr(resumoOp.ultimoAcidenteComAfastamento)}`
                  : 'Nenhum afastamento registrado na base'}
              </p>
            )}
          </div>

          {/* Rodapé compacto do Hero: Atendimentos hoje + Razão QA/ACD */}
          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs">
            {carregando || (!dados && !erro) ? (
              <>
                <Skeleton className="h-7 w-40 rounded-full bg-white/15" />
                <Skeleton className="h-7 w-32 rounded-full bg-white/15" />
              </>
            ) : (
              <>
                {podeVerSaude ? (
                  <Link
                    to="/saude?aba=CONSULTAS&status=SCHEDULED"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-white transition-colors hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/20"
                  >
                    <Stethoscope className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span className="font-mono tabular-nums">{formatarNumero(qtdAtendimentosHoje)}</span>
                    <span>{pluralizar(qtdAtendimentosHoje, 'atendimento hoje', 'atendimentos hoje', false)}</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-white">
                    <Stethoscope className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span className="font-mono tabular-nums">{formatarNumero(qtdAtendimentosHoje)}</span>
                    <span>{pluralizar(qtdAtendimentosHoje, 'atendimento hoje', 'atendimentos hoje', false)}</span>
                  </span>
                )}

                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-medium text-sky-100/85 tabular-nums">
                  Razão QA/ACD:{' '}
                  <strong className="font-mono text-white">
                    {formatarNumero(resumoOp?.razaoQuaseAcidentePorAcidente ?? null)}
                  </strong>
                </span>
              </>
            )}
          </div>
        </motion.div>

        {/* Grade 2x2 de KPIs (xl:col-span-8) */}
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-8">
          {(carregando || (!dados && !erro)) &&
            Array.from({ length: 4 }, (_, i) => (
              <Card key={i} className="flex h-full min-w-0 flex-col justify-between gap-3 p-[18px]">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-8 w-16" />
                </div>
                <Skeleton className="h-3 w-40" />
              </Card>
            ))}

          {!carregando && dados && kpis.length === 0 && (
            <Card className="p-5 sm:col-span-2">
              <SemDados />
            </Card>
          )}

          {!carregando &&
            dados &&
            kpis.map((kpi) => {
              const podeNavegar = podeAcessarRota(user?.papel, kpi.destino)
              return (
                <Card
                  key={kpi.titulo}
                  onClick={podeNavegar ? () => navigate(kpi.destino) : undefined}
                  ariaLabel={podeNavegar ? `${kpi.titulo} — abrir listagem filtrada` : undefined}
                  className="group flex h-full min-w-0 flex-col justify-between p-[18px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <IconBox icon={kpi.icon} cor={kpi.cor} />
                    <div className="flex items-center gap-2">
                      {kpi.comparativo && (
                        <Badge tom={kpi.comparativo.tom}>
                          <span className="font-mono tabular-nums">{kpi.comparativo.texto}</span>
                        </Badge>
                      )}
                      {podeNavegar && (
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="text-[12.5px] font-semibold text-body">{kpi.titulo}</p>
                    <p className="mt-1 font-mono text-[30px] font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(kpi.valor)}
                    </p>
                  </div>

                  <p
                    className={`mt-1.5 text-xs tabular-nums ${
                      kpi.subtituloTom === 'risco'
                        ? 'font-semibold text-risk'
                        : kpi.subtituloTom === 'sucesso'
                          ? 'font-semibold text-success'
                          : 'text-muted'
                    }`}
                  >
                    {kpi.subtitulo}
                  </p>
                </Card>
              )
            })}
        </div>
      </div>

      {/* ==================== FAIXA 2: TENDÊNCIA MENSAL (8) + ATENDIMENTOS DE HOJE (4) ==================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Esquerda (lg:col-span-8) — Tendência Mensal */}
        <PainelGrafico
          titulo="Tendência Mensal de Segurança & Afastamentos"
          subtitulo="Evolução de acidentes, quase-acidentes e dias perdidos"
          carregando={carregando}
          altura={280}
          extra={
            !carregando && dados?.kpisGerais ? (
              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                <Badge tom="alerta">
                  {pluralizar(dados.kpisGerais.totalDiasPerdidosAfastamento, 'dia perdido', 'dias perdidos')}
                </Badge>
                {dados.kpisGerais.encaminhamentosInss > 0 && (
                  <Badge tom="perigo">{formatarNumero(dados.kpisGerais.encaminhamentosInss)} INSS</Badge>
                )}
              </div>
            ) : undefined
          }
          className="lg:col-span-8"
        >
          {dadosTendencia.length === 0 ? (
            <SemDados />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={dadosTendencia} margin={{ top: 10, right: 12, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} vertical={false} />
                  <XAxis dataKey="mesCurto" tick={eixo} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="esq" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                  <YAxis
                    yAxisId="dir"
                    orientation="right"
                    allowDecimals={false}
                    tick={eixo}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={ChartTooltip} cursor={{ fill: cores.cursor }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />
                  <Bar
                    yAxisId="dir"
                    dataKey="diasPerdidos"
                    name="Dias Perdidos"
                    fill="#F59E0B"
                    fillOpacity={0.28}
                    barSize={22}
                    radius={[6, 6, 0, 0]}
                  />
                  <Line
                    yAxisId="esq"
                    type="monotone"
                    dataKey="acidentes"
                    name="Acidentes"
                    stroke="#EF4444"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#EF4444' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    yAxisId="esq"
                    type="monotone"
                    dataKey="quaseAcidentes"
                    name="Quase-Acidentes"
                    stroke="#38BDF8"
                    strokeWidth={2.2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: '#38BDF8' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </PainelGrafico>

        {/* Direita (lg:col-span-4) — Atendimentos de Hoje (Saúde) */}
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-4">
          <CardHeader
            titulo="Atendimentos de Hoje"
            subtitulo={`Agenda clínica (${formatarDataBr(hojeData)})`}
            extra={
              carregandoAtendimentosBadge ? (
                <Skeleton className="h-5 w-16 rounded-full" />
              ) : (
                <Badge tom={qtdAtendimentosHoje > 0 ? 'info' : 'neutro'}>
                  <span className="font-mono tabular-nums">{formatarNumero(qtdAtendimentosHoje)}</span>&nbsp;hoje
                </Badge>
              )
            }
          />

          {carregandoConsultas ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : agendaRestrita ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
              <Stethoscope className="h-8 w-8 text-accent opacity-70" />
              <p className="font-mono text-2xl font-bold text-main tabular-nums">
                {formatarNumero(resumoOp?.atendimentosHoje ?? 0)}
              </p>
              <p className="text-xs font-medium text-muted">
                Detalhes da agenda clínica são restritos à equipe de Saúde (LGPD).
              </p>
            </div>
          ) : erroConsultas ? (
            <div className="rounded-2xl border border-risk/25 bg-risk-bg p-3.5 text-xs text-risk">
              <p className="font-semibold">{erroConsultas}</p>
              <button
                type="button"
                onClick={() => void carregarAgenda(true)}
                className="btn-action group mt-2 inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
              >
                <RefreshCw className="h-3 w-3 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          ) : atendimentosHojeLista.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-8 text-center">
              <Stethoscope className="h-8 w-8 text-muted opacity-45" />
              <p className="text-sm font-medium text-muted">Nenhum atendimento agendado para hoje</p>
              {podeVerSaude && (
                <Link
                  to="/saude"
                  className="btn-action inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                >
                  Ir para Saúde Ocupacional
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-3">
              <ul className="max-h-[230px] space-y-2.5 overflow-y-auto pr-1">
                {atendimentosHojeLista.map((consulta) => {
                  const horario = (consulta.agendadaPara ?? '').slice(11, 16) || '—'
                  const vencida = isConsultaVencida(consulta)
                  return (
                    <li
                      key={consulta.id}
                      className="rounded-2xl border border-line bg-subcard p-3 transition-colors hover:border-line-strong"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2 py-0.5 font-mono text-xs font-bold text-main tabular-nums">
                              <Clock className="h-3 w-3 text-accent" />
                              {horario}
                            </span>
                            <p className="truncate text-sm font-bold text-main">
                              {consulta.nomeColaborador ?? 'Colaborador'}
                            </p>
                          </div>
                          <p className="mt-1 truncate text-xs text-body">
                            {TIPO_CONSULTA_LABEL[consulta.tipoConsulta] ?? consulta.tipoConsulta}
                            {consulta.nomeMedico ? ` · ${consulta.nomeMedico}` : ''}
                          </p>
                        </div>

                        {vencida ? (
                          <Badge tom="perigo">Vencida</Badge>
                        ) : (
                          <Badge tom={STATUS_CONSULTA_TOM[consulta.status] ?? 'neutro'}>
                            {STATUS_CONSULTA_LABEL[consulta.status] ?? consulta.status}
                          </Badge>
                        )}
                      </div>

                      {podeVerSaude && (
                        <div className="mt-2.5 flex justify-end border-t border-line pt-2">
                          <Link
                            to={`/saude/prontuario/${consulta.colaboradorId}`}
                            className="btn-table-action group inline-flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1 text-xs font-bold text-accent"
                          >
                            <FileHeart className="h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110" />
                            Prontuário
                          </Link>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>

              {podeVerSaude && (
                <div className="border-t border-line pt-2.5 text-right">
                  <Link to="/saude" className="text-xs font-semibold text-accent hover:underline">
                    Ver agenda completa →
                  </Link>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* ==================== FAIXA 3: GRÁFICOS OPERACIONAIS (7 / 5) ==================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PainelGrafico
          titulo="Acidentes por Setor"
          subtitulo="Total de ocorrências por área fabril"
          carregando={carregando}
          altura={alturaGraficoSetores}
          extra={
            !carregando && temSetoresZerados ? (
              <button
                type="button"
                onClick={() => setExibirSetoresZerados((v) => !v)}
                className="btn-action shrink-0 rounded-full border border-line bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-line-strong"
              >
                {exibirSetoresZerados ? 'Ocultar zerados' : `Exibir todos (${todosSetores.length})`}
              </button>
            ) : undefined
          }
          className="lg:col-span-7"
        >
          {setores.length === 0 ? (
            <SemDados />
          ) : (
            <ResponsiveContainer width="100%" height={alturaGraficoSetores}>
              <BarChart data={setores} layout="vertical" margin={{ top: 8, right: 38, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="nomeSetor"
                  width={larguraEixoSetores}
                  tick={{ fontSize: 12, fill: cores.eixo }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                />
                <Tooltip content={TooltipSetor} cursor={{ fill: cores.cursor }} />
                <Bar
                  dataKey="totalAcidentes"
                  name="Acidentes"
                  fill={cores.ancora}
                  barSize={20}
                  radius={[0, 6, 6, 0]}
                >
                  <LabelList
                    dataKey="totalAcidentes"
                    position="right"
                    style={{ fontSize: 12, fill: cores.eixo, fontVariantNumeric: 'tabular-nums' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </PainelGrafico>

        <PainelGrafico
          titulo="Partes do Corpo Mais Afetadas"
          subtitulo="Ranking de lesões por região anatômica"
          carregando={carregando}
          altura={280}
          className="lg:col-span-5"
        >
          {partesCorpo.length === 0 ? (
            <SemDados />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={partesCorpo} layout="vertical" margin={{ top: 8, right: 82, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="parteCorpo"
                    width={135}
                    tick={eixo}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <Tooltip content={TooltipParteCorpo} cursor={{ fill: cores.cursor }} />
                  <Bar
                    dataKey="quantidadeAcidentes"
                    name="Acidentes"
                    fill="#EF4444"
                    barSize={20}
                    radius={[0, 6, 6, 0]}
                  >
                    <LabelList
                      dataKey="rotuloValor"
                      position="right"
                      style={{ fontSize: 12, fill: cores.eixo, fontVariantNumeric: 'tabular-nums' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </PainelGrafico>
      </div>

      {/* ==================== FAIXA 4: DIA DA SEMANA (4) + TURNO (3) + TEMPO DE CASA (5) ==================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Coluna 1 (lg:col-span-4) — Acidentes por Dia da Semana */}
        <PainelGrafico
          titulo="Acidentes por Dia da Semana"
          subtitulo="Concentração semanal de ocorrências"
          carregando={carregando}
          altura={240}
          className="lg:col-span-4"
        >
          {diasSemana.length === 0 ? (
            <SemDados />
          ) : (
            <div className="h-[240px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={diasSemana} margin={{ top: 14, right: 10, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} vertical={false} />
                  <XAxis dataKey="diaSemana" tick={eixo} axisLine={false} tickLine={false} interval={0} />
                  <YAxis allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                  <Tooltip content={ChartTooltip} cursor={{ fill: cores.cursor }} />
                  <Bar
                    dataKey="totalAcidentes"
                    name="Acidentes"
                    fill="#38BDF8"
                    barSize={28}
                    radius={[6, 6, 0, 0]}
                  >
                    <LabelList
                      dataKey="totalAcidentes"
                      position="top"
                      style={{ fontSize: 11, fill: cores.eixo, fontVariantNumeric: 'tabular-nums' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </PainelGrafico>

        {/* Coluna 2 (lg:col-span-3) — Acidentes por Turno */}
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-3">
          <CardHeader titulo="Acidentes por Turno" subtitulo="Distribuição operacional" />
          {carregando ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : turnos.length === 0 ? (
            <div className="h-[240px]">
              <SemDados />
            </div>
          ) : (
            <div className="flex h-[240px] flex-col justify-center gap-3.5 overflow-y-auto pr-1">
              {turnos.map((item) => {
                const larguraBarra = Math.round((item.totalAcidentes / maxTurno) * 100)
                const pct =
                  totalAcidentesTurnos > 0 ? (item.totalAcidentes / totalAcidentesTurnos) * 100 : 0
                return (
                  <div key={item.turno} className="rounded-2xl border border-line bg-subcard p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center rounded-full bg-card px-2.5 py-0.5 font-bold text-main">
                        {formatarTurno(item.turno)}
                      </span>
                      <span className="font-mono font-bold text-main tabular-nums">
                        {formatarNumero(item.totalAcidentes)}{' '}
                        <span className="font-normal text-muted">({formatarPercentual(pct)})</span>
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-card">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${larguraBarra}%`, backgroundColor: cores.ancora }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Coluna 3 (lg:col-span-5) — Tempo de Casa até o Acidente */}
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-5">
          <CardHeader titulo="Tempo de Casa até o Acidente" subtitulo="Distribuição por faixa de experiência" />
          {carregando ? (
            <Skeleton className="h-[240px] w-full" />
          ) : tempoCasa.length === 0 ? (
            <div className="h-[240px]">
              <SemDados />
            </div>
          ) : (
            <div className="grid min-w-0 flex-1 grid-cols-1 items-center gap-4 xl:grid-cols-[165px_1fr]">
              <div className="mx-auto h-[175px] w-[165px] shrink-0">
                <ResponsiveContainer width="100%" height={175}>
                  <PieChart>
                    <Pie
                      data={tempoCasa}
                      dataKey="quantidadeAcidentes"
                      nameKey="faixaTempoCasa"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={2}
                      stroke="var(--bg-card)"
                      strokeWidth={2}
                    >
                      {tempoCasa.map((item, i) => (
                        <Cell key={item.faixaTempoCasa} fill={cores.paleta[i % cores.paleta.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={ChartTooltip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <TabelaResponsiva>
                <table className="w-full min-w-[240px] border-collapse text-left">
                  <thead>
                    <tr>
                      {['Faixa', 'Qtd.', '%'].map((h) => (
                        <th
                          key={h}
                          className={`border-b border-line px-2 py-2 text-[11px] font-bold uppercase tracking-wider text-muted ${
                            h !== 'Faixa' ? 'text-right' : ''
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tempoCasa.map((item, i) => (
                      <tr key={item.faixaTempoCasa} className="border-b border-line last:border-b-0">
                        <td className="px-2 py-2 text-xs font-bold text-main">
                          <span
                            className="mr-2 inline-block h-2 w-2 shrink-0 rounded-full"
                            style={{ background: cores.paleta[i % cores.paleta.length] }}
                          />
                          {item.faixaTempoCasa}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-xs font-semibold text-body tabular-nums">
                          {formatarNumero(item.quantidadeAcidentes)}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-xs text-body tabular-nums">
                          {formatarPercentual(item.percentual)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TabelaResponsiva>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
