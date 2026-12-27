import type { CategoriaKaizen, StatusKaizen } from '../types/api'

export interface ItemReba {
  pontuacaoErgonomicaAntes: number | null | undefined
  pontuacaoErgonomicaDepois: number | null | undefined
  status?: StatusKaizen
  categoria?: CategoriaKaizen
}

/** Verifica se um Kaizen entra no KPI REBA: apenas implantados da categoria Ergonomia com Antes e Depois. */
export function isKaizenElegivelReba(item: ItemReba): boolean {
  if (item.status !== undefined && item.status !== 'IMPLEMENTED') return false
  if (item.categoria !== undefined && item.categoria !== 'ERGONOMICS') return false
  const av = calcularReducaoReba(item.pontuacaoErgonomicaAntes, item.pontuacaoErgonomicaDepois)
  return av.reducao !== null
}

export interface AvaliacaoReba {
  /** `antes - depois` (positivo = melhora/redução, negativo = piora, null = sem par antes/depois). */
  reducao: number | null
  melhora: boolean
  piora: boolean
  /** Ex.: "-4 pts" (melhora), "+4 pts" (piora) ou "0 pts" */
  deltaRotulo: string
}

export interface ResumoRebaAgregado {
  /** Soma líquida de `antes - depois` apenas dos Kaizens implantados de Ergonomia com ambos os valores. */
  saldoReducao: number
  qtdAvaliados: number
  melhoraLiquida: boolean
  pioraLiquida: boolean
  /** Ex.: "-17 pts", "+4 pts" ou "0 pts" (sem sinal duplo). */
  valorCurto: string
  /** Título dinâmico coerente com a direção do delta. */
  tituloCard: string
  /** Ex.: "-17 pts REBA reduzidos", "+4 pts REBA (aumento de risco)" ou "0 pts REBA". */
  subtituloDashboard: string
}

/** Formata números no padrão pt-BR; valores ausentes viram "—". */
export function formatarNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—'
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/** Formata percentual com até 1 casa decimal sem espaços após a vírgula (ex.: 4,8% ou 0%). */
export function formatarPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '0%'
  const numero = valor
    .toLocaleString('pt-BR', { maximumFractionDigits: 1 })
    .replace(/\s+/g, '')
  return `${numero}%`
}

/**
 * Pluraliza substantivos/expressões com espaçamento correto.
 * Ex.: pluralizar(1, 'registro') -> '1 registro'
 *      pluralizar(2, 'registro') -> '2 registros'
 *      pluralizar(2, 'CA vencido', 'CAs vencidos') -> '2 CAs vencidos'
 *      pluralizar(1, 'colaborador', 'colaboradores', false) -> 'colaborador'
 */
export function pluralizar(
  n: number | null | undefined,
  singular: string,
  plural = `${singular}s`,
  incluirNumero = true
): string {
  const valor = n ?? 0
  const termo = valor === 1 ? singular : plural
  return incluirNumero ? `${formatarNumero(valor)} ${termo}` : termo
}

/** Formata quantidade em dias com espaço e pluralização ("1 dia" / "365 dias"). */
export function formatarDias(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return pluralizar(n, 'dia', 'dias')
}

/** Formata quantidade em unidades com espaço ("45 un."). */
export function formatarUnidades(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return `${formatarNumero(n)} un.`
}

/**
 * Calcula a redução ergonômica REBA unificada: `antes - depois`.
 * - Positivo (> 0): melhora / redução de risco -> "-4 pts"
 * - Negativo (< 0): piora / aumento de risco -> "+4 pts"
 * - Quando falta `antes` ou `depois`: `reducao = null`
 */
export function calcularReducaoReba(
  antes: number | null | undefined,
  depois: number | null | undefined
): AvaliacaoReba {
  const temAntes = antes !== null && antes !== undefined && !Number.isNaN(antes)
  const temDepois = depois !== null && depois !== undefined && !Number.isNaN(depois)

  if (!temAntes || !temDepois) {
    return {
      reducao: null,
      melhora: false,
      piora: false,
      deltaRotulo: '0 pts',
    }
  }

  const reducao = antes - depois
  const melhora = reducao > 0
  const piora = reducao < 0
  const deltaRotulo = melhora
    ? `-${formatarNumero(reducao)} pts`
    : piora
      ? `+${formatarNumero(Math.abs(reducao))} pts`
      : '0 pts'

  return { reducao, melhora, piora, deltaRotulo }
}

/** Formata um saldo total de redução REBA (`antes - depois`) sem jamais gerar sinal duplo (`--`). */
export function formatarSaldoReba(saldoReducao: number | null | undefined): {
  valorCurto: string
  tituloCard: string
  subtituloDashboard: string
  melhoraLiquida: boolean
  pioraLiquida: boolean
} {
  const saldo = saldoReducao ?? 0
  if (!saldo || Number.isNaN(saldo)) {
    return {
      valorCurto: '0 pts',
      tituloCard: 'Risco Ergonômico (REBA)',
      subtituloDashboard: '0 pts REBA (Ergonomia)',
      melhoraLiquida: false,
      pioraLiquida: false,
    }
  }
  if (saldo > 0) {
    const num = formatarNumero(saldo)
    return {
      valorCurto: `-${num} pts`,
      tituloCard: 'Redução Ergonômica (REBA)',
      subtituloDashboard: `-${num} pts REBA reduzidos`,
      melhoraLiquida: true,
      pioraLiquida: false,
    }
  }
  const num = formatarNumero(Math.abs(saldo))
  return {
    valorCurto: `+${num} pts`,
    tituloCard: 'Aumento do Risco Ergonômico (REBA)',
    subtituloDashboard: `+${num} pts — aumento de risco REBA`,
    melhoraLiquida: false,
    pioraLiquida: true,
  }
}

/** Agrega a redução REBA considerando apenas Kaizens implantados da categoria Ergonomia com Antes e Depois válidos. */
export function agregarRebaKaizens(itens: ReadonlyArray<ItemReba>): ResumoRebaAgregado {
  let saldoReducao = 0
  let qtdAvaliados = 0

  for (const item of itens) {
    if (!isKaizenElegivelReba(item)) continue
    const av = calcularReducaoReba(item.pontuacaoErgonomicaAntes, item.pontuacaoErgonomicaDepois)
    if (av.reducao !== null) {
      saldoReducao += av.reducao
      qtdAvaliados += 1
    }
  }

  if (qtdAvaliados === 0) {
    return {
      saldoReducao: 0,
      qtdAvaliados: 0,
      melhoraLiquida: false,
      pioraLiquida: false,
      valorCurto: '0 pts',
      tituloCard: 'Risco Ergonômico (REBA)',
      subtituloDashboard: '0 pts REBA (Ergonomia)',
    }
  }

  const fmt = formatarSaldoReba(saldoReducao)
  return {
    saldoReducao,
    qtdAvaliados,
    ...fmt,
  }
}
