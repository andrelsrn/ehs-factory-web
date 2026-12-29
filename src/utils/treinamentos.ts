import type { StatusTreinamento } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const STATUS_TREINAMENTO_LABEL: Record<StatusTreinamento, string> = {
  VALID: 'Válido',
  EXPIRING: 'A vencer',
  EXPIRED: 'Vencido',
}

export const STATUS_TREINAMENTO_TOM: Record<StatusTreinamento, TomSemantico> = {
  VALID: 'sucesso',
  EXPIRING: 'alerta',
  EXPIRED: 'perigo',
}

export function formatarValidadeMeses(meses: number): string {
  if (meses === 12) return '12 meses (1 ano)'
  if (meses === 24) return '24 meses (2 anos)'
  if (meses === 1) return '1 mês'
  return `${meses} meses`
}

export function formatarCargaHoraria(horas: number): string {
  return `${horas}h`
}
