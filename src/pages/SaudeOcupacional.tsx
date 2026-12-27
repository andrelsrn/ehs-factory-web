import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarClock,
  CalendarX,
  CheckCircle2,
  ClipboardCheck,
  ClockAlert,
  FileHeart,
  HeartPulse,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Stethoscope,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react'
import {
  cacheKeyAfastamentos,
  cacheKeyColaboradores,
  cacheKeyConsultas,
  cacheKeyEquipeMedica,
  getAfastamentos,
  getColaboradores,
  getConsultas,
  getEquipeMedica,
  getErrorMessage,
  peekCache,
} from '../services/api'
import type {
  Afastamento,
  Colaborador,
  ConsultaOcupacional,
  EspecialidadeMedica,
  MembroEquipeMedica,
  Page,
  StatusConsulta,
  TipoConsulta,
} from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, SeloFiltroAtivo } from '../components/ui/Card'
import { rolarParaSecao } from '../utils/scroll'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { TabelaResponsiva } from '../components/ui/TabelaResponsiva'
import { ModalAgendarConsulta } from '../components/saude/ModalAgendarConsulta'
import { ModalConcluirConsulta } from '../components/saude/ModalConcluirConsulta'
import { ModalNovoAfastamento } from '../components/saude/ModalNovoAfastamento'
import { ModalNovoCandidato } from '../components/saude/ModalNovoCandidato'
import { ModalNovoProfissional } from '../components/saude/ModalNovoProfissional'
import {
  ESPECIALIDADES_OPCOES,
  ESPECIALIDADE_MEDICA_LABEL,
  ESPECIALIDADE_MEDICA_TOM,
  RESULTADO_ASO_LABEL,
  RESULTADO_ASO_TOM,
  STATUS_CONSULTA_LABEL,
  STATUS_CONSULTA_TOM,
  TIPOS_CONSULTA_OPCOES,
  TIPO_CONSULTA_LABEL,
  isConsultaVencida,
} from '../utils/saude'
import { formatarDataHoraBr } from '../utils/acidentes'
import {
  STATUS_COLABORADOR_LABEL,
  STATUS_COLABORADOR_TOM,
  avaliarSituacaoAfastamento,
  formatarDataBr,
  formatarTurno,
} from '../utils/colaboradores'
import { formatarDias, formatarNumero, pluralizar } from '../utils/format'

type AbaSaude = 'CONSULTAS' | 'CANDIDATOS' | 'AFASTAMENTOS' | 'EQUIPE'
type FiltroStatusConsulta = '' | StatusConsulta | 'OVERDUE'

const ABAS_VALIDAS: ReadonlyArray<AbaSaude> = ['CONSULTAS', 'CANDIDATOS', 'AFASTAMENTOS', 'EQUIPE']
const STATUS_CONSULTA_FILTROS: ReadonlyArray<FiltroStatusConsulta> = [
  'SCHEDULED',
  'OVERDUE',
  'COMPLETED',
  'CANCELED',
]

export default function SaudeOcupacional() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const secaoConteudoRef = useRef<HTMLDivElement | null>(null)

  const [abaAtiva, setAbaAtiva] = useState<AbaSaude>(() => {
    const abaParam = (searchParams.get('aba') ?? '').toUpperCase()
    if (ABAS_VALIDAS.includes(abaParam as AbaSaude)) return abaParam as AbaSaude
    if (searchParams.get('inss') === 'true' || (searchParams.get('filtro') ?? '').toUpperCase() === 'INSS') {
      return 'AFASTAMENTOS'
    }
    return 'CONSULTAS'
  })

  // Estado: Equipe Médica
  const [equipe, setEquipe] = useState<MembroEquipeMedica[]>(
    () => peekCache<MembroEquipeMedica[]>(cacheKeyEquipeMedica()) ?? []
  )
  const [carregandoEquipe, setCarregandoEquipe] = useState<boolean>(
    () => peekCache<MembroEquipeMedica[]>(cacheKeyEquipeMedica()) === null
  )
  const [erroEquipe, setErroEquipe] = useState<string | null>(null)

  // Estado: Consultas & ASOs
  const [consultas, setConsultas] = useState<ConsultaOcupacional[]>(() => {
    const cached = peekCache<ConsultaOcupacional[]>(cacheKeyConsultas())
    return cached ? [...cached].sort((a, b) => (b.agendadaPara ?? '').localeCompare(a.agendadaPara ?? '')) : []
  })
  const [carregandoConsultas, setCarregandoConsultas] = useState<boolean>(
    () => peekCache<ConsultaOcupacional[]>(cacheKeyConsultas()) === null
  )
  const [erroConsultas, setErroConsultas] = useState<string | null>(null)

  // Estado: Colaboradores & Candidatos (PRE_ADMISSION / UNFIT_ADMISSION)
  const [colaboradores, setColaboradores] = useState<Colaborador[]>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 }))?.content ?? []
  )
  const [carregandoColab, setCarregandoColab] = useState<boolean>(
    () => peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 })) === null
  )
  const [erroColab, setErroColab] = useState<string | null>(null)

  // Estado: Afastamentos & LGPD
  const [visaoMedica, setVisaoMedica] = useState(false)
  const [afastamentos, setAfastamentos] = useState<Afastamento[]>(() => {
    const cached = peekCache<Afastamento[]>(cacheKeyAfastamentos(false))
    return cached ? [...cached].sort((a, b) => (b.dataInicio ?? '').localeCompare(a.dataInicio ?? '')) : []
  })
  const [carregandoAfastamentos, setCarregandoAfastamentos] = useState<boolean>(
    () => peekCache<Afastamento[]>(cacheKeyAfastamentos(false)) === null
  )
  const [erroAfastamentos, setErroAfastamentos] = useState<string | null>(null)

  // Filtros locais por aba (inicializados via query params)
  const [buscaConsultas, setBuscaConsultas] = useState('')
  const [tipoConsultaFiltro, setTipoConsultaFiltro] = useState<'' | TipoConsulta>('')
  const [statusConsultaFiltro, setStatusConsultaFiltro] = useState<FiltroStatusConsulta>(() => {
    const st = (searchParams.get('status') ?? '').toUpperCase()
    return STATUS_CONSULTA_FILTROS.includes(st as FiltroStatusConsulta) ? (st as FiltroStatusConsulta) : ''
  })

  const [buscaCandidatos, setBuscaCandidatos] = useState('')
  const [statusCandidatoFiltro, setStatusCandidatoFiltro] = useState<'' | 'PRE_ADMISSION' | 'UNFIT_ADMISSION'>('')

  const [buscaAfastamentos, setBuscaAfastamentos] = useState('')
  const [somenteInss, setSomenteInss] = useState<boolean>(() => {
    return searchParams.get('inss') === 'true' || (searchParams.get('filtro') ?? '').toUpperCase() === 'INSS'
  })

  const [buscaEquipe, setBuscaEquipe] = useState('')
  const [especialidadeFiltro, setEspecialidadeFiltro] = useState<'' | EspecialidadeMedica>('')

  // Modais e notificações
  const [modalAgendarAberto, setModalAgendarAberto] = useState(false)
  const [consultaConcluindo, setConsultaConcluindo] = useState<ConsultaOcupacional | null>(null)
  const [modalCandidatoAberto, setModalCandidatoAberto] = useState(false)
  const [modalAfastamentoAberto, setModalAfastamentoAberto] = useState(false)
  const [modalProfissionalAberto, setModalProfissionalAberto] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const carregarEquipe = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<MembroEquipeMedica[]>(cacheKeyEquipeMedica()) !== null
    if (!temCache) setCarregandoEquipe(true)
    setErroEquipe(null)
    try {
      setEquipe(await getEquipeMedica(forcar))
    } catch (e) {
      setErroEquipe(getErrorMessage(e))
    } finally {
      setCarregandoEquipe(false)
    }
  }, [])

  const carregarConsultas = useCallback(async (forcar = false) => {
    const temCache = !forcar && peekCache<ConsultaOcupacional[]>(cacheKeyConsultas()) !== null
    if (!temCache) setCarregandoConsultas(true)
    setErroConsultas(null)
    try {
      const lista = await getConsultas(forcar)
      const ordenada = [...lista].sort((a, b) => (b.agendadaPara ?? '').localeCompare(a.agendadaPara ?? ''))
      setConsultas(ordenada)
    } catch (e) {
      setErroConsultas(getErrorMessage(e))
    } finally {
      setCarregandoConsultas(false)
    }
  }, [])

  const carregarColaboradores = useCallback(async (forcar = false): Promise<Colaborador[]> => {
    const temCache =
      !forcar && peekCache<Page<Colaborador>>(cacheKeyColaboradores({ page: 0, size: 1000 })) !== null
    if (!temCache) setCarregandoColab(true)
    setErroColab(null)
    try {
      const pag = await getColaboradores({ page: 0, size: 1000 }, forcar)
      const lista = pag.content ?? []
      setColaboradores(lista)
      return lista
    } catch (e) {
      setErroColab(getErrorMessage(e))
      return []
    } finally {
      setCarregandoColab(false)
    }
  }, [])

  const carregarAfastamentos = useCallback(async (exibirCid: boolean, forcar = false) => {
    const temCache = !forcar && peekCache<Afastamento[]>(cacheKeyAfastamentos(exibirCid)) !== null
    if (!temCache) setCarregandoAfastamentos(true)
    setErroAfastamentos(null)
    try {
      const lista = await getAfastamentos(exibirCid, forcar)
      const ordenada = [...lista].sort((a, b) => (b.dataInicio ?? '').localeCompare(a.dataInicio ?? ''))
      setAfastamentos(ordenada)
    } catch (e) {
      setErroAfastamentos(getErrorMessage(e))
    } finally {
      setCarregandoAfastamentos(false)
    }
  }, [])

  useEffect(() => {
    void carregarEquipe()
    void carregarConsultas()
    void carregarColaboradores()
  }, [carregarEquipe, carregarConsultas, carregarColaboradores])

  useEffect(() => {
    void carregarAfastamentos(visaoMedica)
  }, [visaoMedica, carregarAfastamentos])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const mapaColaboradores = useMemo(() => {
    const m = new Map<string, Colaborador>()
    for (const c of colaboradores) m.set(c.id, c)
    return m
  }, [colaboradores])

  const mapaMedicos = useMemo(() => {
    const m = new Map<string, MembroEquipeMedica>()
    for (const med of equipe) m.set(med.id, med)
    return m
  }, [equipe])

  const obterNomeColaborador = useCallback(
    (c: ConsultaOcupacional) =>
      c.nomeColaborador ?? mapaColaboradores.get(c.colaboradorId)?.nomeCompleto ?? 'Colaborador',
    [mapaColaboradores]
  )

  const obterInfoMedico = useCallback(
    (c: ConsultaOcupacional) => {
      const medicoRef = mapaMedicos.get(c.medicoId)
      const nome = c.nomeMedico ?? medicoRef?.nomeCompleto ?? 'Profissional'
      const esp = c.especialidadeMedico ?? c.especialidade ?? medicoRef?.especialidade
      const espRotulo = esp ? ESPECIALIDADE_MEDICA_LABEL[esp] : null
      return { nome, espRotulo, registro: medicoRef?.registroConselho ?? null }
    },
    [mapaMedicos]
  )

  const candidatos = useMemo(
    () => colaboradores.filter((c) => c.status === 'PRE_ADMISSION' || c.status === 'UNFIT_ADMISSION'),
    [colaboradores]
  )

  const resumo = useMemo(() => {
    const agendadasFuturas = consultas.filter((c) => c.status === 'SCHEDULED' && !isConsultaVencida(c)).length
    const vencidas = consultas.filter((c) => isConsultaVencida(c)).length
    const concluidas = consultas.filter((c) => c.status === 'COMPLETED').length
    const aptos = consultas.filter(
      (c) => c.resultadoAso === 'FIT' || c.resultadoAso === 'FIT_WITH_RESTRICTIONS'
    ).length
    const preAdmissao = candidatos.filter((c) => c.status === 'PRE_ADMISSION').length
    const diasPerdidos = afastamentos.reduce((acc, a) => acc + (a.totalDias ?? 0), 0)
    const inss = afastamentos.filter((a) => a.encaminhamentoInss).length
    const equipeAtiva = equipe.filter((m) => m.ativo !== false).length
    return { agendadasFuturas, vencidas, concluidas, aptos, preAdmissao, diasPerdidos, inss, equipeAtiva }
  }, [consultas, candidatos, afastamentos, equipe])

  // Listas filtradas
  const consultasFiltradas = useMemo(() => {
    const termo = buscaConsultas.trim().toLowerCase()
    return consultas.filter((c) => {
      if (tipoConsultaFiltro && c.tipoConsulta !== tipoConsultaFiltro) return false
      if (statusConsultaFiltro === 'OVERDUE') {
        if (!isConsultaVencida(c)) return false
      } else if (statusConsultaFiltro === 'SCHEDULED') {
        if (c.status !== 'SCHEDULED' || isConsultaVencida(c)) return false
      } else if (statusConsultaFiltro && c.status !== statusConsultaFiltro) {
        return false
      }
      if (!termo) return true
      const nomeColab = obterNomeColaborador(c).toLowerCase()
      const { nome: nomeMed, espRotulo } = obterInfoMedico(c)
      return (
        nomeColab.includes(termo) ||
        nomeMed.toLowerCase().includes(termo) ||
        (espRotulo ?? '').toLowerCase().includes(termo)
      )
    })
  }, [consultas, buscaConsultas, tipoConsultaFiltro, statusConsultaFiltro, obterNomeColaborador, obterInfoMedico])

  const candidatosFiltrados = useMemo(() => {
    const termo = buscaCandidatos.trim().toLowerCase()
    return candidatos.filter((c) => {
      if (statusCandidatoFiltro && c.status !== statusCandidatoFiltro) return false
      if (!termo) return true
      return (
        c.nomeCompleto.toLowerCase().includes(termo) ||
        c.cargo.toLowerCase().includes(termo) ||
        c.nomeSetor.toLowerCase().includes(termo)
      )
    })
  }, [candidatos, buscaCandidatos, statusCandidatoFiltro])

  const afastamentosFiltrados = useMemo(() => {
    const termo = buscaAfastamentos.trim().toLowerCase()
    return afastamentos.filter((a) => {
      if (somenteInss && !a.encaminhamentoInss) return false
      if (!termo) return true
      return (
        a.nomeColaborador.toLowerCase().includes(termo) ||
        a.setorColaborador.toLowerCase().includes(termo) ||
        (a.codigoCid10 ?? '').toLowerCase().includes(termo)
      )
    })
  }, [afastamentos, buscaAfastamentos, somenteInss])

  const equipeFiltrada = useMemo(() => {
    const termo = buscaEquipe.trim().toLowerCase()
    return equipe.filter((m) => {
      if (especialidadeFiltro && m.especialidade !== especialidadeFiltro) return false
      if (!termo) return true
      return (
        m.nomeCompleto.toLowerCase().includes(termo) ||
        m.registroConselho.toLowerCase().includes(termo)
      )
    })
  }, [equipe, buscaEquipe, especialidadeFiltro])

  const aoConcluirConsulta = async (concluida: ConsultaOcupacional, tipoOriginal: TipoConsulta) => {
    const [, listaColabs] = await Promise.all([carregarConsultas(), carregarColaboradores()])

    if (tipoOriginal === 'ASO_ADMISSION') {
      const colabAtualizado = listaColabs.find((c) => c.id === concluida.colaboradorId)
      if (concluida.resultadoAso === 'UNFIT') {
        setToast(
          `ASO Admissional concluído como Inapto: candidato marcado como Inapto na admissão (sem geração de matrícula).`
        )
      } else {
        const infoMat = colabAtualizado?.matricula ? ` (${colabAtualizado.matricula})` : ''
        setToast(`ASO Admissional concluído: candidato efetivado com nova matrícula${infoMat}!`)
      }
      return
    }

    setToast(
      `Atendimento concluído (${concluida.resultadoAso ? RESULTADO_ASO_LABEL[concluida.resultadoAso] : 'ASO emitido'
      }).`
    )
  }

  const inputCls =
    'w-full rounded-xl border border-line bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const abas: ReadonlyArray<{ id: AbaSaude; rotulo: string; contador: number; carregando: boolean }> = [
    { id: 'CONSULTAS', rotulo: 'Consultas & ASOs', contador: consultas.length, carregando: carregandoConsultas },
    { id: 'CANDIDATOS', rotulo: 'Candidatos (ASO)', contador: candidatos.length, carregando: carregandoColab },
    { id: 'AFASTAMENTOS', rotulo: 'Afastamentos & INSS', contador: afastamentos.length, carregando: carregandoAfastamentos },
    { id: 'EQUIPE', rotulo: 'Equipe Médica', contador: equipe.length, carregando: carregandoEquipe },
  ]

  const cardAgendadasAtivo = abaAtiva === 'CONSULTAS' && statusConsultaFiltro === 'SCHEDULED'
  const cardVencidasAtivo = abaAtiva === 'CONSULTAS' && statusConsultaFiltro === 'OVERDUE'
  const cardCandidatosAtivo = abaAtiva === 'CANDIDATOS' && statusCandidatoFiltro === 'PRE_ADMISSION'
  const cardInssAtivo = abaAtiva === 'AFASTAMENTOS' && somenteInss
  const cardEquipeAtivo = abaAtiva === 'EQUIPE'

  const acionarCardConsultas = (alvo: 'SCHEDULED' | 'OVERDUE') => {
    const jaAtivo = abaAtiva === 'CONSULTAS' && statusConsultaFiltro === alvo
    const proximo: FiltroStatusConsulta = jaAtivo ? '' : alvo
    setAbaAtiva('CONSULTAS')
    setStatusConsultaFiltro(proximo)
    const params = new URLSearchParams()
    params.set('aba', 'CONSULTAS')
    if (proximo) params.set('status', proximo)
    setSearchParams(params, { replace: true })
    rolarParaSecao(secaoConteudoRef.current)
  }

  const acionarCardCandidatos = () => {
    const jaAtivo = cardCandidatosAtivo
    const proximo: '' | 'PRE_ADMISSION' = jaAtivo ? '' : 'PRE_ADMISSION'
    setAbaAtiva('CANDIDATOS')
    setStatusCandidatoFiltro(proximo)
    const params = new URLSearchParams()
    params.set('aba', 'CANDIDATOS')
    setSearchParams(params, { replace: true })
    rolarParaSecao(secaoConteudoRef.current)
  }

  const acionarCardAfastamentosInss = () => {
    const proximoInss = !(abaAtiva === 'AFASTAMENTOS' && somenteInss)
    setAbaAtiva('AFASTAMENTOS')
    setSomenteInss(proximoInss)
    const params = new URLSearchParams()
    params.set('aba', 'AFASTAMENTOS')
    if (proximoInss) params.set('inss', 'true')
    setSearchParams(params, { replace: true })
    rolarParaSecao(secaoConteudoRef.current)
  }

  const acionarCardEquipe = () => {
    setAbaAtiva('EQUIPE')
    const params = new URLSearchParams()
    params.set('aba', 'EQUIPE')
    setSearchParams(params, { replace: true })
    rolarParaSecao(secaoConteudoRef.current)
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            role="status"
            className="fixed top-4 right-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl border border-success/30 bg-card px-4 py-3 text-sm font-semibold text-main shadow-hover sm:top-5 sm:right-6 sm:left-auto sm:max-w-lg"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Fechar notificação"
              className="ml-2 text-muted hover:text-main"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Ação contextual da aba ativa */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-main sm:text-[28px]">Saúde Ocupacional</h1>
          <p className="mt-0.5 text-sm text-body">
            Gestão do PCMSO (NR-07), candidatos sem matrícula, prontuário multidisciplinar e controle LGPD
          </p>
        </div>

        {abaAtiva === 'CONSULTAS' && (
          <button
            type="button"
            onClick={() => setModalAgendarAberto(true)}
            className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Agendar Consulta
          </button>
        )}
        {abaAtiva === 'CANDIDATOS' && (
          <button
            type="button"
            onClick={() => setModalCandidatoAberto(true)}
            className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Novo Candidato (ASO)
          </button>
        )}
        {abaAtiva === 'AFASTAMENTOS' && (
          <button
            type="button"
            onClick={() => setModalAfastamentoAberto(true)}
            className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Novo afastamento
          </button>
        )}
        {abaAtiva === 'EQUIPE' && (
          <button
            type="button"
            onClick={() => setModalProfissionalAberto(true)}
            className="btn-action inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Cadastrar Profissional
          </button>
        )}
      </div>

      {/* Cards de resumo executivo interativos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card
          destaque={!carregandoConsultas}
          ativo={!carregandoConsultas && cardAgendadasAtivo}
          onClick={carregandoConsultas ? undefined : () => acionarCardConsultas('SCHEDULED')}
          ariaLabel="Abrir aba Consultas & ASOs filtrando consultas agendadas"
          className="flex h-full min-w-0 flex-col justify-between p-[18px]"
        >
          {carregandoConsultas ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-36" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={CalendarClock} cor="sky" />
                  {cardAgendadasAtivo && <SeloFiltroAtivo destaque />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-[var(--featured-label)]">
                  Agendadas (futuras)
                </p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-white tabular-nums">
                  {formatarNumero(resumo.agendadasFuturas)}
                </p>
              </div>
              <p className="mt-2 text-xs text-[var(--featured-label)] tabular-nums">
                {`${formatarNumero(consultas.length)} no total · ${pluralizar(resumo.aptos, 'apto', 'aptos')}`}
              </p>
            </>
          )}
        </Card>

        <Card
          ativo={!carregandoConsultas && cardVencidasAtivo}
          onClick={carregandoConsultas ? undefined : () => acionarCardConsultas('OVERDUE')}
          ariaLabel="Abrir aba Consultas & ASOs filtrando consultas vencidas"
          className="flex h-full min-w-0 flex-col justify-between p-[18px]"
        >
          {carregandoConsultas ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-36" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={ClockAlert} cor={resumo.vencidas > 0 ? 'red' : 'emerald'} />
                  {cardVencidasAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Consultas Vencidas</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.vencidas)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Agendadas com prazo expirado</p>
            </>
          )}
        </Card>

        <Card
          ativo={!carregandoColab && cardCandidatosAtivo}
          onClick={carregandoColab ? undefined : acionarCardCandidatos}
          ariaLabel="Abrir aba Candidatos filtrando pré-admissão"
          className="flex h-full min-w-0 flex-col justify-between p-[18px]"
        >
          {carregandoColab ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-40" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={UserCheck} cor="emerald" />
                  {cardCandidatosAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Candidatos em Triagem</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.preAdmissao)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Aguardando ASO Admissional</p>
            </>
          )}
        </Card>

        <Card
          ativo={!carregandoAfastamentos && cardInssAtivo}
          onClick={carregandoAfastamentos ? undefined : acionarCardAfastamentosInss}
          ariaLabel="Abrir aba Afastamentos filtrando encaminhamentos ao INSS"
          className="flex h-full min-w-0 flex-col justify-between p-[18px]"
        >
          {carregandoAfastamentos ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-36" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={CalendarX} cor={resumo.inss > 0 ? 'red' : 'amber'} />
                  {cardInssAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Encaminhamentos INSS</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.inss)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted tabular-nums">
                {`${pluralizar(afastamentos.length, 'afastamento')} · ${formatarDias(resumo.diasPerdidos)}`}
              </p>
            </>
          )}
        </Card>

        <Card
          ativo={!carregandoEquipe && cardEquipeAtivo}
          onClick={carregandoEquipe ? undefined : acionarCardEquipe}
          ariaLabel="Abrir aba Equipe Médica"
          className="flex h-full min-w-0 flex-col justify-between p-[18px]"
        >
          {carregandoEquipe ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-40" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <IconBox icon={Stethoscope} cor="sky" />
                  {cardEquipeAtivo && <SeloFiltroAtivo />}
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-body">Equipe Multidisciplinar</p>
                <p className="mt-1 text-[30px] font-bold tracking-tight text-main tabular-nums">
                  {formatarNumero(resumo.equipeAtiva)}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">Medicina, Enfermagem, Fono e Psicologia</p>
            </>
          )}
        </Card>
      </div>

      {/* Navegação por Abas */}
      <div ref={secaoConteudoRef} className="flex min-w-0 scroll-mt-4 items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Seções de Saúde Ocupacional"
          className="flex w-full items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-card p-1.5 shadow-card sm:inline-flex sm:w-auto sm:flex-wrap sm:rounded-full"
        >
          {abas.map((aba) => {
            const ativa = abaAtiva === aba.id
            return (
              <button
                key={aba.id}
                type="button"
                role="tab"
                aria-selected={ativa}
                onClick={() => setAbaAtiva(aba.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                  ativa ? 'bg-anchor text-anchor-text' : 'text-body hover:bg-subcard hover:text-main'
                }`}
              >
                <span>{aba.rotulo}</span>
                {aba.carregando ? (
                  <Skeleton className="h-4 w-6 rounded-full" />
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${ativa ? 'bg-white/20 text-anchor-text' : 'bg-subcard text-muted'
                      }`}
                  >
                    {formatarNumero(aba.contador)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ==================== ABA 1: CONSULTAS & ASOs ==================== */}
      {abaAtiva === 'CONSULTAS' && (
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="min-w-0 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={buscaConsultas}
                  onChange={(e) => setBuscaConsultas(e.target.value)}
                  placeholder="Buscar por colaborador ou médico..."
                  aria-label="Buscar consultas por colaborador ou médico"
                  className={`${inputCls} pr-9 pl-10`}
                />
                {buscaConsultas && (
                  <button
                    type="button"
                    onClick={() => setBuscaConsultas('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  value={tipoConsultaFiltro}
                  onChange={(e) => setTipoConsultaFiltro(e.target.value as '' | TipoConsulta)}
                  aria-label="Filtrar por tipo de consulta"
                  className={inputCls}
                >
                  <option value="">Todos os tipos</option>
                  {TIPOS_CONSULTA_OPCOES.map((op) => (
                    <option key={op.valor} value={op.valor}>
                      {op.rotulo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={statusConsultaFiltro}
                  onChange={(e) => setStatusConsultaFiltro(e.target.value as FiltroStatusConsulta)}
                  aria-label="Filtrar por status da consulta"
                  className={inputCls}
                >
                  <option value="">Todos os status</option>
                  <option value="SCHEDULED">Agendada (futura)</option>
                  <option value="OVERDUE">Vencida</option>
                  <option value="COMPLETED">Concluída</option>
                  <option value="CANCELED">Cancelada</option>
                </select>
              </div>

              <div className="flex items-center justify-end md:col-span-2">
                <button
                  type="button"
                  disabled={!buscaConsultas.trim() && !tipoConsultaFiltro && !statusConsultaFiltro}
                  onClick={() => {
                    setBuscaConsultas('')
                    setTipoConsultaFiltro('')
                    setStatusConsultaFiltro('')
                    setSearchParams({ aba: 'CONSULTAS' }, { replace: true })
                  }}
                  className="btn-action w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Limpar filtros
                </button>
              </div>
            </div>

            {(buscaConsultas.trim() || tipoConsultaFiltro || statusConsultaFiltro) && !carregandoConsultas && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                <span className="tabular-nums">
                  Exibindo <strong className="font-semibold text-main">{formatarNumero(consultasFiltradas.length)}</strong>{' '}
                  de <strong className="font-semibold text-main">{formatarNumero(consultas.length)}</strong>{' '}
                  {pluralizar(consultas.length, 'consulta', 'consultas', false)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBuscaConsultas('')
                    setTipoConsultaFiltro('')
                    setStatusConsultaFiltro('')
                    setSearchParams({ aba: 'CONSULTAS' }, { replace: true })
                  }}
                  className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
                >
                  <X className="h-3 w-3" />
                  Limpar filtro
                </button>
              </div>
            )}
          </Card>

          {erroConsultas && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
            >
              <span>{erroConsultas}</span>
              <button
                type="button"
                onClick={() => void carregarConsultas(true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          <Card className="min-w-0 overflow-hidden p-0">
            <TabelaResponsiva>
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subcard/60">
                    {[
                      'Colaborador / Candidato',
                      'Médico / Especialidade',
                      'Tipo',
                      'Data / Hora',
                      'Status',
                      'Resultado ASO',
                      'Ações',
                    ].map((col) => (
                      <th
                        key={col}
                        className={`px-4 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${col === 'Ações' ? 'text-right' : ''
                          }`}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carregandoConsultas &&
                    Array.from({ length: 4 }, (_, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-4">
                          <Skeleton className="h-4 w-36" />
                        </td>
                        <td className="px-4 py-4">
                          <Skeleton className="h-4 w-40" />
                          <Skeleton className="mt-1.5 h-3 w-28" />
                        </td>
                        <td className="px-4 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                        <td className="px-4 py-4">
                          <Skeleton className="h-4 w-32" />
                        </td>
                        <td className="px-4 py-4">
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </td>
                        <td className="px-4 py-4">
                          <Skeleton className="h-5 w-24 rounded-full" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Skeleton className="ml-auto h-7 w-36 rounded-full" />
                        </td>
                      </tr>
                    ))}

                  {!carregandoConsultas && !erroConsultas && consultasFiltradas.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-14 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted">
                          <HeartPulse className="h-8 w-8 opacity-50" />
                          <p className="text-sm font-medium">Nenhuma consulta ou ASO encontrado</p>
                          <button
                            type="button"
                            onClick={() => setModalAgendarAberto(true)}
                            className="btn-action mt-1 inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Agendar consulta
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!carregandoConsultas &&
                    consultasFiltradas.map((c) => {
                      const nomeColab = obterNomeColaborador(c)
                      const colabRef = mapaColaboradores.get(c.colaboradorId)
                      const medico = obterInfoMedico(c)
                      const vencida = isConsultaVencida(c)
                      return (
                        <tr
                          key={c.id}
                          className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                        >
                          <td className="px-4 py-3.5">
                            <p className="text-sm font-semibold text-main">{nomeColab}</p>
                            {colabRef && (
                              <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                                {colabRef.matricula ?? 'Sem matrícula (Candidato)'}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-sm font-medium text-main">{medico.nome}</p>
                            {medico.espRotulo && <p className="mt-0.5 text-xs text-muted">{medico.espRotulo}</p>}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-body">
                            {TIPO_CONSULTA_LABEL[c.tipoConsulta] ?? c.tipoConsulta}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-main tabular-nums">
                            {formatarDataHoraBr(c.agendadaPara)}
                          </td>
                          <td className="px-4 py-3.5">
                            {vencida ? (
                              <Badge tom="perigo">Vencida</Badge>
                            ) : (
                              <Badge tom={STATUS_CONSULTA_TOM[c.status] ?? 'neutro'}>
                                {STATUS_CONSULTA_LABEL[c.status] ?? c.status}
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {c.resultadoAso ? (
                              <div className="space-y-1">
                                <Badge tom={RESULTADO_ASO_TOM[c.resultadoAso]}>
                                  {RESULTADO_ASO_LABEL[c.resultadoAso]}
                                </Badge>
                                {c.anotacoesClinicas && (
                                  <p
                                    title={c.anotacoesClinicas}
                                    className="max-w-[200px] truncate text-[11px] text-muted"
                                  >
                                    {c.anotacoesClinicas}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => navigate(`/saude/prontuario/${c.colaboradorId}`)}
                                className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                              >
                                <FileHeart className="h-3.5 w-3.5 text-accent transition-transform duration-150 group-hover:scale-110" />
                                Prontuário
                              </button>
                              {c.status === 'SCHEDULED' && (
                                <button
                                  type="button"
                                  onClick={() => setConsultaConcluindo(c)}
                                  className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5 text-success transition-transform duration-150 group-hover:scale-110" />
                                  Concluir
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </TabelaResponsiva>
          </Card>
        </div>
      )}

      {/* ==================== ABA 2: CANDIDATOS (ASO ADMISSIONAL) ==================== */}
      {abaAtiva === 'CANDIDATOS' && (
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="min-w-0 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={buscaCandidatos}
                  onChange={(e) => setBuscaCandidatos(e.target.value)}
                  placeholder="Buscar candidato por nome, cargo ou setor..."
                  aria-label="Buscar candidato por nome, cargo ou setor"
                  className={`${inputCls} pr-9 pl-10`}
                />
                {buscaCandidatos && (
                  <button
                    type="button"
                    onClick={() => setBuscaCandidatos('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-4">
                <select
                  value={statusCandidatoFiltro}
                  onChange={(e) =>
                    setStatusCandidatoFiltro(e.target.value as '' | 'PRE_ADMISSION' | 'UNFIT_ADMISSION')
                  }
                  aria-label="Filtrar candidatos por status"
                  className={inputCls}
                >
                  <option value="">Todos (Pré-admissão e Inaptos)</option>
                  <option value="PRE_ADMISSION">Pré-admissão (Aguardando ASO)</option>
                  <option value="UNFIT_ADMISSION">Inapto na admissão</option>
                </select>
              </div>

              <div className="flex items-center justify-end md:col-span-2">
                <button
                  type="button"
                  disabled={!buscaCandidatos.trim() && !statusCandidatoFiltro}
                  onClick={() => {
                    setBuscaCandidatos('')
                    setStatusCandidatoFiltro('')
                  }}
                  className="btn-action w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Limpar filtros
                </button>
              </div>
            </div>

            {(buscaCandidatos.trim() || statusCandidatoFiltro) && !carregandoColab && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                <span className="tabular-nums">
                  Exibindo <strong className="font-semibold text-main">{formatarNumero(candidatosFiltrados.length)}</strong>{' '}
                  de <strong className="font-semibold text-main">{formatarNumero(candidatos.length)}</strong>{' '}
                  {pluralizar(candidatos.length, 'candidato', 'candidatos', false)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBuscaCandidatos('')
                    setStatusCandidatoFiltro('')
                  }}
                  className="btn-action inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main hover:border-anchor"
                >
                  <X className="h-3 w-3" />
                  Limpar filtro
                </button>
              </div>
            )}
          </Card>

          {erroColab && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
            >
              <span>{erroColab}</span>
              <button
                type="button"
                onClick={() => void carregarColaboradores(true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          <Card className="min-w-0 overflow-hidden p-0">
            <TabelaResponsiva>
              <table className="w-full min-w-[740px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subcard/60">
                    {['Candidato', 'Matrícula', 'Cargo Pretendido', 'Setor / Turno', 'Status', 'Ação'].map((col) => (
                      <th
                        key={col}
                        className={`px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted ${col === 'Ação' ? 'text-right' : ''
                          }`}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carregandoColab &&
                    Array.from({ length: 3 }, (_, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0">
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-40" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-24 rounded-full" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-32" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-24 rounded-full" />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Skeleton className="ml-auto h-7 w-32 rounded-full" />
                        </td>
                      </tr>
                    ))}

                  {!carregandoColab && !erroColab && candidatosFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-14 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted">
                          <UserCheck className="h-8 w-8 opacity-50" />
                          <p className="text-sm font-medium">Nenhum candidato em pré-admissão encontrado</p>
                          <button
                            type="button"
                            onClick={() => setModalCandidatoAberto(true)}
                            className="btn-action mt-1 inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Novo Candidato (ASO)
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!carregandoColab &&
                    candidatosFiltrados.map((cand) => (
                      <tr
                        key={cand.id}
                        className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                      >
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-semibold text-main">{cand.nomeCompleto}</p>
                          {cand.dataAdmissao && (
                            <p className="mt-0.5 text-xs text-muted tabular-nums">
                              Previsão: {formatarDataBr(cand.dataAdmissao)}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          {cand.matricula ? (
                            <span className="font-mono text-xs font-semibold text-main tabular-nums">
                              {cand.matricula}
                            </span>
                          ) : (
                            <Badge tom="neutro">Sem matrícula</Badge>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-body">{cand.cargo}</td>
                        <td className="px-5 py-3.5 text-sm text-body">
                          {cand.nomeSetor} · <span className="font-semibold text-main">{formatarTurno(cand.turno)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge tom={STATUS_COLABORADOR_TOM[cand.status]}>
                            {STATUS_COLABORADOR_LABEL[cand.status]}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => navigate(`/saude/prontuario/${cand.id}`)}
                            className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                          >
                            <FileHeart className="h-3.5 w-3.5 text-accent transition-transform duration-150 group-hover:scale-110" />
                            Abrir Prontuário
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </TabelaResponsiva>
          </Card>
        </div>
      )}

      {/* ==================== ABA 3: AFASTAMENTOS & INSS ==================== */}
      {abaAtiva === 'AFASTAMENTOS' && (
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="min-w-0 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={buscaAfastamentos}
                  onChange={(e) => setBuscaAfastamentos(e.target.value)}
                  placeholder="Buscar por colaborador ou setor..."
                  aria-label="Buscar afastamentos por colaborador ou setor"
                  className={`${inputCls} pr-9 pl-10`}
                />
                {buscaAfastamentos && (
                  <button
                    type="button"
                    onClick={() => setBuscaAfastamentos('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Ação Novo afastamento + Filtro INSS + Toggle LGPD — Visão Médica */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalAfastamentoAberto(true)}
                  className="btn-action inline-flex items-center gap-1.5 rounded-full bg-anchor px-4 py-2 text-xs font-bold text-anchor-text hover:opacity-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Novo afastamento</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const proximo = !somenteInss
                    setSomenteInss(proximo)
                    const params = new URLSearchParams()
                    params.set('aba', 'AFASTAMENTOS')
                    if (proximo) params.set('inss', 'true')
                    setSearchParams(params, { replace: true })
                  }}
                  className={`btn-action inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold ${
                    somenteInss
                      ? 'border-anchor bg-anchor text-anchor-text'
                      : 'border-line bg-subcard text-body hover:border-line-strong hover:text-main'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Somente INSS (&gt; 15 dias)</span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={visaoMedica}
                  onClick={() => setVisaoMedica((v) => !v)}
                  className={`btn-action inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold ${visaoMedica
                      ? 'border-accent/40 bg-accent/10 text-main'
                      : 'border-line bg-subcard text-body hover:border-line-strong hover:text-main'
                    }`}
                >
                  {visaoMedica ? (
                    <Unlock className="h-3.5 w-3.5 text-accent" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted" />
                  )}
                  <span>Visão Médica (exibir CID-10)</span>
                  <span
                    className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${visaoMedica ? 'bg-accent' : 'bg-line-strong'
                      }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full bg-white transition-transform ${visaoMedica ? 'translate-x-3' : 'translate-x-0'
                        }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            {(buscaAfastamentos.trim() || somenteInss) && !carregandoAfastamentos && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                <span className="tabular-nums">
                  Exibindo <strong className="font-semibold text-main">{formatarNumero(afastamentosFiltrados.length)}</strong>{' '}
                  de <strong className="font-semibold text-main">{formatarNumero(afastamentos.length)}</strong>{' '}
                  {pluralizar(afastamentos.length, 'afastamento', 'afastamentos', false)}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {somenteInss && <Badge tom="perigo">Filtro: Encaminhados INSS</Badge>}
                  <button
                    type="button"
                    onClick={() => {
                      setBuscaAfastamentos('')
                      setSomenteInss(false)
                      setSearchParams({ aba: 'AFASTAMENTOS' }, { replace: true })
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-anchor/30 bg-subcard px-3 py-1 text-xs font-semibold text-main transition-colors hover:border-anchor"
                  >
                    <X className="h-3 w-3" />
                    Limpar filtro
                  </button>
                </div>
              </div>
            )}
          </Card>

          {erroAfastamentos && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
            >
              <span>{erroAfastamentos}</span>
              <button
                type="button"
                onClick={() => void carregarAfastamentos(visaoMedica, true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          <Card className="min-w-0 overflow-hidden p-0">
            <TabelaResponsiva>
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subcard/60">
                    {[
                      'Colaborador',
                      'Setor',
                      'Período',
                      'Total de Dias',
                      'CID-10',
                      'Encaminhamento INSS',
                    ].map((col) => (
                      <th
                        key={col}
                        className="px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carregandoAfastamentos &&
                    Array.from({ length: 4 }, (_, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0">
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-36" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-44" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-16" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-28 rounded-full" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-32 rounded-full" />
                        </td>
                      </tr>
                    ))}

                  {!carregandoAfastamentos && !erroAfastamentos && afastamentosFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-14 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted">
                          <CalendarX className="h-8 w-8 opacity-50" />
                          <p className="text-sm font-medium">Nenhum afastamento encontrado</p>
                          <button
                            type="button"
                            onClick={() => setModalAfastamentoAberto(true)}
                            className="btn-action mt-1 inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-4 py-1.5 text-xs font-semibold text-main hover:border-line-strong"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Novo afastamento
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!carregandoAfastamentos &&
                    afastamentosFiltrados.map((af) => {
                      const restritoLgpd = af.codigoCid10 === 'RESTRITO_LGPD' || (!visaoMedica && Boolean(af.codigoCid10))
                      const situacao = avaliarSituacaoAfastamento(af)
                      return (
                        <tr
                          key={af.id}
                          className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                        >
                          <td className="px-5 py-3.5">
                            <p className="text-sm font-semibold text-main">{af.nomeColaborador}</p>
                            <div className="mt-1">
                              {situacao === 'VIGENTE' && <Badge tom="alerta">Afastado</Badge>}
                              {situacao === 'ENCERRADO' && <Badge tom="sucesso">Ativo (retornou)</Badge>}
                              {situacao === 'PROGRAMADO' && <Badge tom="info">Programado</Badge>}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-sm text-body">{af.setorColaborador}</td>
                          <td className="px-5 py-3.5 text-sm font-medium text-main tabular-nums">
                            {formatarDataBr(af.dataInicio)} até {formatarDataBr(af.dataFim)}
                          </td>
                          <td className="px-5 py-3.5 text-sm font-bold text-main tabular-nums">
                            {formatarDias(af.totalDias)}
                          </td>
                          <td className="px-5 py-3.5">
                            {restritoLgpd ? (
                              <Badge tom="neutro">
                                <Lock className="mr-1 h-3 w-3" />
                                Restrito (LGPD)
                              </Badge>
                            ) : af.codigoCid10 ? (
                              <span className="inline-flex rounded-lg bg-subcard px-2.5 py-1 font-mono text-xs font-semibold text-main">
                                {af.codigoCid10}
                              </span>
                            ) : (
                              <span className="text-sm text-muted">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            {af.encaminhamentoInss ? (
                              <Badge tom={situacao === 'VIGENTE' ? 'perigo' : 'neutro'}>
                                <ShieldAlert className="mr-1 h-3 w-3" />
                                {situacao === 'VIGENTE'
                                  ? 'Encaminhado INSS (> 15 dias)'
                                  : 'Teve INSS (> 15 dias)'}
                              </Badge>
                            ) : (
                              <Badge tom="sucesso">Não requerido</Badge>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </TabelaResponsiva>
          </Card>
        </div>
      )}

      {/* ==================== ABA 4: EQUIPE MÉDICA ==================== */}
      {abaAtiva === 'EQUIPE' && (
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="min-w-0 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={buscaEquipe}
                  onChange={(e) => setBuscaEquipe(e.target.value)}
                  placeholder="Buscar por nome ou registro (CRM / COREN / CRFa / CRP)..."
                  aria-label="Buscar profissional por nome ou registro"
                  className={`${inputCls} pr-9 pl-10`}
                />
                {buscaEquipe && (
                  <button
                    type="button"
                    onClick={() => setBuscaEquipe('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-card hover:text-main"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-4">
                <select
                  value={especialidadeFiltro}
                  onChange={(e) => setEspecialidadeFiltro(e.target.value as '' | EspecialidadeMedica)}
                  aria-label="Filtrar por especialidade"
                  className={inputCls}
                >
                  <option value="">Todas as especialidades</option>
                  {ESPECIALIDADES_OPCOES.map((esp) => (
                    <option key={esp.valor} value={esp.valor}>
                      {esp.rotulo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end md:col-span-2">
                <button
                  type="button"
                  disabled={!buscaEquipe.trim() && !especialidadeFiltro}
                  onClick={() => {
                    setBuscaEquipe('')
                    setEspecialidadeFiltro('')
                  }}
                  className="btn-action w-full rounded-full border border-line bg-subcard px-4 py-2.5 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Limpar filtros
                </button>
              </div>
            </div>
          </Card>

          {erroEquipe && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
            >
              <span>{erroEquipe}</span>
              <button
                type="button"
                onClick={() => void carregarEquipe(true)}
                className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
                Tentar novamente
              </button>
            </div>
          )}

          <Card className="min-w-0 overflow-hidden p-0">
            <TabelaResponsiva>
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subcard/60">
                    {[
                      'Profissional',
                      'CRM / COREN / CRFa / CRP',
                      'Especialidade',
                      'Cadastrado em',
                      'Status',
                    ].map((col) => (
                      <th
                        key={col}
                        className="px-5 py-3.5 text-xs font-medium uppercase tracking-wide text-muted"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carregandoEquipe &&
                    Array.from({ length: 3 }, (_, i) => (
                      <tr key={i} className="border-b border-line last:border-b-0">
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-44" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-36 rounded-full" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-28" />
                        </td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </td>
                      </tr>
                    ))}

                  {!carregandoEquipe && !erroEquipe && equipeFiltrada.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-14 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted">
                          <Stethoscope className="h-8 w-8 opacity-50" />
                          <p className="text-sm font-medium">Nenhum profissional encontrado</p>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!carregandoEquipe &&
                    equipeFiltrada.map((m) => (
                      <tr
                        key={m.id}
                        className="border-b border-line transition-colors last:border-b-0 hover:bg-subcard/70"
                      >
                        <td className="px-5 py-3.5 text-sm font-semibold text-main">{m.nomeCompleto}</td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex rounded-lg bg-subcard px-2.5 py-1 font-mono text-xs font-semibold text-main tabular-nums">
                            {m.registroConselho}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge tom={ESPECIALIDADE_MEDICA_TOM[m.especialidade]}>
                            {ESPECIALIDADE_MEDICA_LABEL[m.especialidade]}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-body tabular-nums">
                          {m.criadoEm ? formatarDataHoraBr(m.criadoEm) : '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge tom={m.ativo !== false ? 'sucesso' : 'neutro'}>
                            {m.ativo !== false ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </TabelaResponsiva>
          </Card>
        </div>
      )}

      {/* Modais */}
      <ModalAgendarConsulta
        aberto={modalAgendarAberto}
        equipeMedica={equipe}
        onFechar={() => setModalAgendarAberto(false)}
        onSucesso={() => {
          setToast('Consulta / exame ASO agendado com sucesso.')
          void carregarConsultas()
        }}
      />

      <ModalConcluirConsulta
        consulta={consultaConcluindo}
        nomeColaborador={consultaConcluindo ? obterNomeColaborador(consultaConcluindo) : ''}
        nomeMedico={consultaConcluindo ? obterInfoMedico(consultaConcluindo).nome : ''}
        onFechar={() => setConsultaConcluindo(null)}
        onSucesso={(concluida) => {
          const tipoOriginal = consultaConcluindo?.tipoConsulta ?? concluida.tipoConsulta
          void aoConcluirConsulta(concluida, tipoOriginal)
        }}
      />

      <ModalNovoCandidato
        aberto={modalCandidatoAberto}
        equipeMedica={equipe}
        onFechar={() => setModalCandidatoAberto(false)}
        onSucesso={(prontuario) => {
          setToast(`Candidato "${prontuario.nomeCompleto}" registrado em pré-admissão (sem matrícula).`)
          void carregarColaboradores()
          void carregarConsultas()
        }}
      />

      <ModalNovoAfastamento
        aberto={modalAfastamentoAberto}
        onFechar={() => setModalAfastamentoAberto(false)}
        onSucesso={(af) => {
          const diasTexto = formatarDias(af.totalDias)
          const itemLista: Afastamento =
            !visaoMedica && af.codigoCid10 ? { ...af, codigoCid10: 'RESTRITO_LGPD' } : af
          setAfastamentos((prev) =>
            [itemLista, ...prev.filter((item) => item.id !== af.id)].sort((a, b) =>
              (b.dataInicio ?? '').localeCompare(a.dataInicio ?? '')
            )
          )
          setToast(
            af.encaminhamentoInss
              ? `Afastamento de ${af.nomeColaborador} registrado (${diasTexto} · Encaminhamento INSS).`
              : `Afastamento de ${af.nomeColaborador} registrado (${diasTexto}).`
          )
          void carregarAfastamentos(visaoMedica)
          void carregarColaboradores()
        }}
      />

      <ModalNovoProfissional
        aberto={modalProfissionalAberto}
        onFechar={() => setModalProfissionalAberto(false)}
        onSucesso={(m) => {
          setToast(`Profissional "${m.nomeCompleto}" cadastrado na equipe clínica.`)
          void carregarEquipe()
        }}
      />
    </div>
  )
}
