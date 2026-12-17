import type { CategoriaKaizen, StatusKaizen } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'

export const CATEGORIA_KAIZEN_LABEL: Record<CategoriaKaizen, string> = {
  ERGONOMICS: 'Ergonomia',
  MACHINE_GUARDING: 'Proteção de Máquinas',
  CHEMICAL: 'Químico',
  LAYOUT: 'Layout',
}

export const CATEGORIA_KAIZEN_TOM: Record<CategoriaKaizen, TomSemantico> = {
  ERGONOMICS: 'info',
  MACHINE_GUARDING: 'alerta',
  CHEMICAL: 'perigo',
  LAYOUT: 'neutro',
}

export const CATEGORIAS_KAIZEN_OPCOES: ReadonlyArray<{ valor: CategoriaKaizen; rotulo: string }> = [
  { valor: 'ERGONOMICS', rotulo: 'Ergonomia' },
  { valor: 'MACHINE_GUARDING', rotulo: 'Proteção de Máquinas' },
  { valor: 'CHEMICAL', rotulo: 'Químico' },
  { valor: 'LAYOUT', rotulo: 'Layout' },
]

export const STATUS_KAIZEN_LABEL: Record<StatusKaizen, string> = {
  PENDING_REVIEW: 'Em Análise',
  APPROVED: 'Aprovado',
  IMPLEMENTED: 'Implantado',
  REJECTED: 'Rejeitado',
}

export const STATUS_KAIZEN_TOM: Record<StatusKaizen, TomSemantico> = {
  PENDING_REVIEW: 'alerta',
  APPROVED: 'info',
  IMPLEMENTED: 'sucesso',
  REJECTED: 'perigo',
}

export const STATUS_KAIZEN_OPCOES: ReadonlyArray<{ valor: StatusKaizen; rotulo: string }> = [
  { valor: 'PENDING_REVIEW', rotulo: 'Em Análise' },
  { valor: 'APPROVED', rotulo: 'Aprovado' },
  { valor: 'IMPLEMENTED', rotulo: 'Implantado' },
  { valor: 'REJECTED', rotulo: 'Rejeitado' },
]
