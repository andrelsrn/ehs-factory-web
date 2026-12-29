import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Award, Loader2, X } from 'lucide-react'
import {
  getErrorMessage,
  getFieldErrors,
  registrarTreinamentoRealizado,
} from '../../services/api'
import type { Colaborador, TreinamentoCatalogo } from '../../services/api'
import { hojeIso } from '../../utils/colaboradores'
import { formatarCargaHoraria, formatarValidadeMeses } from '../../utils/treinamentos'
import { IconBox } from '../ui/IconBox'

interface ModalRegistrarTreinamentoProps {
  aberto: boolean
  colaboradores: Colaborador[]
  catalogo: TreinamentoCatalogo[]
  colaboradorPreSelecionado?: string
  onFechar: () => void
  onSucesso: (colaboradorId: string, treinamentoNome: string) => void
}

interface FormState {
  colaboradorId: string
  treinamentoId: string
  dataRealizacao: string
  nomeInstrutor: string
  urlCertificado: string
}

export function ModalRegistrarTreinamento({
  aberto,
  colaboradores,
  catalogo,
  colaboradorPreSelecionado = '',
  onFechar,
  onSucesso,
}: ModalRegistrarTreinamentoProps) {
  const [form, setForm] = useState<FormState>({
    colaboradorId: colaboradorPreSelecionado,
    treinamentoId: '',
    dataRealizacao: hojeIso(),
    nomeInstrutor: '',
    urlCertificado: '',
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setForm({
      colaboradorId: colaboradorPreSelecionado,
      treinamentoId: '',
      dataRealizacao: hojeIso(),
      nomeInstrutor: '',
      urlCertificado: '',
    })
    setErrosCampo({})
    setErroApi(null)
  }, [aberto, colaboradorPreSelecionado])

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvando) onFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberto, salvando, onFechar])

  const atualizar = (campo: keyof FormState, valor: string) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
    if (erroApi) setErroApi(null)
  }

  const validar = (): boolean => {
    const erros: Record<string, string> = {}
    if (!form.colaboradorId) erros.colaboradorId = 'Selecione o colaborador.'
    if (!form.treinamentoId) erros.treinamentoId = 'Selecione a NR / treinamento.'
    if (!form.dataRealizacao) {
      erros.dataRealizacao = 'Informe a data de realização.'
    } else if (form.dataRealizacao > hojeIso()) {
      erros.dataRealizacao = 'A data de realização não pode ser futura.'
    }

    const url = form.urlCertificado.trim()
    if (url && !/^https?:\/\/.+/i.test(url)) {
      erros.urlCertificado = 'Informe uma URL válida iniciando com http:// ou https://.'
    }

    setErrosCampo(erros)
    return Object.keys(erros).length === 0
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validar()) return

    setSalvando(true)
    setErroApi(null)
    try {
      await registrarTreinamentoRealizado({
        colaboradorId: form.colaboradorId,
        treinamentoId: form.treinamentoId,
        dataRealizacao: form.dataRealizacao,
        nomeInstrutor: form.nomeInstrutor.trim() || undefined,
        urlCertificado: form.urlCertificado.trim() || undefined,
      })
      const nrSelecionada = catalogo.find((t) => t.id === form.treinamentoId)
      const rotulo = nrSelecionada
        ? `${nrSelecionada.codigoNr} — ${nrSelecionada.nome}`
        : 'Treinamento'
      onSucesso(form.colaboradorId, rotulo)
      onFechar()
    } catch (err) {
      setErroApi(getErrorMessage(err))
      const campos = getFieldErrors(err)
      if (Object.keys(campos).length > 0) {
        setErrosCampo((prev) => ({ ...prev, ...campos }))
      }
    } finally {
      setSalvando(false)
    }
  }

  const inputCls = (campo: keyof FormState) =>
    `w-full rounded-xl border bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:bg-card focus:ring-2 focus:ring-accent/20 ${
      errosCampo[campo] ? 'border-risk' : 'border-line'
    }`

  return (
    <AnimatePresence>
      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-registrar-treinamento"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !salvando && onFechar()}
            className="fixed inset-0 bg-[#061326]/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={Award} cor="sky" />
                <div>
                  <h2
                    id="titulo-modal-registrar-treinamento"
                    className="text-lg font-bold tracking-tight text-main"
                  >
                    Registrar Treinamento
                  </h2>
                  <p className="text-xs text-muted">
                    Adicione uma capacitação concluída à carteirinha digital do colaborador
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={salvando}
                onClick={onFechar}
                aria-label="Fechar modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={handleSubmit} noValidate className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {erroApi && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-xs font-semibold text-risk"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erroApi}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="rt-colaborador"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Colaborador *
                </label>
                <select
                  id="rt-colaborador"
                  value={form.colaboradorId}
                  onChange={(e) => atualizar('colaboradorId', e.target.value)}
                  disabled={salvando}
                  className={inputCls('colaboradorId')}
                >
                  <option value="">Selecione um colaborador...</option>
                  {colaboradores.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeCompleto}
                      {c.matricula ? ` (${c.matricula})` : ''} — {c.nomeSetor}
                    </option>
                  ))}
                </select>
                {errosCampo.colaboradorId && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.colaboradorId}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rt-treinamento"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  NR / Treinamento *
                </label>
                <select
                  id="rt-treinamento"
                  value={form.treinamentoId}
                  onChange={(e) => atualizar('treinamentoId', e.target.value)}
                  disabled={salvando}
                  className={inputCls('treinamentoId')}
                >
                  <option value="">Selecione uma NR do catálogo...</option>
                  {catalogo.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.codigoNr} — {t.nome} ({formatarCargaHoraria(t.cargaHorariaHoras)} ·{' '}
                      {formatarValidadeMeses(t.validadeMeses)})
                    </option>
                  ))}
                </select>
                {errosCampo.treinamentoId && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.treinamentoId}</p>
                )}
                {catalogo.length === 0 && (
                  <p className="mt-1 text-xs text-warn">
                    Nenhuma NR cadastrada ainda. Cadastre na aba Catálogo de NRs.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rt-data"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Data de Realização *
                </label>
                <input
                  id="rt-data"
                  type="date"
                  max={hojeIso()}
                  value={form.dataRealizacao}
                  onChange={(e) => atualizar('dataRealizacao', e.target.value)}
                  disabled={salvando}
                  className={`${inputCls('dataRealizacao')} font-mono tabular-nums`}
                />
                {errosCampo.dataRealizacao && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.dataRealizacao}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rt-instrutor"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Nome do Instrutor (opcional)
                </label>
                <input
                  id="rt-instrutor"
                  type="text"
                  maxLength={120}
                  value={form.nomeInstrutor}
                  onChange={(e) => atualizar('nomeInstrutor', e.target.value)}
                  placeholder="Ex.: Eng. Carlos Eduardo"
                  disabled={salvando}
                  className={inputCls('nomeInstrutor')}
                />
              </div>

              <div>
                <label
                  htmlFor="rt-certificado"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  URL do Certificado (opcional)
                </label>
                <input
                  id="rt-certificado"
                  type="url"
                  value={form.urlCertificado}
                  onChange={(e) => atualizar('urlCertificado', e.target.value)}
                  placeholder="https://..."
                  disabled={salvando}
                  className={inputCls('urlCertificado')}
                />
                {errosCampo.urlCertificado && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.urlCertificado}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={salvando}
                  onClick={onFechar}
                  className="btn-action rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando || catalogo.length === 0}
                  className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 disabled:opacity-70"
                >
                  {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {salvando ? 'Registrando...' : 'Registrar'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
