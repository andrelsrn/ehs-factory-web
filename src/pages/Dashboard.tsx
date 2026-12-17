import { useCallback, useEffect, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import type { KpisGerais } from '../services/api'
import { AlertTriangle, HardHat, Lightbulb, Users } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getDashboard, getErrorMessage } from '../services/api'
import type { DashboardResponse } from '../services/api'
import { formatarNumero, paraGrafico } from '../utils/dashboard'
import type { PontoGrafico } from '../utils/dashboard'
import { Card, CardHeader } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { ChartTooltip } from '../components/ui/ChartTooltip'
import { CORES_GRAFICO, useTheme } from '../theme/theme'

function saudacao(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function SemDados() {
  return <p className="flex h-full items-center justify-center text-sm text-muted">Sem dados no período.</p>
}

function Painel({ titulo, subtitulo, carregando, children, className = '' }: {
  titulo: string
  subtitulo?: string
  carregando: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={`p-[22px] ${className}`}>
      <CardHeader titulo={titulo} subtitulo={subtitulo} />
      <div className="h-72">{carregando ? <Skeleton className="h-full w-full" /> : children}</div>
    </Card>
  )
}

interface GraficoBarrasProps {
  dados: PontoGrafico[]
  cor: string
  horizontal?: boolean
  barSize: number
  maxBarSize?: number
}

function GraficoBarras({ dados, cor, horizontal = false, barSize, maxBarSize }: GraficoBarrasProps) {
  const { tema } = useTheme()
  const c = CORES_GRAFICO[tema]
  const eixo = { fontSize: 12, fill: c.eixo }
  if (dados.length === 0) return <SemDados />
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados}
        layout={horizontal ? 'vertical' : 'horizontal'}
        margin={horizontal ? { top: 5, right: 16, left: 0, bottom: 5 } : { top: 5, right: 8, left: 0, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={c.grade} vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="nome" width={130} tick={eixo} axisLine={false} tickLine={false} interval={0} />
          </>
        ) : (
          <>
            <XAxis dataKey="nome" tick={eixo} axisLine={false} tickLine={false} interval={0} height={40} tickMargin={8} />
            <YAxis allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} />
          </>
        )}
        <Tooltip content={ChartTooltip} cursor={{ fill: c.cursor }} />
        <Bar
          dataKey="total"
          name="Acidentes"
          fill={cor}
          barSize={barSize}
          maxBarSize={maxBarSize}
          radius={horizontal ? [0, 8, 8, 0] : [8, 8, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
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
  return [
    {
      titulo: 'Colaboradores Ativos',
      valor: k.colaboradoresAtivos,
      subtitulo: `${n(k.colaboradoresAfastados)} afastado(s)`,
      icon: Users,
      cor: 'sky',
    },
    {
      titulo: 'Acidentes no Período',
      valor: k.totalAcidentesTipicosETrajeto,
      subtitulo: `${n(k.acidentesComAfastamento)} com afastamento · ${n(k.totalQuaseAcidentes)} quase-acidente(s)`,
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
      titulo: 'Kaizens & Saúde',
      valor: k.kaizensImplantados,
      subtitulo: `${n(k.totalDiasPerdidosAfastamento)} dias perdidos · ${n(k.encaminhamentosInss)} encaminhamento(s) INSS`,
      icon: Lightbulb,
      cor: 'emerald',
    },
  ]
}
export default function Dashboard() {
  const { tema } = useTheme()
  const cores = CORES_GRAFICO[tema]
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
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
  const pontosTempoCasa = paraGrafico(dados?.acidentesPorTempoCasa ?? [])
  const totalTempoCasa = pontosTempoCasa.reduce((soma, p) => soma + p.total, 0)
  const inputCls =
    'mt-1 block rounded-xl border border-line bg-card px-3 py-2 text-sm font-mono tabular-nums text-main outline-none focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-main">{`${saudacao()}, André`}</h1>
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
            <input type="date" value={dataInicio} max={dataFim || undefined}
              onChange={(e) => setDataInicio(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-medium uppercase tracking-wide text-muted">
            Data fim
            <input type="date" value={dataFim} min={dataInicio || undefined}
              onChange={(e) => setDataFim(e.target.value)} className={inputCls} />
          </label>
          <button type="submit"
            className="rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90">
            Filtrar
          </button>
          <button type="button" onClick={limpar}
            className="rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong">
            Limpar
          </button>
        </form>
      </div>

      {erro && (
        <div role="alert" className="rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk">
          {erro}
        </div>
      )}

      {/* 4 cards principais (kpisGerais) — apenas o primeiro em destaque */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {carregando &&
          Array.from({ length: 4 }, (_, i) => (
            <Card key={i} className="flex flex-col gap-3 p-[18px]">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-40" />
            </Card>
          ))}
        {!carregando && !erro && kpis.length === 0 && <p className="text-sm text-muted">Nenhum indicador retornado.</p>}
        {!carregando &&
          kpis.map((kpi, i) => {
            const destaque = i === 0
            return (
              <Card key={kpi.titulo} destaque={destaque} className="flex flex-col p-[18px]">
                <IconBox icon={kpi.icon} cor={kpi.cor} />
                <p className={`mt-3 text-[12.5px] font-semibold ${destaque ? 'text-[var(--featured-label)]' : 'text-body'}`}>
                  {kpi.titulo}
                </p>
                <p className={`mt-1 font-mono text-[30px] font-extrabold tracking-tight tabular-nums ${destaque ? 'text-white' : 'text-main'}`}>
                  {formatarNumero(kpi.valor)}
                </p>
                <p className={`mt-1 text-xs ${destaque ? 'text-[var(--featured-label)]' : 'text-muted'}`}>{kpi.subtitulo}</p>
              </Card>
            )
          })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Painel titulo="Acidentes por Setor" subtitulo="Total de ocorrências por área" carregando={carregando}>
          <GraficoBarras dados={paraGrafico(dados?.acidentesPorSetor ?? [], 'nomeSetor')} cor={cores.ancora} barSize={38} />
        </Painel>
        <Painel titulo="Partes do Corpo Mais Afetadas" subtitulo="Ranking de lesões por região anatômica" carregando={carregando}>
          <GraficoBarras dados={paraGrafico(dados?.acidentesPorParteCorpo ?? [])} cor={cores.risco} horizontal barSize={24} maxBarSize={28} />
        </Painel>
      </div>

      <Card className="p-[22px]">
        <CardHeader titulo="Distribuição por Tempo de Casa até o Acidente" subtitulo="Faixas de tempo de empresa" />
        {carregando ? (
          <Skeleton className="h-56 w-full" />
        ) : pontosTempoCasa.length === 0 ? (
          <div className="h-40"><SemDados /></div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[260px_1fr]">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pontosTempoCasa} dataKey="total" nameKey="nome" innerRadius={55} outerRadius={95}
                    paddingAngle={2} stroke="var(--bg-card)" strokeWidth={2}>
                    {pontosTempoCasa.map((p, i) => (
                      <Cell key={p.nome} fill={cores.paleta[i % cores.paleta.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={ChartTooltip} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  {['Faixa de experiência', 'Ocorrências', 'Percentual'].map((h) => (
                    <th key={h} className="border-b border-line px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pontosTempoCasa.map((p, i) => (
                  <tr key={p.nome} className="border-b border-line last:border-b-0">
                    <td className="px-2.5 py-3 text-[13px] font-bold text-main">
                      <span className="mr-2 inline-block h-2 w-2 rounded-full"
                        style={{ background: cores.paleta[i % cores.paleta.length] }} />
                      {p.nome}
                    </td>
                    <td className="px-2.5 py-3 font-mono text-[13px] text-body tabular-nums">{p.total}</td>
                    <td className="px-2.5 py-3 font-mono text-[13px] text-body tabular-nums">
                      {totalTempoCasa > 0 ? ((p.total / totalTempoCasa) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
