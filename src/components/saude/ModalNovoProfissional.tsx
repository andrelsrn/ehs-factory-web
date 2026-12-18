import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Loader2, Stethoscope, X } from 'lucide-react'
import { criarMembroEquipeMedica, getErrorMessage, getFieldErrors } from '../../services/api'
import type { EspecialidadeMedica, MembroEquipeMedica } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { ESPECIALIDADES_OPCOES } from '../../utils/saude'

interface ModalNovoProfissionalProps {
  aberto: boolean
  onFechar: () => void
  onSucesso: (membro: MembroEquipeMedica) => void
}

interface FormProfissionalState {
  nomeCompleto: string
  registroConselho: string
  especialidade: EspecialidadeMedica
}

const ESTADO_INICIAL: FormProfissionalState = {
  nomeCompleto: '',
  registroConselho: '',
  especialidade: 'OCCUPATIONAL_MEDICINE',
}

export function ModalNovoProfissional({ aberto, onFechar, onSucesso }: ModalNovoProfissionalProps) {
  const [form, setForm] = useState<FormProfissionalState>(ESTADO_INICIAL)
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setForm(ESTADO_INICIAL)
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
  }, [aberto])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormProfissionalState>(campo: K, valor: FormProfissionalState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const nome = form.nomeCompleto.trim()
    const registro = form.registroConselho.trim()

    if (!nome) erros.nomeCompleto = 'Informe o nome completo do profissional.'
    else if (nome.length > 150) erros.nomeCompleto = 'O nome deve ter no máximo 150 caracteres.'

    if (!registro) erros.registroConselho = 'Informe o registro no conselho (CRM, COREN, CRFa ou CRP).'
    else if (registro.length > 40) erros.registroConselho = 'O registro deve ter no máximo 40 caracteres.'

    if (!form.especialidade) erros.especialidade = 'Selecione a especialidade.'

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de cadastrar o profissional.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criado = await criarMembroEquipeMedica({
        nomeCompleto: form.nomeCompleto.trim(),
        registroConselho: form.registroConselho.trim().toUpperCase(),
        especialidade: form.especialidade,
      })
      onSucesso(criado)
      onFechar()
    } catch (err) {
      setErroGeral(getErrorMessage(err))
      const errosBackend = getFieldErrors(err)
      if (Object.keys(errosBackend).length > 0) {
        setErrosCampo(errosBackend)
      }
    } finally {
      setEnviando(false)
    }
  }

  const inputBase =
    'mt-1 block w-full rounded-xl border bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

  const classeInput = (campo: string) =>
    `${inputBase} ${errosCampo[campo] ? 'border-risk focus:border-risk focus:ring-risk/20' : 'border-line'}`

  return (
    <AnimatePresence>
      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-novo-profissional"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !enviando && onFechar()}
            className="fixed inset-0 bg-[#061326]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={Stethoscope} cor="sky" />
                <div>
                  <h2 id="titulo-modal-novo-profissional" className="text-lg font-bold tracking-tight text-main">
                    Cadastrar Profissional de Saúde
                  </h2>
                  <p className="text-xs text-muted">Integre médicos e equipe clínica ao SESMT / PCMSO.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onFechar}
                disabled={enviando}
                aria-label="Fechar modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={aoEnviar} noValidate className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
              {erroGeral && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erroGeral}</span>
                </div>
              )}

              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Nome Completo *</span>
                  <input
                    type="text"
                    maxLength={150}
                    value={form.nomeCompleto}
                    onChange={(e) => atualizarCampo('nomeCompleto', e.target.value)}
                    placeholder="Ex.: Dra. Mariana Costa"
                    className={classeInput('nomeCompleto')}
                  />
                  {errosCampo.nomeCompleto && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.nomeCompleto}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Registro no Conselho (CRM / COREN / CRFa / CRP) *
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.registroConselho}
                    onChange={(e) => atualizarCampo('registroConselho', e.target.value)}
                    placeholder="Ex.: CRM-SP-104592"
                    className={`${classeInput('registroConselho')} font-mono uppercase`}
                  />
                  {errosCampo.registroConselho && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.registroConselho}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Especialidade *</span>
                  <select
                    value={form.especialidade}
                    onChange={(e) => atualizarCampo('especialidade', e.target.value as EspecialidadeMedica)}
                    className={classeInput('especialidade')}
                  >
                    {ESPECIALIDADES_OPCOES.map((esp) => (
                      <option key={esp.valor} value={esp.valor}>
                        {esp.rotulo}
                      </option>
                    ))}
                  </select>
                  {errosCampo.especialidade && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.especialidade}</span>
                  )}
                </label>
              </div>

              {/* Rodapé */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onFechar}
                  disabled={enviando}
                  className="rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main transition-colors hover:border-line-strong disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {enviando ? 'Cadastrando...' : 'Cadastrar Profissional'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
