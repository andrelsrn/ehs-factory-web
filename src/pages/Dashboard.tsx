import { useCallback, useEffect, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { AlertTriangle, CalendarClock, HardHat, HeartPulse, Lightbulb, ShieldAlert, Users } from 'lucide-react'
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
import { getDashboard, getErrorMessage } from '../services/api'
import type {
  AcidentePorParteCorpo,
  AcidentePorSetor,
  DashboardResponse,
  KpisGerais,
} from '../services/api'
import { formatarNumero, formatarPercentual } from '../utils/dashboard'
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

function SemDados() {
  return <p className="flex h-full items-center justify-center text-sm text-muted">Sem registros no período</p>
}

function Painel({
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
      <div className="space-y-1 tabular-nums">
        <p className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Grau de Risco:</span>
          <span className="font-semibold text-amber-400">{formatarNumero(item.grauRisco)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Total de Acidentes:</span>
          <span className="font-semibold text-sky-400">{formatarNumero(item.totalAcidentes)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Com Afastamento:</span>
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
      <p className="mb-1.5 text-[11px] text-sky-300">{item.grupoAnatomico}</p>
      <p className="tabular-nums text-zinc-200">
        Ocorrências:{' '}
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
}

/** Agrupa kpisGerais em exatamente 4 cards principais. */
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
    },
    {
      titulo: 'Acidentes no Período',
      valor: k.totalAcidentesTipicosETrajeto,
      subtitulo: `${n(k.acidentesComAfastamento)} c/ afastamento · ${n(k.totalQuaseAcidentes)} quase-acidente(s)`,
      icon: AlertTriangle,
      cor: 'red',
    },
    {
      titulo: 'EPIs a Vencer (15d)',
      valor: k.episVencendoEm15Dias,
      subtitulo: 'Troca preventiva NR-06',
      icon: HardHat,
      cor: 'amber',
    },
    {
      titulo: 'Kaizens de Segurança e Ergonomia',
      valor: k.kaizensImplantados,
      subtitulo: 'Melhorias implantadas',
      icon: Lightbulb,
      cor: 'emerald',
    },
  ]
}

export default function Dashboard() {
  const { tema } = useTheme()
  const cores = CORES_GRAFICO[tema]
  const eixo = { fontSize: 12, fill: cores.eixo }

  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [exibirSetoresZerados, setExibirSetoresZerados] = useState(true)
  const [dados, setDados] = useState<DashboardResponse | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async (inicio: string, fim: string) => {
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

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar('', '')
  }, [carregar])

  const limpar = () => {
    setDataInicio('')
    setDataFim('')
    void carregar('', '')
  }

  const kpis = dados?.kpisGerais ? montarKpis(dados.kpisGerais) : []
  const todosSetores = dados?.acidentesPorSetor ?? []
  const temSetoresZerados = todosSetores.some((s) => s.totalAcidentes === 0)
  const setores = exibirSetoresZerados ? todosSetores : todosSetores.filter((s) => s.totalAcidentes > 0)
  const alturaGraficoSetores = Math.max(280, setores.length * 36)
  const partesCorpo = (dados?.acidentesPorParteCorpo ?? []).map((item) => ({
    ...item,
    rotuloValor: `${formatarNumero(item.quantidadeAcidentes)} (${formatarPercentual(item.percentual)})`,
  }))
  const alturaGraficoPartes = Math.max(280, partesCorpo.length * 38)
  const tempoCasa = dados?.acidentesPorTempoCasa ?? []

  const inputCls =
    'mt-1 block rounded-xl border border-line bg-card px-3 py-2 text-sm tabular-nums text-main outline-none focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-tight text-main">{`${saudacao().trim()}, André`}</h1>
          <p className="mt-0.5 text-sm text-body">
            Acompanhe a segurança, conformidade de EPIs e saúde ocupacional da planta em tempo real.
          </p>
        </div>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void carregar(dataInicio, dataFim)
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
            className="rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong"
          >
            Limpar
          </button>
        </form>
      </div>

      {erro && (
        <div role="alert" className="rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk">
          {erro}
        </div>
      )}

      {/* Linha de KPIs (4 cards alinhados com mesma altura) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {carregando &&
          Array.from({ length: 4 }, (_, i) => (
            <Card key={i} className="flex h-full flex-col gap-3 p-[18px]">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-40" />
            </Card>
          ))}
        {!carregando && !erro && kpis.length === 0 && (
          <p className="text-sm text-muted">Sem registros no período</p>
        )}
        {!carregando &&
          kpis.map((kpi, i) => {
            const destaque = i === 0
            return (
              <Card key={kpi.titulo} destaque={destaque} className="flex h-full min-w-0 flex-col justify-between p-[18px]">
                <div>
                  <IconBox icon={kpi.icon} cor={kpi.cor} />
                  <p
                    className={`mt-3 text-[12.5px] font-semibold ${
                      destaque ? 'text-[var(--featured-label)]' : 'text-body'
                    }`}
                  >
                    {kpi.titulo}
                  </p>
                  <p
                    className={`mt-1 text-[30px] font-bold tracking-tight tabular-nums ${
                      destaque ? 'text-white' : 'text-main'
                    }`}
                  >
                    {formatarNumero(kpi.valor)}
                  </p>
                </div>
                <p className={`mt-2 text-xs tabular-nums ${destaque ? 'text-[var(--featured-label)]' : 'text-muted'}`}>
                  {kpi.subtitulo}
                </p>
              </Card>
            )
          })}
      </div>

      {/* Linha de Gráficos (7 / 5) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Painel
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
              <BarChart data={setores} layout="vertical" margin={{ top: 8, right: 40, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="nomeSetor"
                  width={140}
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
        </Painel>

        <Painel
          titulo="Partes do Corpo Mais Afetadas"
          subtitulo="Ranking de lesões por região anatômica"
          carregando={carregando}
          altura={alturaGraficoPartes}
          className="lg:col-span-5"
        >
          {partesCorpo.length === 0 ? (
            <SemDados />
          ) : (
            <ResponsiveContainer width="100%" height={alturaGraficoPartes}>
              <BarChart data={partesCorpo} layout="vertical" margin={{ top: 8, right: 80, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={cores.grade} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="parteCorpo"
                  width={140}
                  tick={eixo}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                />
                <Tooltip content={TooltipParteCorpo} cursor={{ fill: cores.cursor }} />
                <Bar
                  dataKey="quantidadeAcidentes"
                  name="Acidentes"
                  fill={cores.risco}
                  barSize={22}
                  maxBarSize={26}
                  radius={[0, 8, 8, 0]}
                >
                  <LabelList
                    dataKey="rotuloValor"
                    position="right"
                    style={{ fontSize: 12, fill: cores.eixo, fontVariantNumeric: 'tabular-nums' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Painel>
      </div>

      {/* Linha Inferior (8 / 4) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex h-full min-w-0 flex-col p-[22px] lg:col-span-8">
          <CardHeader titulo="Tempo de Casa até o Acidente" subtitulo="Distribuição por faixa de experiência" />
          {carregando ? (
            <Skeleton className="h-56 w-full" />
          ) : tempoCasa.length === 0 ? (
            <div className="h-44">
              <SemDados />
            </div>
          ) : (
            <div className="grid min-w-0 grid-cols-1 items-center gap-6 md:grid-cols-[240px_1fr]">
              <div className="h-56 min-w-0">
                <ResponsiveContainer width="100%" height={224}>
                  <PieChart>
                    <Pie
                      data={tempoCasa}
                      dataKey="quantidadeAcidentes"
                      nameKey="faixaTempoCasa"
                      innerRadius={55}
                      outerRadius={92}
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
                      {['Faixa de Tempo de Casa', 'Ocorrências', 'Percentual'].map((h) => (
                        <th
                          key={h}
                          className="border-b border-line px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tempoCasa.map((item, i) => (
                      <tr key={item.faixaTempoCasa} className="border-b border-line last:border-b-0">
                        <td className="px-2.5 py-3 text-[13px] font-bold text-main">
                          <span
                            className="mr-2 inline-block h-2 w-2 rounded-full"
                            style={{ background: cores.paleta[i % cores.paleta.length] }}
                          />
                          {item.faixaTempoCasa}
                        </td>
                        <td className="px-2.5 py-3 text-[13px] text-body tabular-nums">
                          {formatarNumero(item.quantidadeAcidentes)}
                        </td>
                        <td className="px-2.5 py-3 text-[13px] text-body tabular-nums">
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

        <Card className="flex h-full min-w-0 flex-col justify-between p-[22px] lg:col-span-4">
          <CardHeader
            titulo="Saúde & Afastamentos"
            subtitulo="Impacto ocupacional e encaminhamentos previdenciários"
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
            <div className="flex flex-1 flex-col justify-center gap-3">
              <div className="flex items-center justify-between rounded-2xl border border-line bg-subcard p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Dias Perdidos no Período</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-main tabular-nums">
                    {formatarNumero(dados.kpisGerais.totalDiasPerdidosAfastamento)}
                  </p>
                </div>
                <IconBox icon={CalendarClock} cor="amber" />
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-line bg-subcard p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Encaminhamentos ao INSS &gt; 15 dias
                  </p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-main tabular-nums">
                    {formatarNumero(dados.kpisGerais.encaminhamentosInss)}
                  </p>
                </div>
                <IconBox icon={ShieldAlert} cor="red" />
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
