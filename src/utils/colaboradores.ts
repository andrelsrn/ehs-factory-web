import type { StatusColaborador } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const STATUS_COLABORADOR_LABEL: Record<StatusColaborador, string> = {
  ACTIVE: 'Ativo',
  ON_LEAVE: 'Afastado',
  TERMINATED: 'Desligado',
  PRE_ADMISSION: 'Pré-admissão',
  UNFIT_ADMISSION: 'Inapto na admissão',
}

export const STATUS_COLABORADOR_TOM: Record<StatusColaborador, TomSemantico> = {
  ACTIVE: 'sucesso',
  ON_LEAVE: 'alerta',
  TERMINATED: 'perigo',
  PRE_ADMISSION: 'info',
  UNFIT_ADMISSION: 'perigo',
}

export const TURNOS_PADRAO = ['T1', 'T2', 'T3', 'ADM'] as const

/** Converte YYYY-MM-DD para DD/MM/YYYY sem deslocamento de fuso horário. */
export function formatarDataBr(dataIso: string | null | undefined): string {
  if (!dataIso) return '—'
  const parte = dataIso.slice(0, 10)
  const [ano, mes, dia] = parte.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

/** Retorna a data atual local no formato YYYY-MM-DD. */
export function hojeIso(): string {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

/** Remove tudo que não for dígito numérico. */
export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

/** Aplica máscara visual 000.000.000-00 (limitado a 11 dígitos). */
export function mascararCpf(valor: string): string {
  const d = apenasDigitos(valor).slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}
