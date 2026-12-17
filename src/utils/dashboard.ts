import type { DashboardItem } from '../types/api'

export interface PontoGrafico {
  nome: string
  total: number
}

/** Formata números no padrão pt-BR; valores ausentes viram "—". */
export function formatarNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—'
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/**
 * Converte itens do dashboard em pontos {nome, total}.
 * `chaveNome` força o campo de rótulo (ex.: "nomeSetor"); sem ele, usa o 1º texto do item.
 * O valor é o 1º campo numérico.
 */
export function paraGrafico(itens: DashboardItem[], chaveNome?: string): PontoGrafico[] {
  return itens.map((item) => {
    const entradas = Object.entries(item)
    const forcado = chaveNome ? item[chaveNome] : undefined
    const nome = forcado ?? entradas.find(([, v]) => typeof v === 'string')?.[1]
    const total = entradas.find(([, v]) => typeof v === 'number')?.[1]
    return { nome: String(nome ?? '—'), total: Number(total ?? 0) }
  })
}
