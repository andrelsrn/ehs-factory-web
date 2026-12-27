import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import { useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarX,
  ChevronDown,
  Clock,
  FileHeart,
  HardHat,
  RefreshCw,
  Stethoscope,
} from 'lucide-react'
import {
  getAcidentes,
  getAfastamentos,
  getConsultas,
  getEntregasEpiVencendo,
  getProntuario,
} from '../../services/api'
import type {
  Acidente,
  Afastamento,
  ConsultaOcupacional,
  EntregaEpi,
  ProntuarioCompleto,
} from '../../services/api'
import { podeAcessarRota, useAuth } from '../../contexts/auth'
import { Skeleton } from '../ui/Skeleton'
import {
  GRAVIDADE_ACIDENTE_LABEL,
  TIPO_ACIDENTE_LABEL,
  formatarDataHoraBr,
} from '../../utils/acidentes'
import { formatarDataBr } from '../../utils/colaboradores'
import { MOTIVO_ENTREGA_LABEL } from '../../utils/epis'
import { formatarDias, formatarNumero } from '../../utils/format'
import {
  ESPECIALIDADE_MEDICA_LABEL,
  RESULTADO_ASO_LABEL,
  RESULTADO_TRIAGEM_LABEL,
  STATUS_CONSULTA_LABEL,
  TIPO_CONSULTA_LABEL,
  TIPO_ENTRADA_PRONTUARIO_LABEL,
  formatarValorEstruturado,
  isConsultaVencida,
  rotuloCampoEstruturado,
} from '../../utils/saude'

export type TipoEventoTimeline = 'ACIDENTE' | 'AFASTAMENTO' | 'CONSULTA' | 'EPI' | 'PRONTUARIO'
export type FiltroGrupoTimeline = 'TUDO' | 'SEGURANCA' | 'SAUDE'

interface CampoDetalhe {
  rotulo: string
  valor: string
}

export interface EventoTimeline {
  id: string
  dataIso: string
  dataBr: string
  tipo: TipoEventoTimeline
  grupo: 'SEGURANCA' | 'SAUDE'
  titulo: string
  detalhe: string
  corBg: string
  corBorda: string
  icone: ComponentType<{ className?: string }>
  linkDetalhe?: string
  rotuloLink?: string
  camposExpandidos: CampoDetalhe[]
}

interface TimelineColaboradorProps {
  colaboradorId: string
  /** Opcional: reaproveita prontuário já carregado pela página do Prontuário Digital. */
  prontuarioExterno?: ProntuarioCompleto | null
  /** Chamado antes de navegar para outra rota (ex.: fechar o drawer). */
  onNavegar?: () => void
  /** Opcional: informa o total de eventos consolidados para badges externos. */
  onTotalEventosChange?: (total: number) => void
}

function tituloAcidente(a: Acidente): string {
  if (a.tipoAcidente === 'NEAR_MISS') return 'Quase-acidente'
  if (a.gravidade === 'FATAL') return 'Acidente fatal'
  if (a.gravidade === 'WITH_LEAVE') return 'Acidente com afastamento'
  return 'Acidente sem afastamento'
}

function mapearAcidente(a: Acidente): EventoTimeline {
  const partesDetalhe = [
    a.nomeSetorOcorrencia,
    a.parteCorpoAtingida,
    a.numeroCat ? `CAT ${a.numeroCat}` : null,
  ].filter(Boolean)

  const campos: CampoDetalhe[] = [
    { rotulo: 'Protocolo', valor: a.numeroProtocolo },
    { rotulo: 'Tipo', valor: TIPO_ACIDENTE_LABEL[a.tipoAcidente] ?? a.tipoAcidente },
    { rotulo: 'Gravidade', valor: GRAVIDADE_ACIDENTE_LABEL[a.gravidade] ?? a.gravidade },
    { rotulo: 'Setor', valor: a.nomeSetorOcorrencia },
  ]
  if (a.parteCorpoAtingida) campos.push({ rotulo: 'Parte do corpo', valor: a.parteCorpoAtingida })
  if (a.numeroCat) campos.push({ rotulo: 'CAT', valor: a.numeroCat })
  if (a.descricao) campos.push({ rotulo: 'Descrição', valor: a.descricao })

  return {
    id: `acidente-${a.id}`,
    dataIso: a.dataHoraOcorrencia ?? '',
    dataBr: formatarDataBr(a.dataHoraOcorrencia),
    tipo: 'ACIDENTE',
    grupo: 'SEGURANCA',
    titulo: tituloAcidente(a),
    detalhe: partesDetalhe.join(' · ') || TIPO_ACIDENTE_LABEL[a.tipoAcidente],
    corBg: 'bg-[#EF4444]',
    corBorda: 'border-[#EF4444]/30',
    icone: AlertTriangle,
    linkDetalhe: '/acidentes',
    rotuloLink: 'Ver em Acidentes',
    camposExpandidos: campos,
  }
}

function mapearAfastamento(af: Afastamento): EventoTimeline {
  const dias = formatarDias(af.totalDias)
  const titulo = af.encaminhamentoInss ? `Afastamento INSS ${dias}` : `Afastamento médico ${dias}`
  const periodo = `${formatarDataBr(af.dataInicio)} a ${formatarDataBr(af.dataFim)}`

  // LGPD: CID nunca aparece na timeline
  const campos: CampoDetalhe[] = [
    { rotulo: 'Período', valor: periodo },
    { rotulo: 'Duração', valor: dias },
    { rotulo: 'Setor', valor: af.setorColaborador },
    { rotulo: 'INSS (> 15 dias)', valor: af.encaminhamentoInss ? 'Encaminhado ao INSS' : 'Não requerido' },
  ]

  return {
    id: `afastamento-${af.id}`,
    dataIso: af.dataInicio ?? '',
    dataBr: formatarDataBr(af.dataInicio),
    tipo: 'AFASTAMENTO',
    grupo: 'SAUDE',
    titulo,
    detalhe: `${periodo} · ${af.setorColaborador}`,
    corBg: 'bg-[#F59E0B]',
    corBorda: 'border-[#F59E0B]/30',
    icone: CalendarX,
    linkDetalhe: '/saude?aba=AFASTAMENTOS',
    rotuloLink: 'Ver em Afastamentos',
    camposExpandidos: campos,
  }
}

function mapearConsulta(c: ConsultaOcupacional): EventoTimeline {
  const tipoLabel = TIPO_CONSULTA_LABEL[c.tipoConsulta] ?? c.tipoConsulta
  const resultadoLabel = c.resultadoAso ? RESULTADO_ASO_LABEL[c.resultadoAso] : null
  const titulo = resultadoLabel ? `${tipoLabel}: ${resultadoLabel}` : tipoLabel
  const statusLabel = isConsultaVencida(c)
    ? 'Vencida'
    : (STATUS_CONSULTA_LABEL[c.status] ?? c.status)

  const partesDetalhe = [statusLabel, c.nomeMedico].filter(Boolean)

  const campos: CampoDetalhe[] = [
    { rotulo: 'Tipo', valor: tipoLabel },
    { rotulo: 'Data / Hora', valor: formatarDataHoraBr(c.agendadaPara) },
    { rotulo: 'Status', valor: statusLabel },
  ]
  if (c.nomeMedico) campos.push({ rotulo: 'Profissional', valor: c.nomeMedico })
  if (resultadoLabel) campos.push({ rotulo: 'Resultado ASO', valor: resultadoLabel })

  return {
    id: `consulta-${c.id}`,
    dataIso: c.agendadaPara ?? '',
    dataBr: formatarDataBr(c.agendadaPara),
    tipo: 'CONSULTA',
    grupo: 'SAUDE',
    titulo,
    detalhe: partesDetalhe.join(' · '),
    corBg: 'bg-[#10B981]',
    corBorda: 'border-[#10B981]/30',
    icone: Stethoscope,
    linkDetalhe: '/saude?aba=CONSULTAS',
    rotuloLink: 'Ver em Consultas & ASOs',
    camposExpandidos: campos,
  }
}

function mapearEntregaEpi(e: EntregaEpi): EventoTimeline {
  const motivo = MOTIVO_ENTREGA_LABEL[e.motivoEntrega] ?? e.motivoEntrega
  const campos: CampoDetalhe[] = [
    { rotulo: 'Equipamento', valor: e.nomeEpi },
    { rotulo: 'Nº do CA', valor: e.numeroCa },
    { rotulo: 'Quantidade', valor: `${formatarNumero(e.quantidade)} un.` },
    { rotulo: 'Motivo', valor: motivo },
    { rotulo: 'Troca prevista', valor: formatarDataBr(e.dataPrevistaTroca) },
  ]

  return {
    id: `epi-${e.id}`,
    dataIso: e.dataEntrega ?? e.dataPrevistaTroca ?? '',
    dataBr: formatarDataBr(e.dataEntrega ?? e.dataPrevistaTroca),
    tipo: 'EPI',
    grupo: 'SEGURANCA',
    titulo: `Entrega de EPI: ${e.nomeEpi}`,
    detalhe: `CA ${e.numeroCa} · ${motivo} · Troca prevista ${formatarDataBr(e.dataPrevistaTroca)}`,
    corBg: 'bg-[#38BDF8]',
    corBorda: 'border-[#38BDF8]/30',
    icone: HardHat,
    linkDetalhe: '/epis',
    rotuloLink: 'Ver em Controle de EPIs',
    camposExpandidos: campos,
  }
}

function mapearEntradasProntuario(prontuario: ProntuarioCompleto | null): EventoTimeline[] {
  if (!prontuario?.entradas) return []

  return prontuario.entradas.map((entrada) => {
    const dataIso = entrada.criadoEm ?? entrada.registradoEm ?? entrada.dataHora ?? ''
    const espLabel = ESPECIALIDADE_MEDICA_LABEL[entrada.especialidade] ?? entrada.especialidade
    const triagemLabel = entrada.resultadoTriagem
      ? RESULTADO_TRIAGEM_LABEL[entrada.resultadoTriagem]
      : null
    const nomeProf = entrada.nomeProfissional ?? entrada.nomeMedico ?? null

    // Usa tipoExame traduzido quando presente (ex.: "Retorno pós-acidente"), senão o tipo da entrada
    const tipoExameBruto = entrada.dadosEstruturados?.tipoExame
    const titulo =
      typeof tipoExameBruto === 'string' && tipoExameBruto.trim()
        ? formatarValorEstruturado(tipoExameBruto)
        : (TIPO_ENTRADA_PRONTUARIO_LABEL[entrada.tipoEntrada] ?? entrada.tipoEntrada)

    const partesDetalhe = [espLabel, triagemLabel, nomeProf].filter(Boolean)

    // Filtra campos de dados estruturados excluindo qualquer referência a CID/sigilo (LGPD)
    const campos: CampoDetalhe[] = [
      { rotulo: 'Especialidade', valor: espLabel },
      { rotulo: 'Tipo de registro', valor: TIPO_ENTRADA_PRONTUARIO_LABEL[entrada.tipoEntrada] ?? entrada.tipoEntrada },
    ]
    if (triagemLabel) campos.push({ rotulo: 'Triagem', valor: triagemLabel })
    if (nomeProf) campos.push({ rotulo: 'Profissional', valor: nomeProf })

    for (const [chave, valor] of Object.entries(entrada.dadosEstruturados ?? {})) {
      if (/cid/i.test(chave)) continue
      if (valor === null || valor === undefined || String(valor).trim() === '') continue
      if (typeof valor === 'string' && valor.trim().toUpperCase() === 'RESTRITO_LGPD') continue
      campos.push({
        rotulo: rotuloCampoEstruturado(chave),
        valor: formatarValorEstruturado(valor),
      })
    }

    return {
      id: `prontuario-${entrada.id}`,
      dataIso,
      dataBr: formatarDataBr(dataIso),
      tipo: 'PRONTUARIO',
      grupo: 'SAUDE',
      titulo,
      detalhe: partesDetalhe.join(' · '),
      corBg: 'bg-[#8B5CF6]',
      corBorda: 'border-[#8B5CF6]/30',
      icone: FileHeart,
      camposExpandidos: campos,
    }
  })
}

export function TimelineColaborador({
  colaboradorId,
  prontuarioExterno,
  onNavegar,
  onTotalEventosChange,
}: TimelineColaboradorProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const podeVerSaude = podeAcessarRota(user?.papel, '/saude')
  const [filtro, setFiltro] = useState<FiltroGrupoTimeline>('TUDO')
  const [expandidoId, setExpandidoId] = useState<string | null>(null)

  const [carregando, setCarregando] = useState(true)
  const [fontesComErro, setFontesComErro] = useState<string[]>([])
  const [acidentes, setAcidentes] = useState<Acidente[]>([])
  const [afastamentos, setAfastamentos] = useState<Afastamento[]>([])
  const [consultas, setConsultas] = useState<ConsultaOcupacional[]>([])
  const [entregasEpi, setEntregasEpi] = useState<EntregaEpi[]>([])
  const [prontuarioLocal, setProntuarioLocal] = useState<ProntuarioCompleto | null>(null)

  const usarProntuarioExterno = prontuarioExterno !== undefined

  const carregarFontes = useCallback(
    async (forcar = false) => {
      if (!colaboradorId) return
      setCarregando(true)
      setFontesComErro([])

      const deveBuscarProntuario = !usarProntuarioExterno && podeVerSaude
      const [resAcidentes, resAfastamentos, resConsultas, resEpis, resProntuario] =
        await Promise.allSettled([
          getAcidentes(forcar),
          getAfastamentos(forcar),
          getConsultas(forcar),
          getEntregasEpiVencendo(365, forcar),
          usarProntuarioExterno
            ? Promise.resolve(prontuarioExterno ?? null)
            : deveBuscarProntuario
              ? getProntuario(colaboradorId, { exibirSigilo: false })
              : Promise.resolve(null),
        ])

      const isForbidden = (motivo: unknown) =>
        isAxiosError(motivo) && motivo.response?.status === 403

      const falhas: string[] = []

      if (resAcidentes.status === 'fulfilled') {
        setAcidentes(resAcidentes.value.filter((a) => a.colaboradorId === colaboradorId))
      } else if (!isForbidden(resAcidentes.reason)) {
        falhas.push('Acidentes')
      }

      if (resAfastamentos.status === 'fulfilled') {
        setAfastamentos(resAfastamentos.value.filter((a) => a.colaboradorId === colaboradorId))
      } else if (!isForbidden(resAfastamentos.reason)) {
        falhas.push('Afastamentos')
      }

      if (resConsultas.status === 'fulfilled') {
        setConsultas(resConsultas.value.filter((c) => c.colaboradorId === colaboradorId))
      } else if (!isForbidden(resConsultas.reason)) {
        falhas.push('Consultas / ASOs')
      }

      if (resEpis.status === 'fulfilled') {
        setEntregasEpi(resEpis.value.filter((e) => e.colaboradorId === colaboradorId))
      } else if (!isForbidden(resEpis.reason)) {
        falhas.push('Entregas de EPI')
      }

      if (deveBuscarProntuario) {
        if (resProntuario.status === 'fulfilled') {
          setProntuarioLocal(resProntuario.value)
        } else if (!isForbidden(resProntuario.reason)) {
          falhas.push('Prontuário')
        }
      } else if (!usarProntuarioExterno) {
        setProntuarioLocal(null)
      }

      setFontesComErro(falhas)
      setCarregando(false)
    },
    [colaboradorId, usarProntuarioExterno, prontuarioExterno, podeVerSaude]
  )

  useEffect(() => {
    void carregarFontes(false)
  }, [carregarFontes])

  const prontuarioAtivo = usarProntuarioExterno ? (prontuarioExterno ?? null) : prontuarioLocal

  const todosEventos = useMemo(() => {
    const lista: EventoTimeline[] = [
      ...acidentes.map(mapearAcidente),
      ...afastamentos.map(mapearAfastamento),
      ...consultas.map(mapearConsulta),
      ...entregasEpi.map(mapearEntregaEpi),
      ...mapearEntradasProntuario(prontuarioAtivo),
    ]
    return lista.sort((a, b) => (b.dataIso || '').localeCompare(a.dataIso || ''))
  }, [acidentes, afastamentos, consultas, entregasEpi, prontuarioAtivo])

  useEffect(() => {
    onTotalEventosChange?.(todosEventos.length)
  }, [todosEventos.length, onTotalEventosChange])

  const contadores = useMemo(() => {
    let seguranca = 0
    let saude = 0
    for (const ev of todosEventos) {
      if (ev.grupo === 'SEGURANCA') seguranca += 1
      else saude += 1
    }
    return { tudo: todosEventos.length, seguranca, saude }
  }, [todosEventos])

  const eventosFiltrados = useMemo(() => {
    if (filtro === 'TUDO') return todosEventos
    return todosEventos.filter((ev) => ev.grupo === filtro)
  }, [todosEventos, filtro])

  const irParaRota = (rota: string) => {
    onNavegar?.()
    navigate(rota)
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {/* Barra de filtros: Tudo | Segurança | Saúde */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Filtrar eventos da timeline"
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-line bg-subcard p-1"
        >
          {(
            [
              { id: 'TUDO', rotulo: 'Tudo', qtd: contadores.tudo },
              { id: 'SEGURANCA', rotulo: 'Segurança', qtd: contadores.seguranca },
              { id: 'SAUDE', rotulo: 'Saúde', qtd: contadores.saude },
            ] as const
          ).map((op) => {
            const ativo = filtro === op.id
            return (
              <button
                key={op.id}
                type="button"
                role="tab"
                aria-selected={ativo}
                onClick={() => setFiltro(op.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  ativo ? 'bg-anchor text-anchor-text shadow-xs' : 'text-body hover:text-main'
                }`}
              >
                <span>{op.rotulo}</span>
                {carregando ? (
                  <Skeleton className="h-3.5 w-5 rounded-full" />
                ) : (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      ativo ? 'bg-white/20 text-anchor-text' : 'bg-card text-muted'
                    }`}
                  >
                    {formatarNumero(op.qtd)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Aviso parcial caso alguma fonte tenha falhado */}
      {fontesComErro.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warn/30 bg-warn-bg px-3.5 py-2.5 text-xs font-medium text-warn"
        >
          <span>Não foi possível carregar: {fontesComErro.join(', ')}.</span>
          <button
            type="button"
            onClick={() => void carregarFontes(true)}
            className="btn-action group inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-[11px] font-semibold text-main shadow-xs"
          >
            <RefreshCw className="h-3 w-3 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Skeleton somente da timeline */}
      {carregando && (
        <div className="space-y-3 py-1">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="hidden h-4 w-20 shrink-0 sm:block" />
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2 rounded-2xl border border-line bg-subcard/60 p-3.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Estado vazio */}
      {!carregando && eventosFiltrados.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-subcard/40 px-4 py-10 text-center text-muted">
          <Clock className="h-8 w-8 opacity-45" />
          <p className="text-sm font-medium text-main">
            {filtro === 'TUDO'
              ? 'Nenhum evento registrado para este colaborador ainda.'
              : 'Nenhum evento encontrado neste filtro.'}
          </p>
          {filtro !== 'TUDO' && (
            <button
              type="button"
              onClick={() => setFiltro('TUDO')}
              className="btn-action mt-1 rounded-full border border-line bg-card px-4 py-1.5 text-xs font-semibold text-main"
            >
              Ver tudo
            </button>
          )}
        </div>
      )}

      {/* Linha do tempo cronológica */}
      {!carregando && eventosFiltrados.length > 0 && (
        <ol className="relative flex min-w-0 flex-col gap-3">
          {eventosFiltrados.map((evento, idx) => {
            const Icone = evento.icone
            const expandido = expandidoId === evento.id
            const ultimo = idx === eventosFiltrados.length - 1

            return (
              <li key={evento.id} className="relative flex min-w-0 items-stretch gap-3">
                {/* Data à esquerda em telas >= sm */}
                <div className="hidden w-[84px] shrink-0 pt-2 text-right text-xs font-semibold text-muted tabular-nums sm:block">
                  {evento.dataBr}
                </div>

                {/* Coluna da linha vertical + ponto com ícone */}
                <div className="relative flex shrink-0 flex-col items-center">
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-xs ${evento.corBg}`}
                  >
                    <Icone className="h-4 w-4" />
                  </span>
                  {!ultimo && <span aria-hidden="true" className="mt-1 w-0.5 flex-1 bg-line" />}
                </div>

                {/* Card do evento à direita */}
                <div className="min-w-0 flex-1 pb-1">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={expandido}
                    onClick={() => setExpandidoId(expandido ? null : evento.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setExpandidoId(expandido ? null : evento.id)
                      }
                    }}
                    className={`cursor-pointer rounded-2xl border bg-subcard/60 p-3.5 transition-all duration-150 hover:border-line-strong hover:bg-subcard ${
                      expandido ? evento.corBorda : 'border-line'
                    }`}
                  >
                    {/* Data acima do título no celular (< sm) */}
                    <p className="mb-1 text-[11px] font-semibold text-muted tabular-nums sm:hidden">
                      {evento.dataBr}
                    </p>

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-main">{evento.titulo}</p>
                        <p className="mt-0.5 text-xs text-body">{evento.detalhe}</p>
                      </div>
                      <ChevronDown
                        className={`mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                          expandido ? 'rotate-180 text-main' : ''
                        }`}
                      />
                    </div>

                    {/* Detalhe expandido inline */}
                    {expandido && (
                      <div className="mt-3 space-y-2.5 border-t border-line pt-3">
                        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {evento.camposExpandidos.map((campo) => (
                            <div
                              key={`${evento.id}-${campo.rotulo}`}
                              className="rounded-xl border border-line bg-card px-3 py-2"
                            >
                              <dt className="text-[10.5px] font-medium uppercase tracking-wide text-muted">
                                {campo.rotulo}
                              </dt>
                              <dd className="mt-0.5 break-words text-xs font-semibold text-main">
                                {campo.valor}
                              </dd>
                            </div>
                          ))}
                        </dl>

                        {evento.linkDetalhe && podeAcessarRota(user?.papel, evento.linkDetalhe) && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                irParaRota(evento.linkDetalhe!)
                              }}
                              className="btn-table-action group inline-flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1 text-xs font-bold text-accent"
                            >
                              <span>{evento.rotuloLink ?? 'Abrir detalhe'}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
