import { useCallback, useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import {
  Activity,
  AlertTriangle,
  CalendarX,
  Gauge,
  Lightbulb,
  Skull,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getDashboard, getErrorMessage } from '../services/api'
import type { DashboardResponse } from '../services/api'
import { formatarValor, paraGrafico, rotuloKpi } from '../utils/dashboard'
import type { PontoGrafico } from '../utils/dashboard'
import { Card, CardHeader } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import type { CorIcone } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { ChartTooltip, PALETA_GRAFICOS } from '../components/ui/ChartTooltip'

interface EstiloKpi {
  icon: ComponentType<{ className?: string }>
  cor: CorIcone
}

/** Escolhe ícone/cor semântica pelo nome do KPI. */
function estiloKpi(chave: string): EstiloKpi {
  const c = chave.toLowerCase()
  if (c.includes('fatal')) return { icon: Skull, cor: 'red' }
  if (c.includes('afast') || c.includes('dias')) return { icon: CalendarX, cor: 'amber' }
  if (c.includes('kaizen')) return { icon: Lightbulb, cor: 'emerald' }
  if (c.includes('colab')) return { icon: Users, cor: 'sky' }
  if (c.includes('taxa')) return { icon: Gauge, cor: 'slate' }
  if (c.includes('acidente')) return { icon: AlertTriangle, cor: 'amber' }
  return { icon: Activity, cor: 'emerald' }
}

const EIXO = { fontSize: 12, fill: '#64748b' }

function SemDados() {
  return <p className="flex h-full items-center justify-center text-sm text-slate-400">Sem dados no período.</p>
}

function Painel({ titulo, subtitulo, carregando, children, className = '' }: {
  titulo: string
  subtitulo?: string
  carregando: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card className={`p-5 ${className}`}>
      <CardHeader titulo={titulo} subtitulo={subtitulo} />
      <div className="h-72">{carregando ? <Skeleton className="h-full w-full" /> : children}</div>
    </Card>
  )
}

function GraficoBarras({ dados, horizontal = false }: { dados: PontoGrafico[]; horizontal?: boolean }) {
  if (dados.length === 0) return <SemDados />
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={dados} layout={horizontal ? 'vertical' : 'horizontal'}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" allowDecimals={false} tick={EIXO} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="nome" width={120} tick={EIXO} axisLine={false} tickLine={false} />
          </>
        ) : (
          <>
            <XAxis dataKey="nome" tick={EIXO} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={EIXO} axisLine={false} tickLine={false} />
          </>
        )}
        <Tooltip content={ChartTooltip} cursor={{ fill: 'rgba(15,23,42,0.05)' }} />
        <Bar dataKey="total" name="Acidentes" fill={PALETA_GRAFICOS[0]} radius={6} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function Dashboard() {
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

  const kpis = dados ? Object.entries(dados.kpisGerais ?? {}) : []
  const pontosTempoCasa = paraGrafico(dados?.acidentesPorTempoCasa ?? [])
  const inputCls =
    'mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Indicadores de segurança e saúde ocupacional</p>
        </div>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void carregar(dataInicio, dataFim)
          }}
        >
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Data início
            <input type="date" value={dataInicio} max={dataFim || undefined}
              onChange={(e) => setDataInicio(e.target.value)} className={inputCls} />
          </label>
          <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Data fim
            <input type="date" value={dataFim} min={dataInicio || undefined}
              onChange={(e) => setDataFim(e.target.value)} className={inputCls} />
          </label>
          <button type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800">
            Filtrar
          </button>
          <button type="button" onClick={limpar}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50">
            Limpar
          </button>
        </form>
      </div>

      {erro && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-medium text-red-700">
          {erro}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {carregando &&
          Array.from({ length: 4 }, (_, i) => (
            <Card key={i} className="flex items-center gap-4 p-5">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-16" />
              </div>
            </Card>
          ))}
        {!carregando && !erro && kpis.length === 0 && (
          <p className="text-sm text-slate-400">Nenhum indicador retornado.</p>
        )}
        {!carregando &&
          kpis.map(([chave, valor]) => {
            const { icon, cor } = estiloKpi(chave)
            return (
              <Card key={chave}
                className="group flex items-center gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
                <IconBox icon={icon} cor={cor} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{rotuloKpi(chave)}</p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{formatarValor(valor)}</p>
                </div>
              </Card>
            )
          })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Painel titulo="Acidentes por Setor" subtitulo="Total de ocorrências por área" carregando={carregando}>
          <GraficoBarras dados={paraGrafico(dados?.acidentesPorSetor ?? [])} />
        </Painel>

        <Painel titulo="Distribuição por Tempo de Casa até o Acidente" subtitulo="Faixas de tempo de empresa" carregando={carregando}>
          {pontosTempoCasa.length === 0 ? (
            <SemDados />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pontosTempoCasa} dataKey="total" nameKey="nome" innerRadius={55} outerRadius={95}
                  paddingAngle={2} stroke="#fff" strokeWidth={2}>
                  {pontosTempoCasa.map((p, i) => (
                    <Cell key={p.nome} fill={PALETA_GRAFICOS[i % PALETA_GRAFICOS.length]} />
                  ))}
                </Pie>
                <Tooltip content={ChartTooltip} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Painel>

        <Painel titulo="Partes do Corpo Mais Afetadas" subtitulo="Ranking de lesões por região anatômica"
          carregando={carregando} className="xl:col-span-2">
          <GraficoBarras dados={paraGrafico(dados?.acidentesPorParteCorpo ?? [])} horizontal />
        </Painel>
      </div>
    </div>
  )
}
