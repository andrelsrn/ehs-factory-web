import type { StatusObservacao, TipoObservacao } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const CONDICOES_INSEGURAS: ReadonlyArray<string> = [
  'Piso escorregadio/óleo/água',
  'Falta de proteção de máquina',
  'Risco elétrico/fio desencapado',
  'Iluminação deficiente',
  'Vazamento químico/gás',
  'Falta de sinalização',
  'Empilhamento irregular',
  'Ferramenta danificada',
  'Falta de 5S',
  'Risco ergonômico',
  'Extintor/saída obstruída',
  'Outra condição insegura',
]

export const COMPORTAMENTOS_INSEGUROS: ReadonlyArray<string> = [
  'Sem uso de EPI',
  'Operar sem autorização',
  'Burlar dispositivo de segurança',
  'Uso de celular em área de risco',
  'Excesso de velocidade com empilhadeira',
  'Não respeitar faixa de pedestres',
  'Postura inadequada/peso excessivo',
  'Altura sem cinto',
  'Improviso de ferramenta',
  'Falta de atenção/brincadeira',
  'Não realizar LOTO',
  'Outro comportamento inseguro',
]

export const TIPO_OBSERVACAO_LABEL: Record<TipoObservacao, string> = {
  UNSAFE_CONDITION: 'Condição Insegura',
  UNSAFE_ACT: 'Comportamento Inseguro',
}

export const TIPO_OBSERVACAO_TOM: Record<TipoObservacao, TomSemantico> = {
  UNSAFE_CONDITION: 'alerta',
  UNSAFE_ACT: 'info',
}

export const STATUS_OBSERVACAO_LABEL: Record<StatusObservacao, string> = {
  OPEN: 'Aberta',
  IN_ACTION: 'Em Ação',
  RESOLVED: 'Resolvida',
  DISMISSED: 'Descartada',
}

export const STATUS_OBSERVACAO_TOM: Record<StatusObservacao, TomSemantico> = {
  OPEN: 'alerta',
  IN_ACTION: 'info',
  RESOLVED: 'sucesso',
  DISMISSED: 'neutro',
}

export const STATUS_OBSERVACAO_OPCOES: ReadonlyArray<{ valor: StatusObservacao; rotulo: string }> = [
  { valor: 'OPEN', rotulo: 'Aberta' },
  { valor: 'IN_ACTION', rotulo: 'Em Ação' },
  { valor: 'RESOLVED', rotulo: 'Resolvida' },
  { valor: 'DISMISSED', rotulo: 'Descartada' },
]
