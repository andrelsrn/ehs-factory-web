import type {
  EspecialidadeMedica,
  ResultadoAso,
  StatusConsulta,
  TipoConsulta,
} from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const ESPECIALIDADE_MEDICA_LABEL: Record<EspecialidadeMedica, string> = {
  OCCUPATIONAL_MEDICINE: 'Medicina do Trabalho',
  ORTHOPEDICS: 'Ortopedia',
  AUDIOLOGY: 'Fonoaudiologia / Audiologia',
  NURSING: 'Enfermagem do Trabalho',
}

export const ESPECIALIDADE_MEDICA_TOM: Record<EspecialidadeMedica, TomSemantico> = {
  OCCUPATIONAL_MEDICINE: 'info',
  ORTHOPEDICS: 'alerta',
  AUDIOLOGY: 'neutro',
  NURSING: 'sucesso',
}

export const ESPECIALIDADES_OPCOES: ReadonlyArray<{ valor: EspecialidadeMedica; rotulo: string }> = [
  { valor: 'OCCUPATIONAL_MEDICINE', rotulo: 'Medicina do Trabalho' },
  { valor: 'ORTHOPEDICS', rotulo: 'Ortopedia' },
  { valor: 'AUDIOLOGY', rotulo: 'Fonoaudiologia / Audiologia' },
  { valor: 'NURSING', rotulo: 'Enfermagem do Trabalho' },
]

export const TIPO_CONSULTA_LABEL: Record<TipoConsulta, string> = {
  ASO_ADMISSION: 'ASO Admissional',
  ASO_PERIODIC: 'ASO Periódico',
  ASO_RETURN: 'ASO Retorno ao Trabalho',
  ASO_DISMISSAL: 'ASO Demissional',
  SPECIALTY_CONSULT: 'Consulta Especializada',
}

export const TIPOS_CONSULTA_OPCOES: ReadonlyArray<{ valor: TipoConsulta; rotulo: string }> = [
  { valor: 'ASO_ADMISSION', rotulo: 'ASO Admissional' },
  { valor: 'ASO_PERIODIC', rotulo: 'ASO Periódico' },
  { valor: 'ASO_RETURN', rotulo: 'ASO Retorno ao Trabalho' },
  { valor: 'ASO_DISMISSAL', rotulo: 'ASO Demissional' },
  { valor: 'SPECIALTY_CONSULT', rotulo: 'Consulta Especializada' },
]

export const STATUS_CONSULTA_LABEL: Record<StatusConsulta, string> = {
  SCHEDULED: 'Agendada',
  COMPLETED: 'Concluída',
  CANCELED: 'Cancelada',
}

export const STATUS_CONSULTA_TOM: Record<StatusConsulta, TomSemantico> = {
  SCHEDULED: 'info',
  COMPLETED: 'sucesso',
  CANCELED: 'perigo',
}

export const RESULTADO_ASO_LABEL: Record<ResultadoAso, string> = {
  FIT: 'Apto',
  FIT_WITH_RESTRICTIONS: 'Apto c/ Restrições',
  UNFIT: 'Inapto',
}

export const RESULTADO_ASO_TOM: Record<ResultadoAso, TomSemantico> = {
  FIT: 'sucesso',
  FIT_WITH_RESTRICTIONS: 'alerta',
  UNFIT: 'perigo',
}

export const RESULTADOS_ASO_OPCOES: ReadonlyArray<{ valor: ResultadoAso; rotulo: string }> = [
  { valor: 'FIT', rotulo: 'Apto' },
  { valor: 'FIT_WITH_RESTRICTIONS', rotulo: 'Apto com Restrições' },
  { valor: 'UNFIT', rotulo: 'Inapto' },
]

/** Retorna uma sugestão padrão de data/hora futura (+1 hora) em YYYY-MM-DDTHH:mm. */
export function proximaHoraDatetimeLocal(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000)
  d.setMinutes(0, 0, 0)
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  const hora = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${ano}-${mes}-${dia}T${hora}:${min}`
}

/** Calcula total de dias inclusivos entre duas datas YYYY-MM-DD (ex.: 01/12 a 20/12 = 20 dias). */
export function calcularDiasAfastamento(dataInicio: string, dataFim: string): number | null {
  if (!dataInicio || !dataFim || dataFim < dataInicio) return null
  const [a1, m1, d1] = dataInicio.split('-').map(Number)
  const [a2, m2, d2] = dataFim.split('-').map(Number)
  if (!a1 || !m1 || !d1 || !a2 || !m2 || !d2) return null
  const inicioUtc = Date.UTC(a1, m1 - 1, d1)
  const fimUtc = Date.UTC(a2, m2 - 1, d2)
  return Math.round((fimUtc - inicioUtc) / 86_400_000) + 1
}
