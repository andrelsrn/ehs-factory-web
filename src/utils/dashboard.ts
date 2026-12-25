export { formatarNumero, formatarPercentual } from './format'

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const

/** Converte "YYYY-MM" (ex.: "2026-12") para "dez/26". */
export function formatarMesReferencia(mesReferencia: string | null | undefined): string {
  if (!mesReferencia) return '—'
  const [ano, mes] = mesReferencia.slice(0, 7).split('-')
  const idx = Number(mes) - 1
  if (!ano || Number.isNaN(idx) || idx < 0 || idx > 11) return mesReferencia
  return `${MESES_CURTOS[idx]}/${ano.slice(-2)}`
}
