import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, BookOpenCheck, Loader2, X } from 'lucide-react'
import {
  criarTreinamentoCatalogo,
  getErrorMessage,
  getFieldErrors,
} from '../../services/api'
import type { TreinamentoCatalogo } from '../../services/api'
import { IconBox } from '../ui/IconBox'

interface ModalNovaNrProps {
  aberto: boolean
  onFechar: () => void
  onSucesso: (criado: TreinamentoCatalogo) => void
}

interface FormState {
  codigoNr: string
  nome: string
  validadeMeses: string
  cargaHorariaHoras: string
}

const ESTADO_INICIAL: FormState = {
  codigoNr: '',
  nome: '',
  validadeMeses: '24',
  cargaHorariaHoras: '8',
}

export function ModalNovaNr({ aberto, onFechar, onSucesso }: ModalNovaNrProps) {
  const [form, setForm] = useState<FormState>(ESTADO_INICIAL)
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setForm(ESTADO_INICIAL)
    setErrosCampo({})
    setErroApi(null)
  }, [aberto])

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
    const codigo = form.codigoNr.trim()
    const nome = form.nome.trim()
    const validade = Number(form.validadeMeses)
    const carga = Number(form.cargaHorariaHoras)

    if (!codigo) erros.codigoNr = 'Informe o código da NR (ex.: NR-35).'
    else if (codigo.length > 30) erros.codigoNr = 'Máximo de 30 caracteres.'

    if (!nome) erros.nome = 'Informe o nome do treinamento.'
    else if (nome.length > 150) erros.nome = 'Máximo de 150 caracteres.'

    if (!Number.isInteger(validade) || validade <= 0) {
      erros.validadeMeses = 'Informe um número inteiro maior que zero.'
    }

    if (!Number.isInteger(carga) || carga <= 0) {
      erros.cargaHorariaHoras = 'Informe uma carga horária válida (maior que zero).'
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
      const criado = await criarTreinamentoCatalogo({
        codigoNr: form.codigoNr.trim().toUpperCase(),
        nome: form.nome.trim(),
        validadeMeses: Number(form.validadeMeses),
        cargaHorariaHoras: Number(form.cargaHorariaHoras),
      })
      onSucesso(criado)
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
          aria-labelledby="titulo-modal-nova-nr"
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
                <IconBox icon={BookOpenCheck} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-nova-nr" className="text-lg font-bold tracking-tight text-main">
                    Nova NR no Catálogo
                  </h2>
                  <p className="text-xs text-muted">
                    Cadastre a norma regulamentadora, validade e carga horária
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
                  htmlFor="nr-codigo"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Código da NR *
                </label>
                <input
                  id="nr-codigo"
                  type="text"
                  maxLength={30}
                  value={form.codigoNr}
                  onChange={(e) => atualizar('codigoNr', e.target.value)}
                  placeholder="Ex.: NR-35"
                  disabled={salvando}
                  className={`${inputCls('codigoNr')} font-mono uppercase`}
                />
                {errosCampo.codigoNr && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.codigoNr}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="nr-nome"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                >
                  Nome do Treinamento *
                </label>
                <input
                  id="nr-nome"
                  type="text"
                  maxLength={150}
                  value={form.nome}
                  onChange={(e) => atualizar('nome', e.target.value)}
                  placeholder="Ex.: Trabalho em Altura"
                  disabled={salvando}
                  className={inputCls('nome')}
                />
                {errosCampo.nome && (
                  <p className="mt-1 text-xs font-medium text-risk">{errosCampo.nome}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nr-validade"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                  >
                    Validade (meses) *
                  </label>
                  <input
                    id="nr-validade"
                    type="number"
                    min={1}
                    step={1}
                    value={form.validadeMeses}
                    onChange={(e) => atualizar('validadeMeses', e.target.value)}
                    disabled={salvando}
                    className={`${inputCls('validadeMeses')} tabular-nums`}
                  />
                  {errosCampo.validadeMeses && (
                    <p className="mt-1 text-xs font-medium text-risk">{errosCampo.validadeMeses}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="nr-carga"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
                  >
                    Carga Horária (horas) *
                  </label>
                  <input
                    id="nr-carga"
                    type="number"
                    min={1}
                    step={1}
                    value={form.cargaHorariaHoras}
                    onChange={(e) => atualizar('cargaHorariaHoras', e.target.value)}
                    disabled={salvando}
                    className={`${inputCls('cargaHorariaHoras')} tabular-nums`}
                  />
                  {errosCampo.cargaHorariaHoras && (
                    <p className="mt-1 text-xs font-medium text-risk">{errosCampo.cargaHorariaHoras}</p>
                  )}
                </div>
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
                  disabled={salvando}
                  className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 disabled:opacity-70"
                >
                  {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {salvando ? 'Salvando...' : 'Salvar NR'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
