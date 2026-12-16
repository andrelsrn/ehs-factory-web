import type { DashboardItem, DashboardValor } from '../types/api'

export interface PontoGrafico {
  nome: string
  total: number
}

const ROTULOS_KPI: Record<string, string> = {
  totalAcidentes: 'Total de acidentes',
  acidentesComAfastamento: 'Acidentes com afastamento',
  acidentesSemAfastamento: 'Acidentes sem afastamento',
  acidentesFatais: 'Acidentes fatais',
  quaseAcidentes: 'Quase acidentes',
  diasPerdidos: 'Dias perdidos',
  totalColaboradores: 'Colaboradores',
  colaboradoresAtivos: 'Colaboradores ativos',
  taxaFrequencia: 'Taxa de frequência',
  taxaGravidade: 'Taxa de gravidade',
  totalKaizens: 'Kaizens',
  kaizensImplementados: 'Kaizens implementados',
}

/** "taxaFrequencia" -> "Taxa frequencia" (fallback para chaves desconhecidas) */
export function rotuloKpi(chave: string): string {
  if (ROTULOS_KPI[chave]) return ROTULOS_KPI[chave]
  const texto = chave.replace(/([A-Z])/g, ' $1').toLowerCase().trim()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function formatarValor(valor: DashboardValor): string {
  if (valor === null) return '—'
  if (typeof valor === 'number') return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não'
  return valor
}

/** Converte itens do dashboard em pontos {nome, total}: 1º texto = rótulo, 1º número = valor. */
export function paraGrafico(itens: DashboardItem[]): PontoGrafico[] {
  return itens.map((item) => {
    const entradas = Object.entries(item)
    const nome = entradas.find(([, v]) => typeof v === 'string')?.[1]
    const total = entradas.find(([, v]) => typeof v === 'number')?.[1]
    return { nome: String(nome ?? '—'), total: Number(total ?? 0) }
  })
}
