import type { GravidadeAcidente, StatusAcidente, TipoAcidente } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const TIPO_ACIDENTE_LABEL: Record<TipoAcidente, string> = {
  TYPICAL: 'Típico',
  COMMUTE: 'Trajeto',
  NEAR_MISS: 'Quase-Acidente',
}

export const TIPO_ACIDENTE_TOM: Record<TipoAcidente, TomSemantico> = {
  TYPICAL: 'neutro',
  COMMUTE: 'info',
  NEAR_MISS: 'sucesso',
}

export const GRAVIDADE_ACIDENTE_LABEL: Record<GravidadeAcidente, string> = {
  WITHOUT_LEAVE: 'Sem Afastamento',
  WITH_LEAVE: 'Com Afastamento',
  FATAL: 'Fatal',
}

export const GRAVIDADE_ACIDENTE_TOM: Record<GravidadeAcidente, TomSemantico> = {
  WITHOUT_LEAVE: 'alerta',
  WITH_LEAVE: 'perigo',
  FATAL: 'perigo',
}

export const STATUS_ACIDENTE_LABEL: Record<StatusAcidente, string> = {
  UNDER_INVESTIGATION: 'Em Investigação',
  ACTION_PLAN_OPEN: 'Plano de Ação Aberto',
  CLOSED: 'Encerrado',
}

export const STATUS_ACIDENTE_TOM: Record<StatusAcidente, TomSemantico> = {
  UNDER_INVESTIGATION: 'alerta',
  ACTION_PLAN_OPEN: 'info',
  CLOSED: 'sucesso',
}

const GRUPOS_ANATOMICOS: Record<string, string> = {
  CABECA: 'Cabeça',
  PESCOCO: 'Pescoço',
  TRONCO: 'Tronco',
  MEMBROS_SUPERIORES: 'Membros Superiores',
  MEMBROS_INFERIORES: 'Membros Inferiores',
  MULTIPLAS_PARTES: 'Múltiplas Partes',
  SISTEMAS_E_APARELHOS: 'Sistemas e Aparelhos',
}

export function formatarGrupoAnatomico(grupo: string | null | undefined): string {
  if (!grupo) return '—'
  if (GRUPOS_ANATOMICOS[grupo]) return GRUPOS_ANATOMICOS[grupo]
  return grupo
    .toLowerCase()
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
}

/** Formata YYYY-MM-DDTHH:mm(:ss) para DD/MM/YYYY HH:mm sem deslocamento de fuso. */
export function formatarDataHoraBr(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [dataParte, horaParte = ''] = iso.split('T')
  const [ano, mes, dia] = dataParte.split('-')
  if (!ano || !mes || !dia) return iso
  const hhmm = horaParte.slice(0, 5)
  return hhmm ? `${dia}/${mes}/${ano} ${hhmm}` : `${dia}/${mes}/${ano}`
}

/** Retorna a data/hora local atual no formato YYYY-MM-DDTHH:mm (para inputs datetime-local). */
export function agoraDatetimeLocal(): string {
  const d = new Date()
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  const hora = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${ano}-${mes}-${dia}T${hora}:${min}`
}

/** Garante o formato ISO local YYYY-MM-DDTHH:mm:ss esperado pelo backend Spring Boot. */
export function normalizarDataHoraIso(valor: string): string {
  const limpo = valor.trim()
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(limpo)) {
    return `${limpo}:00`
  }
  return limpo.slice(0, 19)
}
