import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Droplets,
  FileHeart,
  Loader2,
  Lock,
  Pencil,
  Phone,
  RefreshCw,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react'
import {
  atualizarProntuarioBasico,
  getAfastamentos,
  getConsultas,
  getEquipeMedica,
  getErrorMessage,
  getProntuario,
} from '../services/api'
import type {
  Afastamento,
  ConsultaOcupacional,
  EntradaProntuario,
  EspecialidadeMedica,
  MembroEquipeMedica,
  ProntuarioCompleto,
} from '../services/api'
import { Badge } from '../components/ui/Badge'
import { Card, CardHeader } from '../components/ui/Card'
import { IconBox } from '../components/ui/IconBox'
import { Skeleton } from '../components/ui/Skeleton'
import { TimelineColaborador } from '../components/colaboradores/TimelineColaborador'
import {
  FormFonoaudiologia,
  FormMedicinaAso,
  FormPsicologia,
} from '../components/saude/FormulariosProntuario'
import {
  ESPECIALIDADE_MEDICA_LABEL,
  ESPECIALIDADE_MEDICA_TOM,
  RESULTADO_TRIAGEM_LABEL,
  RESULTADO_TRIAGEM_TOM,
  TIPOS_SANGUINEOS,
  TIPO_ENTRADA_PRONTUARIO_LABEL,
  formatarValorEstruturado,
  rotuloCampoEstruturado,
} from '../utils/saude'
import { formatarDataHoraBr } from '../utils/acidentes'
import {
  STATUS_COLABORADOR_LABEL,
  STATUS_COLABORADOR_TOM,
  derivarStatusColaborador,
} from '../utils/colaboradores'
import { formatarNumero } from '../utils/format'

type AbaProntuario = 'TIMELINE' | 'MEDICINA' | 'FONOAUDIOLOGIA' | 'PSICOLOGIA'

function dataEntradaIso(e: EntradaProntuario): string {
  return e.criadoEm ?? e.registradoEm ?? e.dataHora ?? ''
}

export default function ProntuarioDigital() {
  const { colaboradorId = '' } = useParams<{ colaboradorId: string }>()
  const navigate = useNavigate()

  const [prontuario, setProntuario] = useState<ProntuarioCompleto | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const [exibirSigilo, setExibirSigilo] = useState(false)
  const [aba, setAba] = useState<AbaProntuario>('TIMELINE')
  const [filtroTimeline, setFiltroTimeline] = useState<'' | EspecialidadeMedica>('')
  const [totalEventosTimeline, setTotalEventosTimeline] = useState<number | null>(null)

  // Dados auxiliares para formulários e fallback de nomes/registros
  const [equipeMedica, setEquipeMedica] = useState<MembroEquipeMedica[]>([])
  const [consultas, setConsultas] = useState<ConsultaOcupacional[]>([])
  const [afastamentos, setAfastamentos] = useState<Afastamento[]>([])

  // Edição das informações básicas
  const [editandoBasico, setEditandoBasico] = useState(false)
  const [tipoSanguineo, setTipoSanguineo] = useState('')
  const [alergias, setAlergias] = useState('')
  const [contatoEmergencia, setContatoEmergencia] = useState('')
  const [salvandoBasico, setSalvandoBasico] = useState(false)
  const [erroBasico, setErroBasico] = useState<string | null>(null)

  const [toast, setToast] = useState<string | null>(null)

  const carregarProntuario = useCallback(
    async (sigilo: boolean) => {
      if (!colaboradorId) return
      setCarregando(true)
      setErro(null)
      try {
        const dados = await getProntuario(colaboradorId, { exibirSigilo: sigilo })
        setProntuario(dados)
        setTipoSanguineo(dados.tipoSanguineo ?? '')
        setAlergias(dados.alergias ?? '')
        setContatoEmergencia(dados.contatoEmergencia ?? '')
      } catch (e) {
        setErro(getErrorMessage(e))
      } finally {
        setCarregando(false)
      }
    },
    [colaboradorId]
  )

  useEffect(() => {
    void carregarProntuario(exibirSigilo)
  }, [exibirSigilo, carregarProntuario])

  useEffect(() => {
    void getEquipeMedica()
      .then(setEquipeMedica)
      .catch(() => {})
    void getConsultas()
      .then(setConsultas)
      .catch(() => {})
    void getAfastamentos(false)
      .then(setAfastamentos)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const mapaProfissionais = useMemo(() => {
    const m = new Map<string, MembroEquipeMedica>()
    for (const p of equipeMedica) m.set(p.id, p)
    return m
  }, [equipeMedica])

  const consultasColaborador = useMemo(
    () => consultas.filter((c) => c.colaboradorId === colaboradorId),
    [consultas, colaboradorId]
  )

  const entradasOrdenadas = useMemo(() => {
    const lista = prontuario?.entradas ?? []
    return [...lista].sort((a, b) => dataEntradaIso(b).localeCompare(dataEntradaIso(a)))
  }, [prontuario])

  const iniciarEdicaoBasico = () => {
    if (!prontuario) return
    setTipoSanguineo(prontuario.tipoSanguineo ?? '')
    setAlergias(prontuario.alergias ?? '')
    setContatoEmergencia(prontuario.contatoEmergencia ?? '')
    setErroBasico(null)
    setEditandoBasico(true)
  }

  const salvarDadosBasicos = async (e: FormEvent) => {
    e.preventDefault()
    if (!colaboradorId || salvandoBasico) return

    setSalvandoBasico(true)
    setErroBasico(null)
    try {
      const atualizado = await atualizarProntuarioBasico(colaboradorId, {
        tipoSanguineo: tipoSanguineo.trim() || null,
        alergias: alergias.trim() || null,
        contatoEmergencia: contatoEmergencia.trim() || null,
      })
      setProntuario((prev) =>
        prev
          ? {
              ...prev,
              tipoSanguineo: atualizado.tipoSanguineo,
              alergias: atualizado.alergias,
              contatoEmergencia: atualizado.contatoEmergencia,
            }
          : atualizado
      )
      setEditandoBasico(false)
      setToast('Informações básicas do prontuário atualizadas.')
    } catch (err) {
      setErroBasico(getErrorMessage(err))
    } finally {
      setSalvandoBasico(false)
    }
  }

  const aoRegistrarEntrada = () => {
    setToast('Registro clínico adicionado ao prontuário.')
    setAba('TIMELINE')
    void carregarProntuario(exibirSigilo)
  }

  const renderizarListaEntradas = (lista: EntradaProntuario[]) => {
    if (lista.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted">
          <FileHeart className="h-8 w-8 opacity-50" />
          <p className="text-sm font-medium">Nenhum registro neste prontuário ainda</p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {lista.map((entrada) => {
          const profRef = entrada.profissionalId ? mapaProfissionais.get(entrada.profissionalId) : undefined
          const nomeProf =
            entrada.nomeProfissional ?? entrada.nomeMedico ?? profRef?.nomeCompleto ?? 'Profissional de Saúde'
          const regProf =
            entrada.registroConselho ??
            entrada.registroConselhoProfissional ??
            profRef?.registroConselho ??
            null
          const dataBr = formatarDataHoraBr(dataEntradaIso(entrada))
          const paresDados = Object.entries(entrada.dadosEstruturados ?? {}).filter(
            ([, v]) => v !== null && v !== undefined && String(v).trim() !== ''
          )
          const sigiloRestrito = entrada.anotacoesConfidenciais === 'RESTRITO_LGPD'

          return (
            <div
              key={entrada.id}
              className="rounded-2xl border border-line bg-subcard/50 p-4 transition-colors hover:border-line-strong"
            >
              {/* Topo da entrada */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tom={ESPECIALIDADE_MEDICA_TOM[entrada.especialidade] ?? 'info'}>
                      {ESPECIALIDADE_MEDICA_LABEL[entrada.especialidade] ?? entrada.especialidade}
                    </Badge>
                    <span className="text-sm font-bold text-main">
                      {TIPO_ENTRADA_PRONTUARIO_LABEL[entrada.tipoEntrada] ?? entrada.tipoEntrada}
                    </span>
                    {entrada.resultadoTriagem && (
                      <Badge tom={RESULTADO_TRIAGEM_TOM[entrada.resultadoTriagem]}>
                        {RESULTADO_TRIAGEM_LABEL[entrada.resultadoTriagem]}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-body">
                    Profissional: <strong className="text-main">{nomeProf}</strong>
                    {regProf && <span className="ml-1.5 font-mono text-muted">({regProf})</span>}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {dataBr}
                </span>
              </div>

              {/* Resumo dos dados estruturados */}
              {paresDados.length > 0 && (
                <dl className="mt-3.5 grid grid-cols-1 gap-2.5 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-3">
                  {paresDados.map(([chave, valor]) => (
                    <div key={chave} className="rounded-xl border border-line bg-card px-3 py-2">
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                        {rotuloCampoEstruturado(chave)}
                      </dt>
                      <dd className="mt-0.5 text-xs font-semibold text-main">
                        {formatarValorEstruturado(valor)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {/* Anotações confidenciais (LGPD) */}
              {entrada.anotacoesConfidenciais && (
                <div
                  className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                    sigiloRestrito
                      ? 'border-line bg-card text-muted'
                      : 'border-accent/30 bg-accent/10 text-main'
                  }`}
                >
                  {sigiloRestrito ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Lock className="h-3.5 w-3.5 text-warn" />
                      Anotação confidencial — Restrito (LGPD)
                    </span>
                  ) : (
                    <div>
                      <p className="mb-1 inline-flex items-center gap-1 font-bold uppercase tracking-wide text-accent">
                        <Unlock className="h-3 w-3" />
                        Anotação Confidencial
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{entrada.anotacoesConfidenciais}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  const inputCls =
    'mt-1 block w-full rounded-xl border border-line bg-subcard px-3.5 py-2 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const abas: ReadonlyArray<{ id: AbaProntuario; rotulo: string }> = [
    { id: 'TIMELINE', rotulo: 'Linha do Tempo' },
    { id: 'MEDICINA', rotulo: 'Medicina / ASO' },
    { id: 'FONOAUDIOLOGIA', rotulo: 'Fonoaudiologia' },
    { id: 'PSICOLOGIA', rotulo: 'Psicologia' },
  ]

  const entradasTimelineFiltradas = filtroTimeline
    ? entradasOrdenadas.filter((e) => e.especialidade === filtroTimeline)
    : entradasOrdenadas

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
            className="fixed top-4 right-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl border border-success/30 bg-card px-4 py-3 text-sm font-semibold text-main shadow-hover sm:top-5 sm:right-6 sm:left-auto sm:max-w-md"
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

      {/* Navegação superior + Toggle LGPD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/saude')}
          className="btn-action group inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs font-bold text-main shadow-card hover:border-line-strong"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          Voltar para Saúde
        </button>

        {/* Toggle de Sigilo LGPD */}
        <button
          type="button"
          role="switch"
          aria-checked={exibirSigilo}
          onClick={() => setExibirSigilo((v) => !v)}
          className={`btn-action inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold ${
            exibirSigilo
              ? 'border-accent/40 bg-accent/10 text-main'
              : 'border-line bg-card text-body shadow-card hover:border-line-strong hover:text-main'
          }`}
        >
          {exibirSigilo ? (
            <Unlock className="h-3.5 w-3.5 text-accent" />
          ) : (
            <Lock className="h-3.5 w-3.5 text-muted" />
          )}
          <span>Exibir anotações confidenciais</span>
          <span
            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
              exibirSigilo ? 'bg-accent' : 'bg-line-strong'
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white transition-transform ${
                exibirSigilo ? 'translate-x-3' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Erro de carregamento do prontuário */}
      {erro && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-risk/25 bg-risk-bg p-4 text-sm font-semibold text-risk"
        >
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => void carregarProntuario(exibirSigilo)}
            className="btn-action group inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-main shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-45" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Skeleton inicial */}
      {carregando && !prontuario && (
        <div className="space-y-4">
          <Card className="p-6">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="mt-2 h-4 w-48" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-24 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-56 w-full" />
          </Card>
        </div>
      )}

      {prontuario && (
        <>
          {/* Cabeçalho de Identificação do Paciente / Candidato */}
          <Card destaque className="min-w-0 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <IconBox icon={FileHeart} cor="sky" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-white">{prontuario.nomeCompleto}</h1>
                    {(() => {
                      const statusEfetivo = derivarStatusColaborador(
                        { id: prontuario.colaboradorId, status: prontuario.status },
                        afastamentos
                      )
                      return (
                        <Badge tom={STATUS_COLABORADOR_TOM[statusEfetivo]}>
                          {STATUS_COLABORADOR_LABEL[statusEfetivo]}
                        </Badge>
                      )
                    })()}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--featured-label)]">
                    {prontuario.matricula ? (
                      <span className="rounded-full bg-white/15 px-3 py-1 font-mono font-bold text-white tabular-nums">
                        {prontuario.matricula}
                      </span>
                    ) : (
                      <Badge tom="alerta">Aguardando ASO (sem matrícula)</Badge>
                    )}
                    <span className="font-semibold text-white">{prontuario.cargo}</span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" />
                      {prontuario.nomeSetor}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Bloco de Informações Básicas (Editável via PUT) */}
          <Card className="min-w-0 p-[22px]">
            <CardHeader
              titulo="Informações Básicas de Emergência & Saúde"
              subtitulo="Tipo sanguíneo, alergias conhecidas e contato de emergência"
              extra={
                !editandoBasico ? (
                  <button
                    type="button"
                    onClick={iniciarEdicaoBasico}
                    className="btn-table-action group inline-flex items-center gap-1.5 rounded-full border border-line bg-subcard px-3.5 py-1.5 text-xs font-semibold text-main"
                  >
                    <Pencil className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-rotate-12" />
                    Editar
                  </button>
                ) : undefined
              }
            />

            {!editandoBasico ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-subcard p-3.5">
                  <IconBox icon={Droplets} cor="red" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Tipo Sanguíneo</p>
                    <p className="mt-0.5 text-sm font-bold text-main">
                      {prontuario.tipoSanguineo || 'Não informado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-line bg-subcard p-3.5">
                  <IconBox icon={ShieldAlert} cor="amber" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Alergias / Restrições</p>
                    <p className="mt-0.5 truncate text-sm font-bold text-main">
                      {prontuario.alergias || 'Nenhuma alergia registrada'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-line bg-subcard p-3.5">
                  <IconBox icon={Phone} cor="emerald" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Contato de Emergência</p>
                    <p className="mt-0.5 truncate text-sm font-bold text-main">
                      {prontuario.contatoEmergencia || 'Não informado'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={salvarDadosBasicos} className="space-y-4">
                {erroBasico && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-xs font-medium text-risk"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{erroBasico}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Tipo Sanguíneo</span>
                    <select
                      value={tipoSanguineo}
                      onChange={(e) => setTipoSanguineo(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Não informado</option>
                      {TIPOS_SANGUINEOS.map((ts) => (
                        <option key={ts} value={ts}>
                          {ts}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Alergias</span>
                    <input
                      type="text"
                      maxLength={250}
                      value={alergias}
                      onChange={(e) => setAlergias(e.target.value)}
                      placeholder="Ex.: Dipirona, Penicilina, Látex..."
                      className={inputCls}
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Contato de Emergência
                    </span>
                    <input
                      type="text"
                      maxLength={150}
                      value={contatoEmergencia}
                      onChange={(e) => setContatoEmergencia(e.target.value)}
                      placeholder="Ex.: Ana Oliveira (Esposa) — (11) 99999-0000"
                      className={inputCls}
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={salvandoBasico}
                    onClick={() => setEditandoBasico(false)}
                    className="btn-action rounded-full border border-line bg-subcard px-4 py-2 text-xs font-semibold text-main hover:border-line-strong disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoBasico}
                    className="btn-action inline-flex items-center gap-1.5 rounded-full bg-anchor px-5 py-2 text-xs font-bold text-anchor-text hover:opacity-95 disabled:opacity-60"
                  >
                    {salvandoBasico && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {salvandoBasico ? 'Salvando...' : 'Salvar Dados Básicos'}
                  </button>
                </div>
              </form>
            )}
          </Card>

          {/* Abas por Especialidade & Linha do Tempo */}
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Especialidades do Prontuário"
              className="flex w-full items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-card p-1.5 shadow-card sm:inline-flex sm:w-auto sm:flex-wrap sm:rounded-full"
            >
              {abas.map((item) => {
                const ativa = aba === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={ativa}
                    onClick={() => setAba(item.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                      ativa ? 'bg-anchor text-anchor-text' : 'text-body hover:bg-subcard hover:text-main'
                    }`}
                  >
                    <span>{item.rotulo}</span>
                    {item.id === 'TIMELINE' &&
                      (carregando && totalEventosTimeline === null ? (
                        <Skeleton className="h-4 w-6 rounded-full" />
                      ) : (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                            ativa ? 'bg-white/20 text-anchor-text' : 'bg-subcard text-muted'
                          }`}
                        >
                          {formatarNumero(totalEventosTimeline ?? entradasOrdenadas.length)}
                        </span>
                      ))}
                  </button>
                )
              })}
            </div>

            {aba === 'TIMELINE' && entradasOrdenadas.length > 0 && (
              <select
                value={filtroTimeline}
                onChange={(e) => setFiltroTimeline(e.target.value as '' | EspecialidadeMedica)}
                aria-label="Filtrar linha do tempo por especialidade"
                className="rounded-full border border-line bg-card px-4 py-2 text-xs font-semibold text-main shadow-card outline-none"
              >
                <option value="">Todas as especialidades</option>
                <option value="OCCUPATIONAL_MEDICINE">Medicina do Trabalho</option>
                <option value="AUDIOLOGY">Fonoaudiologia</option>
                <option value="PSYCHOLOGY">Psicologia</option>
                <option value="NURSING">Enfermagem</option>
                <option value="ORTHOPEDICS">Ortopedia</option>
              </select>
            )}
          </div>

          {/* Conteúdo da Aba Selecionada */}
          {aba === 'TIMELINE' && (
            <div className="space-y-4">
              <Card className="min-w-0 p-[22px]">
                <CardHeader
                  titulo="Linha do Tempo Unificada do Colaborador"
                  subtitulo="Acidentes, afastamentos, consultas/ASOs, entregas de EPI e registros do prontuário em ordem cronológica"
                />
                <TimelineColaborador
                  colaboradorId={colaboradorId}
                  prontuarioExterno={prontuario}
                  onTotalEventosChange={setTotalEventosTimeline}
                />
              </Card>

              {exibirSigilo && entradasOrdenadas.length > 0 && (
                <Card className="min-w-0 p-[22px]">
                  <CardHeader
                    titulo="Registros Clínicos Detalhados (Modo Sigilo Ativo)"
                    subtitulo="Visualização restrita com anotações confidenciais protegidas pela LGPD"
                  />
                  {carregando ? (
                    <div className="space-y-3">
                      <Skeleton className="h-28 w-full rounded-2xl" />
                    </div>
                  ) : (
                    renderizarListaEntradas(entradasTimelineFiltradas)
                  )}
                </Card>
              )}
            </div>
          )}

          {aba === 'MEDICINA' && (
            <Card className="min-w-0 p-[22px]">
              <FormMedicinaAso
                colaboradorId={colaboradorId}
                equipeMedica={equipeMedica}
                consultasColaborador={consultasColaborador}
                onRegistrado={aoRegistrarEntrada}
              />
            </Card>
          )}

          {aba === 'FONOAUDIOLOGIA' && (
            <Card className="min-w-0 p-[22px]">
              <FormFonoaudiologia
                colaboradorId={colaboradorId}
                equipeMedica={equipeMedica}
                consultasColaborador={consultasColaborador}
                onRegistrado={aoRegistrarEntrada}
              />
            </Card>
          )}

          {aba === 'PSICOLOGIA' && (
            <Card className="min-w-0 p-[22px]">
              <FormPsicologia
                colaboradorId={colaboradorId}
                equipeMedica={equipeMedica}
                consultasColaborador={consultasColaborador}
                onRegistrado={aoRegistrarEntrada}
              />
            </Card>
          )}
        </>
      )}
    </div>
  )
}
