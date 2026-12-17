import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  ClipboardCheck,
  FileText,
  Hash,
  Loader2,
  SearchCheck,
  User,
  X,
} from 'lucide-react'
import { getErrorMessage, salvarAnaliseHolistica } from '../../services/api'
import type { Acidente, StatusAcidente } from '../../services/api'
import { Badge } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import {
  GRAVIDADE_ACIDENTE_LABEL,
  GRAVIDADE_ACIDENTE_TOM,
  STATUS_ACIDENTE_LABEL,
  STATUS_ACIDENTE_TOM,
  TIPO_ACIDENTE_LABEL,
  TIPO_ACIDENTE_TOM,
  formatarDataHoraBr,
  formatarGrupoAnatomico,
} from '../../utils/acidentes'
import { formatarNumero } from '../../utils/dashboard'

interface DrawerDetalhesAcidenteProps {
  acidente: Acidente | null
  onFechar: () => void
  onAtualizado: (atualizado: Acidente) => void
}

const EIXOS_ISHIKAWA: ReadonlyArray<{ chave: string; rotulo: string }> = [
  { chave: 'metodo', rotulo: 'Método' },
  { chave: 'maquina', rotulo: 'Máquina' },
  { chave: 'material', rotulo: 'Material' },
  { chave: 'maoDeObra', rotulo: 'Mão de Obra' },
  { chave: 'meioAmbiente', rotulo: 'Meio Ambiente' },
  { chave: 'medida', rotulo: 'Medida' },
]

export function DrawerDetalhesAcidente({ acidente, onFechar, onAtualizado }: DrawerDetalhesAcidenteProps) {
  const [modoAnalise, setModoAnalise] = useState(false)
  const [categoriaCausaRaiz, setCategoriaCausaRaiz] = useState('')
  const [cincoPorquesTexto, setCincoPorquesTexto] = useState('')
  const [ishikawa, setIshikawa] = useState<Record<string, string>>({})
  const [resumoAcoesCorretivas, setResumoAcoesCorretivas] = useState('')
  const [novoStatus, setNovoStatus] = useState<StatusAcidente>('ACTION_PLAN_OPEN')
  const [erroAnalise, setErroAnalise] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!acidente) return
    setModoAnalise(false)
    setErroAnalise(null)
    setSalvando(false)
    setCategoriaCausaRaiz(acidente.analiseHolistica?.categoriaCausaRaiz ?? '')
    setCincoPorquesTexto((acidente.analiseHolistica?.cincoPorques ?? []).join('\n'))
    setIshikawa(acidente.analiseHolistica?.ishikawa ?? {})
    setResumoAcoesCorretivas(acidente.analiseHolistica?.resumoAcoesCorretivas ?? '')
    setNovoStatus(acidente.status)
  }, [acidente])

  useEffect(() => {
    if (!acidente) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [acidente, salvando, onFechar])

  const aoSalvarAnalise = async (e: FormEvent) => {
    e.preventDefault()
    if (!acidente || salvando) return

    const listaPorques = cincoPorquesTexto
      .split('\n')
      .map((linha) => linha.trim())
      .filter(Boolean)

    if (!categoriaCausaRaiz.trim() || listaPorques.length === 0 || !resumoAcoesCorretivas.trim()) {
      setErroAnalise('Preencha a categoria da causa raiz, ao menos um "Porquê" e o resumo das ações corretivas.')
      return
    }

    const ishikawaLimpo: Record<string, string> = {}
    for (const [k, v] of Object.entries(ishikawa)) {
      if (v.trim()) ishikawaLimpo[k] = v.trim()
    }

    setSalvando(true)
    setErroAnalise(null)

    try {
      const atualizado = await salvarAnaliseHolistica(acidente.id, {
        categoriaCausaRaiz: categoriaCausaRaiz.trim(),
        cincoPorques: listaPorques,
        ishikawa: ishikawaLimpo,
        resumoAcoesCorretivas: resumoAcoesCorretivas.trim(),
        novoStatus,
      })
      onAtualizado(atualizado)
      setModoAnalise(false)
    } catch (err) {
      setErroAnalise(getErrorMessage(err))
    } finally {
      setSalvando(false)
    }
  }

  const inputCls =
    'mt-1 block w-full rounded-xl border border-line bg-subcard px-3 py-2 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  return (
    <AnimatePresence>
      {acidente && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-drawer-acidente"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !salvando && onFechar()}
            className="fixed inset-0 bg-[#061326]/60 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={AlertTriangle} cor="red" />
                <div>
                  <h2 id="titulo-drawer-acidente" className="text-lg font-bold tracking-tight text-main">
                    Detalhes da Ocorrência
                  </h2>
                  <p className="flex items-center gap-1 font-mono text-xs text-muted tabular-nums">
                    <Hash className="h-3.5 w-3.5" />
                    {acidente.numeroProtocolo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onFechar}
                disabled={salvando}
                aria-label="Fechar detalhes"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Corpo */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Badges de classificação e status */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge tom={TIPO_ACIDENTE_TOM[acidente.tipoAcidente]}>
                  {TIPO_ACIDENTE_LABEL[acidente.tipoAcidente]}
                </Badge>
                <Badge tom={GRAVIDADE_ACIDENTE_TOM[acidente.gravidade]}>
                  {GRAVIDADE_ACIDENTE_LABEL[acidente.gravidade]}
                </Badge>
                <Badge tom={STATUS_ACIDENTE_TOM[acidente.status]}>
                  {STATUS_ACIDENTE_LABEL[acidente.status]}
                </Badge>
              </div>

              {/* Colaborador e dados principais */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-subcard p-3.5 sm:col-span-2">
                  <IconBox icon={User} cor="sky" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Colaborador Envolvido</p>
                    <p className="mt-0.5 text-sm font-bold text-main">{acidente.nomeColaborador}</p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
                      <span className="font-mono">{acidente.matriculaColaborador}</span> ·{' '}
                      {formatarNumero(acidente.diasCasaNoAcidente)} dias de casa na ocorrência
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3.5">
                  <IconBox icon={Calendar} cor="amber" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Data e Hora</p>
                    <p className="mt-0.5 text-sm font-semibold text-main tabular-nums">
                      {formatarDataHoraBr(acidente.dataHoraOcorrencia)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3.5">
                  <IconBox icon={Building2} cor="slate" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Setor da Ocorrência</p>
                    <p className="mt-0.5 text-sm font-semibold text-main">{acidente.nomeSetorOcorrencia}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3.5">
                  <IconBox icon={Activity} cor="red" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Parte do Corpo</p>
                    <p className="mt-0.5 text-sm font-semibold text-main">
                      {acidente.parteCorpoAtingida ?? 'Não aplicável'}
                    </p>
                    {acidente.grupoAnatomico && (
                      <p className="mt-0.5 text-xs text-muted">{formatarGrupoAnatomico(acidente.grupoAnatomico)}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3.5">
                  <IconBox icon={FileText} cor="emerald" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Comunicação (CAT)</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-main tabular-nums">
                      {acidente.numeroCat ?? 'Não emitida'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Descrição integral */}
              <div className="rounded-2xl border border-line bg-subcard p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Descrição da Ocorrência</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-main">{acidente.descricao}</p>
              </div>

              {/* Seção de Investigação / Análise Holística */}
              <div className="rounded-2xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SearchCheck className="h-4 w-4 text-accent" />
                    <h3 className="text-sm font-bold text-main">Análise Holística &amp; Causa Raiz</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModoAnalise((v) => !v)}
                    className="rounded-full border border-line bg-subcard px-3.5 py-1 text-xs font-semibold text-main transition-colors hover:border-line-strong"
                  >
                    {modoAnalise
                      ? 'Cancelar edição'
                      : acidente.analiseHolistica
                        ? 'Atualizar análise / status'
                        : 'Registrar investigação'}
                  </button>
                </div>

                {!modoAnalise && !acidente.analiseHolistica && (
                  <p className="mt-3 text-xs text-muted">
                    Nenhuma análise de causa raiz (5 Porquês / Ishikawa) registrada para esta ocorrência até o momento.
                  </p>
                )}

                {!modoAnalise && acidente.analiseHolistica && (
                  <div className="mt-4 space-y-3.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">Causa Raiz:</span>
                      <Badge tom="info">{acidente.analiseHolistica.categoriaCausaRaiz}</Badge>
                    </div>

                    {acidente.analiseHolistica.cincoPorques.length > 0 && (
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted">5 Porquês</p>
                        <ul className="mt-1.5 space-y-1 rounded-xl bg-subcard p-3 text-xs text-body">
                          {acidente.analiseHolistica.cincoPorques.map((item, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {Object.keys(acidente.analiseHolistica.ishikawa ?? {}).length > 0 && (
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted">
                          Diagrama de Ishikawa (6M)
                        </p>
                        <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {Object.entries(acidente.analiseHolistica.ishikawa).map(([fator, detalhe]) => (
                            <div key={fator} className="rounded-xl bg-subcard px-3 py-2 text-xs">
                              <span className="font-bold capitalize text-main">{fator}: </span>
                              <span className="text-body">{detalhe}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-success/25 bg-mint p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-mint-text">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Plano de Ações Corretivas
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-main">
                        {acidente.analiseHolistica.resumoAcoesCorretivas}
                      </p>
                    </div>
                  </div>
                )}

                {modoAnalise && (
                  <form onSubmit={aoSalvarAnalise} className="mt-4 space-y-3">
                    {erroAnalise && (
                      <div className="flex items-start gap-2 rounded-xl border border-risk/25 bg-risk-bg p-3 text-xs font-medium text-risk">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{erroAnalise}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-medium uppercase tracking-wide text-muted">
                          Categoria Causa Raiz *
                        </span>
                        <input
                          type="text"
                          value={categoriaCausaRaiz}
                          onChange={(e) => setCategoriaCausaRaiz(e.target.value)}
                          placeholder="Ex.: PROCEDIMENTO, EQUIPAMENTO..."
                          className={inputCls}
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs font-medium uppercase tracking-wide text-muted">
                          Status da Ocorrência *
                        </span>
                        <select
                          value={novoStatus}
                          onChange={(e) => setNovoStatus(e.target.value as StatusAcidente)}
                          className={inputCls}
                        >
                          <option value="UNDER_INVESTIGATION">Em Investigação</option>
                          <option value="ACTION_PLAN_OPEN">Plano de Ação Aberto</option>
                          <option value="CLOSED">Encerrado</option>
                        </select>
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">
                        5 Porquês (um por linha) *
                      </span>
                      <textarea
                        rows={3}
                        value={cincoPorquesTexto}
                        onChange={(e) => setCincoPorquesTexto(e.target.value)}
                        placeholder={'1. Por que ocorreu?\n2. Por que a condição existia?\n3. Causa sistêmica...'}
                        className={inputCls}
                      />
                    </label>

                    <div>
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">
                        Fatores Ishikawa (opcional)
                      </span>
                      <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {EIXOS_ISHIKAWA.map(({ chave, rotulo }) => (
                          <input
                            key={chave}
                            type="text"
                            value={ishikawa[chave] ?? ''}
                            onChange={(e) => setIshikawa((prev) => ({ ...prev, [chave]: e.target.value }))}
                            placeholder={`${rotulo}...`}
                            className="rounded-xl border border-line bg-subcard px-3 py-2 text-xs text-main outline-none focus:border-accent"
                          />
                        ))}
                      </div>
                    </div>

                    <label className="block">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">
                        Resumo das Ações Corretivas *
                      </span>
                      <textarea
                        rows={2}
                        value={resumoAcoesCorretivas}
                        onChange={(e) => setResumoAcoesCorretivas(e.target.value)}
                        placeholder="Descreva as medidas corretivas e preventivas definidas..."
                        className={inputCls}
                      />
                    </label>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={salvando}
                        className="inline-flex items-center gap-2 rounded-full bg-anchor px-4 py-2 text-xs font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:opacity-60"
                      >
                        {salvando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {salvando ? 'Salvando...' : 'Salvar Investigação'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Rodapé */}
            <div className="border-t border-line px-6 py-4">
              <button
                type="button"
                onClick={onFechar}
                disabled={salvando}
                className="w-full rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong disabled:opacity-50"
              >
                Fechar
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
