import type { Epi, MotivoEntregaEpi } from '../types/api'
import type { TomSemantico } from '../components/ui/Badge'
import { formatarDias } from './format'

export const MOTIVO_ENTREGA_LABEL: Record<MotivoEntregaEpi, string> = {
  ADMISSION: 'Admissão',
  PERIODIC_REPLACEMENT: 'Troca Periódica',
  DAMAGE: 'Dano / Desgaste',
  LOSS: 'Extravio / Perda',
}

export const MOTIVOS_ENTREGA_OPCOES: ReadonlyArray<{ valor: MotivoEntregaEpi; rotulo: string }> = [
  { valor: 'ADMISSION', rotulo: 'Admissão' },
  { valor: 'PERIODIC_REPLACEMENT', rotulo: 'Troca Periódica' },
  { valor: 'DAMAGE', rotulo: 'Dano / Desgaste' },
  { valor: 'LOSS', rotulo: 'Extravio / Perda' },
]

/** Calcula a diferença em dias inteiros entre hoje (data local) e uma data YYYY-MM-DD. */
export function diasAteData(dataIso: string | null | undefined): number | null {
  if (!dataIso) return null
  const [ano, mes, dia] = dataIso.slice(0, 10).split('-').map(Number)
  if (!ano || !mes || !dia) return null

  const agora = new Date()
  const hojeUtc = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const alvoUtc = Date.UTC(ano, mes - 1, dia)
  return Math.round((alvoUtc - hojeUtc) / 86_400_000)
}

export const MOTIVO_BLOQUEIO_CA_VENCIDO = 'Entrega bloqueada: CA vencido (NR-06)'

/** Verifica se a validade do CA é anterior à data local de hoje (ou sinalizada como vencida pela API). */
export function isCaVencido(epi: Pick<Epi, 'validadeCa' | 'caVencido'>): boolean {
  const dias = diasAteData(epi.validadeCa)
  return Boolean(epi.caVencido || (dias !== null && dias < 0))
}

export function avaliarValidadeCa(epi: Epi): { rotulo: string; tom: TomSemantico; vencidoOuProximo: boolean } {
  if (isCaVencido(epi)) {
    return { rotulo: 'CA Vencido', tom: 'perigo', vencidoOuProximo: true }
  }
  const dias = diasAteData(epi.validadeCa)
  if (dias !== null && dias <= 30) {
    return {
      rotulo: dias === 0 ? 'Vence hoje' : `Vence em ${formatarDias(dias)}`,
      tom: 'alerta',
      vencidoOuProximo: true,
    }
  }
  return { rotulo: 'CA Válido', tom: 'sucesso', vencidoOuProximo: false }
}

export function avaliarPrazoTroca(dataPrevistaTroca: string): { rotulo: string; tom: TomSemantico } {
  const dias = diasAteData(dataPrevistaTroca)
  if (dias === null) return { rotulo: '—', tom: 'neutro' }
  if (dias < 0) return { rotulo: `Atrasado há ${formatarDias(Math.abs(dias))}`, tom: 'perigo' }
  if (dias === 0) return { rotulo: 'Trocar hoje', tom: 'perigo' }
  return { rotulo: `Em ${formatarDias(dias)}`, tom: 'alerta' }
}
