import type { Afastamento, Colaborador, StatusColaborador } from '../types/api'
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

const MAPA_TURNOS: Record<string, string> = {
  T1: '1º Turno',
  '1': '1º Turno',
  '1º TURNO': '1º Turno',
  '1O TURNO': '1º Turno',
  'TURNO 1': '1º Turno',
  T2: '2º Turno',
  '2': '2º Turno',
  '2º TURNO': '2º Turno',
  '2O TURNO': '2º Turno',
  'TURNO 2': '2º Turno',
  T3: '3º Turno',
  '3': '3º Turno',
  '3º TURNO': '3º Turno',
  '3O TURNO': '3º Turno',
  'TURNO 3': '3º Turno',
  ADM: 'Administrativo',
  ADMINISTRATIVO: 'Administrativo',
}

/** Padroniza a exibição de turno em todo o sistema ("1º Turno", "2º Turno", "3º Turno", "Administrativo"). */
export function formatarTurno(turno: string | null | undefined): string {
  if (!turno || !turno.trim()) return '—'
  const limpo = turno.trim()
  const chave = limpo.toUpperCase()
  return MAPA_TURNOS[chave] ?? limpo
}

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

export type SituacaoAfastamento = 'VIGENTE' | 'ENCERRADO' | 'PROGRAMADO'

/** Avalia se um afastamento está vigente hoje, já encerrado ou programado. */
export function avaliarSituacaoAfastamento(
  afastamento: Pick<Afastamento, 'dataInicio' | 'dataFim'>,
  hoje: string = hojeIso()
): SituacaoAfastamento {
  const inicio = (afastamento.dataInicio ?? '').slice(0, 10)
  const fim = (afastamento.dataFim ?? '').slice(0, 10)
  if (inicio && fim && inicio <= hoje && hoje <= fim) return 'VIGENTE'
  if (fim && fim < hoje) return 'ENCERRADO'
  return 'PROGRAMADO'
}

/**
 * Deriva o status exibido do colaborador a partir dos afastamentos cadastrados:
 * - Mantém TERMINATED / PRE_ADMISSION / UNFIT_ADMISSION inalterados.
 * - Se há afastamento vigente (dataInicio <= hoje <= dataFim) -> 'ON_LEAVE' (Afastado).
 * - Se não há afastamento vigente e existe histórico já encerrado (dataFim < hoje) -> 'ACTIVE' (Ativo),
 *   mesmo que o status gravado no backend ainda diga 'ON_LEAVE'.
 */
export function derivarStatusColaborador(
  colaborador: Pick<Colaborador, 'id' | 'status'>,
  afastamentos: ReadonlyArray<Pick<Afastamento, 'colaboradorId' | 'dataInicio' | 'dataFim'>>,
  hoje: string = hojeIso()
): StatusColaborador {
  if (
    colaborador.status === 'TERMINATED' ||
    colaborador.status === 'PRE_ADMISSION' ||
    colaborador.status === 'UNFIT_ADMISSION'
  ) {
    return colaborador.status
  }

  const doColaborador = afastamentos.filter((a) => a.colaboradorId === colaborador.id)
  if (doColaborador.some((a) => avaliarSituacaoAfastamento(a, hoje) === 'VIGENTE')) {
    return 'ON_LEAVE'
  }

  if (colaborador.status === 'ON_LEAVE' && doColaborador.length > 0) {
    return 'ACTIVE'
  }

  return colaborador.status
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
