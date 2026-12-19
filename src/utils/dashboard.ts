const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const

/** Formata números no padrão pt-BR; valores ausentes viram "—". */
export function formatarNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—'
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/** Formata percentual com até 1 casa decimal (ex.: 12,5% ou 0%). */
export function formatarPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '0%'
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}

/** Converte "YYYY-MM" (ex.: "2026-12") para "dez/26". */
export function formatarMesReferencia(mesReferencia: string | null | undefined): string {
  if (!mesReferencia) return '—'
  const [ano, mes] = mesReferencia.slice(0, 7).split('-')
  const idx = Number(mes) - 1
  if (!ano || Number.isNaN(idx) || idx < 0 || idx > 11) return mesReferencia
  return `${MESES_CURTOS[idx]}/${ano.slice(-2)}`
}
