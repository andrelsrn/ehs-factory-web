import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Clock,
  FileHeart,
  HardHat,
  HeartPulse,
  Lightbulb,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import {
  getAcidentes,
  getConsultas,
  getDashboard,
  getErrorMessage,
} from '../services/api'
import type {
  Acidente,
  AcidentePorParteCorpo,
  AcidentePorSetor,
  ConsultaOcupacional,
  DashboardResponse,
  KpisGerais,
} from '../services/api'
import { formatarNumero, formatarPercentual } from '../utils/dashboard'
import { formatarDataBr, hojeIso } from '../utils/colaboradores'
import { formatarGrupoAnatomico } from '../utils/acidentes'
import {
  STATUS_CONSULTA_LABEL,
  STATUS_CONSULTA_TOM,
  TIPO_CONSULTA_LABEL,
} from '../utils/saude'
import { Badge } from '../components/ui/Badge'
import { Card, CardHeader } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { ChartTooltip } from '../components/ui/ChartTooltip'
import { CORES_GRAFICO, useTheme } from '../theme/theme'

function saudacao(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** Calcula os dias corridos desde o último acidente com afastamento ou fatal. */
function calcularRecordeSemAfastamento(acidentes: Acidente[]): {
  diasSemAcidente: number | null
  ultimaDataIso: string | null
  ultimoProtocolo: string | null
} {
  const comAfastamento = acidentes.filter(
    (a) => (a.gravidade === 'WITH_LEAVE' || a.gravidade === 'FATAL') && Boolean(a.dataHoraOcorrencia)
  )
  if (comAfastamento.length === 0) {
    return { diasSemAcidente: null, ultimaDataIso: null, ultimoProtocolo: null }
  }

  const maisRecente = [...comAfastamento].sort((a, b) =>
    b.dataHoraOcorrencia.localeCompare(a.dataHoraOcorrencia)
  )[0]

  const [ano, mes, dia] = maisRecente.dataHoraOcorrencia.slice(0, 10).split('-').map(Number)
  if (!ano || !mes || !dia) {
    return {
      diasSemAcidente: null,
      ultimaDataIso: maisRecente.dataHoraOcorrencia,
      ultimoProtocolo: maisRecente.numeroProtocolo,
    }
  }

  const agora = new Date()
  const hojeUtc = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const acidenteUtc = Date.UTC(ano, mes - 1, dia)
  const diffDias = Math.max(0, Math.round((hojeUtc - acidenteUtc) / 86_400_000))

  return {
    diasSemAcidente: diffDias,
    ultimaDataIso: maisRecente.dataHoraOcorrencia.slice(0, 10),
    ultimoProtocolo: maisRecente.numeroProtocolo,
  }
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
    <div className="rounded-xl border border-white/10 bg-[#061326] px-3.5 py-2.5 text-xs text-zinc-100 shadow-lg">
      <p className="mb-1.5 text-sm font-bold text-white">{item.nomeSetor}</p>
      <div className="space-y-1 font-mono tabular-nums">
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-zinc-400">Grau de Risco:</span>
          <span className="font-semibold text-amber-400">{formatarNumero(item.grauRisco)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-zinc-400">Total de Acidentes:</span>
          <span className="font-semibold text-sky-400">{formatarNumero(item.totalAcidentes)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-zinc-400">Com Afastamento:</span>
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
    <div className="rounded-xl border border-white/10 bg-[#061326] px-3.5 py-2.5 text-xs text-zinc-100 shadow-lg">
      <p className="font-bold text-white">{item.parteCorpo}</p>
      <p className="mb-1.5 text-[11px] text-sky-300">{formatarGrupoAnatomico(item.grupoAnatomico)}</p>
      <p className="font-mono tabular-nums text-zinc-200">
        <span className="font-sans text-zinc-400">Ocorrências: </span>
        <span className="font-semibold text-white">
          {formatarNumero(item.quantidadeAcidentes)} ({formatarPercentual(item.percentual)})
        </span>
      </p>
    </div>
  )
}

interface CartaoKpi {
  titulo: string
  valor: number
  subtitulo: string
  icon: ComponentType<{ className?: string }>
  cor: 'sky' | 'red' | 'amber' | 'emerald'
  destino: string
}

function montarKpis(k: KpisGerais): CartaoKpi[] {
  const n = formatarNumero
  const efetivoTotal = k.colaboradoresAtivos + k.colaboradoresAfastados
  const percentualAfastados = efetivoTotal > 0 ? (k.colaboradoresAfastados / efetivoTotal) * 100 : 0

  return [
    {
      titulo: 'Colaboradores Ativos',
      valor: k.colaboradoresAtivos,
      subtitulo: `${n(k.colaboradoresAfastados)} afastado(s) (${formatarPercentual(percentualAfastados)})`,
      icon: Users,
      cor: 'sky',
      destino: '/colaboradores',
    },
    {
      titulo: 'Acidentes no Período',
      valor: k.totalAcidentesTipicosETrajeto,
      subtitulo: `${n(k.acidentesComAfastamento)} c/ afastamento · ${n(k.totalQuaseAcidentes)} quase-acidente(s)`,
      icon: AlertTriangle,
      cor: 'red',
      destino: '/acidentes',
    },
    {
      titulo: 'EPIs a Vencer (15d)',
      valor: k.episVencendoEm15Dias,
      subtitulo: 'Troca preventiva NR-06',
      icon: HardHat,
      cor: 'amber',
      destino: '/epis',
    },
    {
      titulo: 'Kaizens (Seg. e Ergonomia)',
      valor: k.kaizensImplantados,
      subtitulo: 'Melhorias implantadas',
      icon: Lightbulb,
      cor: 'emerald',
      destino: '/kaizens',
    },
  ]
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { tema } = useTheme()
  const cores = CORES_GRAFICO[tema]
  const eixo = { fontSize: 12, fill: cores.eixo }

  // Filtros e estado principal do Dashboard (/api/v1/dashboard)
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [exibirSetoresZerados, setExibirSetoresZerados] = useState(true)
  const [dados, setDados] = useState<DashboardResponse | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  // Telemetria complementar: Acidentes (/api/v1/acidentes) e Consultas (/api/v1/saude/consultas)
  const [acidentes, setAcidentes] = useState<Acidente[]>([])
  const [carregandoAcidentes, setCarregandoAcidentes] = useState(true)
  const [erroAcidentes, setErroAcidentes] = useState<string | null>(null)

  const [consultas, setConsultas] = useState<ConsultaOcupacional[]>([])
  const [carregandoConsultas, setCarregandoConsultas] = useState(true)
  const [erroConsultas, setErroConsultas] = useState<string | null>(null)

  const carregarDashboard = useCallback(async (inicio: string, fim: string) => {
    setCarregando(true)
    setErro(null)
    try {
      setDados(await getDashboard({ dataInicio: inicio, dataFim: fim }))
    } catch (e) {
      setErro(getErrorMessage(e))
    } finally {
      setCarregando(false)
    }
  }, [])

  const carregarTelemetriaViva = useCallback(async () => {
    setCarregandoAcidentes(true)
    setErroAcidentes(null)
    setCarregandoConsultas(true)
    setErroConsultas(null)

    const [resAcidentes, resConsultas] = await Promise.allSettled([getAcidentes(), getConsultas()])

    if (resAcidentes.status === 'fulfilled') {
      setAcidentes(resAcidentes.value)
    } else {
      setErroAcidentes(getErrorMessage(resAcidentes.reason))
    }
    setCarregandoAcidentes(false)

    if (resConsultas.status === 'fulfilled') {
      setConsultas(resConsultas.value)
    } else {
      setErroConsultas(getErrorMessage(resConsultas.reason))
    }
    setCarregandoConsultas(false)
  }, [])

  useEffect(() => {
    void carregarDashboard('', '')
    void carregarTelemetriaViva()
  }, [carregarDashboard, carregarTelemetriaViva])

  const limpar = () => {
    setDataInicio('')
    setDataFim('')
    void carregarDashboard('', '')
  }

  const recordeSeguranca = useMemo(() => calcularRecordeSemAfastamento(acidentes), [acidentes])

  const hojeData = hojeIso()
  const atendimentosHoje = useMemo(() => {
    return consultas
      .filter((c) => (c.agendadaPara ?? '').slice(0, 10) === hojeData)
      .sort((a, b) => a.agendadaPara.localeCompare(b.agendadaPara))
  }, [consultas, hojeData])

  const kpis = dados?.kpisGerais ? montarKpis(dados.kpisGerais) : []
  const todosSetores = dados?.acidentesPorSetor ?? []
  const temSetoresZerados = todosSetores.some((s) => s.totalAcidentes === 0)
  const setores = exibirSetoresZerados ? todosSetores : todosSetores.filter((s) => s.totalAcidentes > 0)
  const alturaGraficoSetores = Math.max(280, setores.length * 36)

  const partesCorpo = (dados?.acidentesPorParteCorpo ?? []).map((item) => ({
    ...item,
    rotuloValor: `${formatarNumero(item.quantidadeAcidentes)} (${formatarPercentual(item.percentual)})`,
  }))
  const tempoCasa = dados?.acidentesPorTempoCasa ?? []

  const inputCls =
    'mt-1 block rounded-xl border border-line bg-card px-3 py-2 text-sm font-mono tabular-nums text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* ==================== HEADER ==================== */}
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-tight text-main">{`${saudacao().trim()}, André`}</h1>
          <p className="mt-0.5 text-sm text-body">
            Telemetria 360° de segurança, saúde ocupacional, conformidade NR-06 e melhoria contínua.
          </p>
        </div>

        <form
          className="flex min-w-0 flex-wrap items-end gap-2.5"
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
            className="rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90"
          >
            Filtrar
          </button>
          <button
            type="button"
            onClick={limpar}
            className="rounded-full border border-line bg-subcard px-4 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong"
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
            onClick={() => void carregarDashboard(dataInicio, dataFim)}
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* ==================== FAIXA 1: HERO DE SEGURANÇA + GRADE 2x2 KPIs ==================== */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Bloco Hero (xl:col-span-4) — Dias Sem Acidentes com Afastamento */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          style={{ background: 'linear-gradient(145deg, #0B2545 0%, #0F3460 100%)' }}
          className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[26px] border border-[#10B981]/35 p-[22px] shadow-[0_10px_28px_rgba(11,37,69,0.2)] xl:col-span-4"
        >
          {/* Brilho esmeralda decorativo sutil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[#10B981]/15 blur-2xl"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-3 py-1 text-[11px] font-bold text-[#6EE7B7]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                Marco de Segurança
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981]" />
            </div>

            <p className="mt-3.5 text-xs font-semibold uppercase tracking-wider text-sky-200/80">
              Dias Sem Acidentes c/ Afastamento
            </p>

            {carregandoAcidentes ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-12 w-32 bg-white/15" />
                <Skeleton className="h-3.5 w-48 bg-white/15" />
              </div>
            ) : erroAcidentes ? (
              <div className="mt-3">
                <p className="text-xs text-rose-300">{erroAcidentes}</p>
                <button
                  type="button"
                  onClick={() => void carregarTelemetriaViva()}
                  className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <RefreshCw className="h-3 w-3" />
                  Recarregar
                </button>
              </div>
            ) : recordeSeguranca.diasSemAcidente !== null ? (
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono text-5xl font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(recordeSeguranca.diasSemAcidente)}
                </span>
                <span className="text-sm font-semibold text-[#6EE7B7]">
                  {recordeSeguranca.diasSemAcidente === 1 ? 'dia consecutivo' : 'dias consecutivos'}
                </span>
              </div>
            ) : (
              <p className="mt-3 text-lg font-bold tracking-tight text-white">
                Nenhum acidente c/ afastamento
              </p>
            )}
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
            <span className="text-xs text-sky-100/75 tabular-nums">
              {carregandoAcidentes
                ? 'Verificando histórico...'
                : recordeSeguranca.ultimaDataIso
                  ? `Último registro: ${formatarDataBr(recordeSeguranca.ultimaDataIso)}`
                  : 'Zero afastamentos no histórico'}
            </span>

            <Link
              to="/acidentes"
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#10B981]/50 hover:bg-[#10B981]/20"
            >
              <Plus className="h-3.5 w-3.5 text-[#10B981]" />
              Registrar Acidente
            </Link>
          </div>
        </motion.div>

        {/* Grade 2x2 de KPIs (xl:col-span-8) */}
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-8">
          {carregando &&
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

          {!carregando && !erro && kpis.length === 0 && (
            <Card className="p-5 sm:col-span-2">
              <SemDados />
            </Card>
          )}

          {!carregando &&
            kpis.map((kpi) => (
              <div
                key={kpi.titulo}
                role="button"
                tabIndex={0}
                onClick={() => navigate(kpi.destino)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(kpi.destino)
                  }
                }}
                className="group min-w-0 cursor-pointer text-left outline-none"
              >
                <Card className="flex h-full min-w-0 flex-col justify-between p-[18px]">
                  <div className="flex items-start justify-between gap-3">
                    <IconBox icon={kpi.icon} cor={kpi.cor} />
                    <ArrowUpRight className="h-4 w-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>

                  <div className="mt-3">
                    <p className="text-[12.5px] font-semibold text-body">{kpi.titulo}</p>
                    <p className="mt-1 font-mono text-[30px] font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(kpi.valor)}
                    </p>
                  </div>

                  <p className="mt-1.5 text-xs text-muted tabular-nums">{kpi.subtitulo}</p>
                </Card>
              </div>
            ))}
        </div>
      </div>

      {/* ==================== FAIXA 2: GRÁFICOS ANALÍTICOS (7 / 5) ==================== */}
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
                className="shrink-0 rounded-full border border-line bg-subcard px-3 py-1 text-xs font-semibold text-main transition-colors hover:border-line-strong"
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
                  width={145}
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

      {/* ==================== FAIXA 3: AGENDA DE HOJE (4) + TEMPO DE CASA (5) + SAÚDE (3) ==================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Coluna 1 (lg:col-span-4) — Atendimentos de Hoje (Saúde) */}
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-4">
          <CardHeader
            titulo="Atendimentos de Hoje"
            subtitulo={`Agenda clínica (${formatarDataBr(hojeData)})`}
            extra={
              <Badge tom={atendimentosHoje.length > 0 ? 'info' : 'neutro'}>
                {formatarNumero(atendimentosHoje.length)} hoje
              </Badge>
            }
          />

          {carregandoConsultas ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : erroConsultas ? (
            <div className="rounded-2xl border border-risk/25 bg-risk-bg p-3.5 text-xs text-risk">
              <p className="font-semibold">{erroConsultas}</p>
              <button
                type="button"
                onClick={() => void carregarTelemetriaViva()}
                className="mt-2 inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
              >
                <RefreshCw className="h-3 w-3" />
                Tentar novamente
              </button>
            </div>
          ) : atendimentosHoje.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-8 text-center">
              <Stethoscope className="h-8 w-8 text-muted opacity-45" />
              <p className="text-sm font-medium text-muted">Nenhum atendimento agendado para hoje</p>
              <Link
                to="/saude"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main transition-colors hover:border-line-strong"
              >
                Ir para Saúde Ocupacional
              </Link>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-3">
              <ul className="max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
                {atendimentosHoje.map((consulta) => {
                  const horario = (consulta.agendadaPara ?? '').slice(11, 16) || '—'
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

                        <Badge tom={STATUS_CONSULTA_TOM[consulta.status] ?? 'neutro'}>
                          {STATUS_CONSULTA_LABEL[consulta.status] ?? consulta.status}
                        </Badge>
                      </div>

                      <div className="mt-2.5 flex justify-end border-t border-line pt-2">
                        <Link
                          to={`/saude/prontuario/${consulta.colaboradorId}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
                        >
                          <FileHeart className="h-3.5 w-3.5" />
                          Prontuário
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="border-t border-line pt-2.5 text-right">
                <Link to="/saude" className="text-xs font-semibold text-accent hover:underline">
                  Ver agenda completa →
                </Link>
              </div>
            </div>
          )}
        </Card>

        {/* Coluna 2 (lg:col-span-5) — Tempo de Casa até o Acidente */}
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-5">
          <CardHeader titulo="Tempo de Casa até o Acidente" subtitulo="Distribuição por faixa de experiência" />
          {carregando ? (
            <Skeleton className="h-52 w-full" />
          ) : tempoCasa.length === 0 ? (
            <div className="h-44">
              <SemDados />
            </div>
          ) : (
            <div className="grid min-w-0 flex-1 grid-cols-1 items-center gap-4 xl:grid-cols-[170px_1fr]">
              <div className="mx-auto h-[180px] w-[170px] shrink-0">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={tempoCasa}
                      dataKey="quantidadeAcidentes"
                      nameKey="faixaTempoCasa"
                      innerRadius={46}
                      outerRadius={76}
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

              <div className="min-w-0 overflow-x-auto">
                <table className="w-full border-collapse text-left">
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
                        <td className="px-2 py-2.5 text-xs font-bold text-main">
                          <span
                            className="mr-2 inline-block h-2 w-2 shrink-0 rounded-full"
                            style={{ background: cores.paleta[i % cores.paleta.length] }}
                          />
                          {item.faixaTempoCasa}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-xs font-semibold text-body tabular-nums">
                          {formatarNumero(item.quantidadeAcidentes)}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-xs text-body tabular-nums">
                          {formatarPercentual(item.percentual)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>

        {/* Coluna 3 (lg:col-span-3) — Saúde & Afastamentos */}
        <Card className="flex h-full min-w-0 flex-col justify-between p-[22px] lg:col-span-3">
          <CardHeader
            titulo="Saúde & Afastamentos"
            subtitulo="Impacto previdenciário"
            extra={<IconBox icon={HeartPulse} cor="sky" />}
          />
          {carregando ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          ) : !dados?.kpisGerais ? (
            <div className="h-44">
              <SemDados />
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-subcard p-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                      Dias Perdidos no Período
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(dados.kpisGerais.totalDiasPerdidosAfastamento)}
                    </p>
                  </div>
                  <IconBox icon={CalendarClock} cor="amber" />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-subcard p-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                      Encaminhamentos INSS &gt; 15d
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-main tabular-nums">
                      {formatarNumero(dados.kpisGerais.encaminhamentosInss)}
                    </p>
                  </div>
                  <IconBox icon={ShieldAlert} cor="red" />
                </div>
              </div>

              <div className="border-t border-line pt-2.5 text-right">
                <Link to="/saude" className="text-xs font-semibold text-accent hover:underline">
                  Gerenciar afastamentos →
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
