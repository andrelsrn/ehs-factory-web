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
