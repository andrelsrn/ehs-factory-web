import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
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
  Legend,
} from 'recharts'
import { getDashboard, getErrorMessage } from '../services/api'
import type { DashboardResponse } from '../services/api'
import { formatarValor, paraGrafico, rotuloKpi } from '../utils/dashboard'
import type { PontoGrafico } from '../utils/dashboard'

const CORES = ['#059669', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b']

function Painel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold text-slate-700">{titulo}</h2>
      <div className="h-72">{children}</div>
    </section>
  )
}

function SemDados() {
  return <p className="flex h-full items-center justify-center text-sm text-slate-400">Sem dados no período.</p>
}

function GraficoBarras({ dados, horizontal = false }: { dados: PontoGrafico[]; horizontal?: boolean }) {
  if (dados.length === 0) return <SemDados />
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={dados} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 40 : 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        {horizontal ? (
          <>
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="nome" width={110} />
          </>
        ) : (
          <>
            <XAxis dataKey="nome" />
            <YAxis allowDecimals={false} />
          </>
        )}
        <Tooltip />
        <Bar dataKey="total" name="Acidentes" fill="#059669" radius={4} />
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void carregar(dataInicio, dataFim)
          }}
        >
          <label className="text-sm text-slate-600">
            Data início
            <input
              type="date"
              value={dataInicio}
              max={dataFim || undefined}
              onChange={(e) => setDataInicio(e.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-600">
            Data fim
            <input
              type="date"
              value={dataFim}
              min={dataInicio || undefined}
              onChange={(e) => setDataFim(e.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700">
            Filtrar
          </button>
          <button
            type="button"
            onClick={limpar}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50"
          >
            Limpar
          </button>
        </form>
      </div>

      {erro && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {erro}
        </div>
      )}

      {carregando && (
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> Carregando indicadores...
        </div>
      )}

      {dados && !carregando && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.length === 0 && <p className="text-sm text-slate-400">Nenhum indicador retornado.</p>}
            {kpis.map(([chave, valor]) => (
              <div key={chave} className="rounded-xl bg-white p-5 shadow-sm border-l-4 border-emerald-500">
                <p className="text-sm text-slate-500">{rotuloKpi(chave)}</p>
                <p className="mt-1 text-3xl font-bold">{formatarValor(valor)}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Painel titulo="Acidentes por Setor">
              <GraficoBarras dados={paraGrafico(dados.acidentesPorSetor ?? [])} />
            </Painel>

            <Painel titulo="Distribuição por Tempo de Casa até o Acidente">
              {(() => {
                const pontos = paraGrafico(dados.acidentesPorTempoCasa ?? [])
                if (pontos.length === 0) return <SemDados />
                return (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pontos} dataKey="total" nameKey="nome" outerRadius={95} label>
                        {pontos.map((p, i) => (
                          <Cell key={p.nome} fill={CORES[i % CORES.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )
              })()}
            </Painel>

            <div className="xl:col-span-2">
              <Painel titulo="Partes do Corpo Mais Afetadas">
                <GraficoBarras dados={paraGrafico(dados.acidentesPorParteCorpo ?? [])} horizontal />
              </Painel>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
