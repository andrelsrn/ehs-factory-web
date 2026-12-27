import type {
  ConsultaOcupacional,
  EspecialidadeMedica,
  PrimitivoEstruturado,
  ResultadoAso,
  ResultadoTriagem,
  StatusConsulta,
  TipoConsulta,
  TipoEntradaProntuario,
  ValorDadoEstruturado,
} from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const ESPECIALIDADE_MEDICA_LABEL: Record<EspecialidadeMedica, string> = {
  OCCUPATIONAL_MEDICINE: 'Medicina do Trabalho',
  ORTHOPEDICS: 'Ortopedia',
  AUDIOLOGY: 'Fonoaudiologia / Audiologia',
  NURSING: 'Enfermagem do Trabalho',
  PSYCHOLOGY: 'Psicologia',
}

export const ESPECIALIDADE_MEDICA_TOM: Record<EspecialidadeMedica, TomSemantico> = {
  OCCUPATIONAL_MEDICINE: 'info',
  ORTHOPEDICS: 'alerta',
  AUDIOLOGY: 'neutro',
  NURSING: 'sucesso',
  PSYCHOLOGY: 'info',
}

export const ESPECIALIDADES_OPCOES: ReadonlyArray<{ valor: EspecialidadeMedica; rotulo: string }> = [
  { valor: 'OCCUPATIONAL_MEDICINE', rotulo: 'Medicina do Trabalho' },
  { valor: 'ORTHOPEDICS', rotulo: 'Ortopedia' },
  { valor: 'AUDIOLOGY', rotulo: 'Fonoaudiologia / Audiologia' },
  { valor: 'NURSING', rotulo: 'Enfermagem do Trabalho' },
  { valor: 'PSYCHOLOGY', rotulo: 'Psicologia' },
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

export const TIPO_ENTRADA_PRONTUARIO_LABEL: Record<TipoEntradaProntuario, string> = {
  ASO_EXAM: 'Exame Clínico / ASO',
  AUDIOMETRY: 'Audiometria Ocupacional',
  PSYCHOLOGICAL_EVAL: 'Avaliação Psicológica',
  EVOLUTION: 'Evolução Clínica',
}

export const RESULTADO_TRIAGEM_LABEL: Record<ResultadoTriagem, string> = {
  APPROVED: 'Aprovado',
  RESTRICTED: 'Apto c/ Restrição',
  FAILED: 'Não Passou / Alterado',
  RETEST: 'Reavaliar',
}

export const RESULTADO_TRIAGEM_TOM: Record<ResultadoTriagem, TomSemantico> = {
  APPROVED: 'sucesso',
  RESTRICTED: 'alerta',
  FAILED: 'perigo',
  RETEST: 'info',
}

export const RESULTADOS_TRIAGEM_OPCOES: ReadonlyArray<{ valor: ResultadoTriagem; rotulo: string }> = [
  { valor: 'APPROVED', rotulo: 'Aprovado' },
  { valor: 'RESTRICTED', rotulo: 'Apto c/ Restrição' },
  { valor: 'FAILED', rotulo: 'Não Passou / Alterado' },
  { valor: 'RETEST', rotulo: 'Reavaliar' },
]

export const TIPOS_SANGUINEOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const

const ROTULOS_DADOS: Record<string, string> = {
  pressaoArterial: 'Pressão Arterial',
  frequenciaCardiaca: 'Freq. Cardíaca (bpm)',
  pesoKg: 'Peso (kg)',
  alturaCm: 'Altura (cm)',
  anamneseOcupacional: 'Anamnese Ocupacional',
  examesComplementares: 'Exames Complementares',
  restricoesLaborais: 'Restrições Laborais',
  tipoExame: 'Tipo de Exame',
  repousoAcusticoHoras: 'Repouso Acústico (h)',
  orelhaDireita: 'Orelha Direita',
  orelhaEsquerda: 'Orelha Esquerda',
  recomendacao: 'Recomendação',
  motivoAvaliacao: 'Motivo da Avaliação',
  aptoFuncaoCritica: 'Apto Função Crítica',
  recomendacaoAcompanhamento: 'Acompanhamento',
  status: 'Status',
  observacao: 'Obs.',
}

const VALORES_TRADUZIDOS: Record<string, string> = {
  ADMISSIONAL: 'Admissional',
  PERIODICO: 'Periódico',
  RETORNO: 'Retorno ao trabalho',
  RETORNO_TRABALHO: 'Retorno ao trabalho',
  RETORNO_POS_ACIDENTE: 'Retorno pós-acidente',
  MUDANCA_FUNCAO: 'Mudança de função',
  DEMISSIONAL: 'Demissional',
  AVALIACAO_PSICOSSOCIAL: 'Avaliação psicossocial',
  RESTRITO_LGPD: 'Restrito (LGPD)',
  NORMAL: 'Normal',
  ALTERADO: 'Alterado',
  ALTERADO_LEVE: 'Alteração leve',
  ALTERADO_MODERADO: 'Alteração moderada',
  ALTERADO_SEVERO: 'Alteração severa',
  APTO: 'Apto',
  INAPTO: 'Inapto',
  APTO_COM_RESTRICOES: 'Apto com restrições',
}

export function rotuloCampoEstruturado(chave: string): string {
  if (ROTULOS_DADOS[chave]) return ROTULOS_DADOS[chave]
  const texto = chave.replace(/([A-Z])/g, ' $1').trim()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function formatarPrimitivo(v: PrimitivoEstruturado): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não'
  if (typeof v === 'string') {
    const chave = v.trim().toUpperCase()
    if (VALORES_TRADUZIDOS[chave]) return VALORES_TRADUZIDOS[chave]
    // Fallback para qualquer enum em UPPER_SNAKE_CASE não mapeado
    if (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(v.trim())) {
      const frase = v.trim().toLowerCase().replace(/_/g, ' ')
      return frase.charAt(0).toUpperCase() + frase.slice(1)
    }
  }
  return String(v)
}

export function formatarValorEstruturado(valor: ValorDadoEstruturado): string {
  if (valor === null || valor === undefined) return '—'
  if (typeof valor !== 'object') return formatarPrimitivo(valor)
  const partes = Object.entries(valor)
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => `${rotuloCampoEstruturado(k)}: ${formatarPrimitivo(v)}`)
  return partes.length > 0 ? partes.join(' · ') : '—'
}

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

/** Verifica se uma consulta ainda agendada (`SCHEDULED`) já ultrapassou a data/hora atual. */
export function isConsultaVencida(
  consulta: Pick<ConsultaOcupacional, 'status' | 'agendadaPara'>,
  referencia: Date = new Date()
): boolean {
  if (consulta.status !== 'SCHEDULED' || !consulta.agendadaPara) return false
  const timestamp = new Date(consulta.agendadaPara).getTime()
  if (Number.isNaN(timestamp)) return false
  return timestamp < referencia.getTime()
}

/** Calcula total de dias inclusivos entre duas datas YYYY-MM-DD. */
export function calcularDiasAfastamento(dataInicio: string, dataFim: string): number | null {
  if (!dataInicio || !dataFim || dataFim < dataInicio) return null
  const [a1, m1, d1] = dataInicio.split('-').map(Number)
  const [a2, m2, d2] = dataFim.split('-').map(Number)
  if (!a1 || !m1 || !d1 || !a2 || !m2 || !d2) return null
  const inicioUtc = Date.UTC(a1, m1 - 1, d1)
  const fimUtc = Date.UTC(a2, m2 - 1, d2)
  return Math.round((fimUtc - inicioUtc) / 86_400_000) + 1
}
