import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Loader2, Pencil, X } from 'lucide-react'
import { atualizarColaborador, getErrorMessage, getFieldErrors } from '../../services/api'
import type { Colaborador, Setor, StatusColaborador } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { TURNOS_PADRAO, hojeIso } from '../../utils/colaboradores'

interface ModalEditarColaboradorProps {
  colaborador: Colaborador | null
  setores: Setor[]
  onFechar: () => void
  onSucesso: (atualizado: Colaborador) => void
}

interface FormEditState {
  nomeCompleto: string
  dataAdmissao: string
  cargo: string
  turnoSelect: string
  turnoCustom: string
  setorId: string
  status: StatusColaborador
}

function criarEstado(colab: Colaborador): FormEditState {
  const turnoPadrao = (TURNOS_PADRAO as readonly string[]).includes(colab.turno)
  return {
    nomeCompleto: colab.nomeCompleto,
    dataAdmissao: colab.dataAdmissao ? colab.dataAdmissao.slice(0, 10) : '',
    cargo: colab.cargo,
    turnoSelect: turnoPadrao ? colab.turno : 'OUTRO',
    turnoCustom: turnoPadrao ? '' : colab.turno,
    setorId: colab.setorId,
    status: colab.status,
  }
}

export function ModalEditarColaborador({ colaborador, setores, onFechar, onSucesso }: ModalEditarColaboradorProps) {
  const [form, setForm] = useState<FormEditState>({
    nomeCompleto: '',
    dataAdmissao: '',
    cargo: '',
    turnoSelect: 'T1',
    turnoCustom: '',
    setorId: '',
    status: 'ACTIVE',
  })
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const hoje = hojeIso()

  useEffect(() => {
    if (!colaborador) return
    setForm(criarEstado(colaborador))
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
  }, [colaborador])

  useEffect(() => {
    if (!colaborador) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [colaborador, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormEditState>(campo: K, valor: FormEditState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    const chaveErro = campo === 'turnoSelect' || campo === 'turnoCustom' ? 'turno' : campo
    if (errosCampo[chaveErro]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[chaveErro]
        return copia
      })
    }
  }

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const nome = form.nomeCompleto.trim()
    const cargo = form.cargo.trim()
    const turno = form.turnoSelect === 'OUTRO' ? form.turnoCustom.trim() : form.turnoSelect

    if (!nome) erros.nomeCompleto = 'Informe o nome completo.'
    else if (nome.length > 150) erros.nomeCompleto = 'O nome deve ter no máximo 150 caracteres.'

    if (!form.dataAdmissao) erros.dataAdmissao = 'Informe a data de admissão.'
    else if (form.dataAdmissao > hoje) erros.dataAdmissao = 'A data de admissão não pode ser futura.'

    if (!cargo) erros.cargo = 'Informe o cargo.'
    else if (cargo.length > 100) erros.cargo = 'O cargo deve ter no máximo 100 caracteres.'

    if (!turno) erros.turno = 'Informe o turno.'

    if (!form.setorId) erros.setorId = 'Selecione o setor.'

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!colaborador || enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de continuar.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    const turnoFinal = form.turnoSelect === 'OUTRO' ? form.turnoCustom.trim() : form.turnoSelect

    try {
      const atualizado = await atualizarColaborador(colaborador.id, {
        nomeCompleto: form.nomeCompleto.trim(),
        dataAdmissao: form.dataAdmissao,
        cargo: form.cargo.trim(),
        turno: turnoFinal,
        setorId: form.setorId,
        status: form.status,
      })
      onSucesso(atualizado)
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
      {colaborador && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-editar-colaborador"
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
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={Pencil} cor="amber" />
                <div>
                  <h2 id="titulo-modal-editar-colaborador" className="text-lg font-bold tracking-tight text-main">
                    Editar Colaborador
                  </h2>
                  <p className="text-xs text-muted">Atualize os dados cadastrais, setor, turno ou status.</p>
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Nome Completo *</span>
                  <input
                    type="text"
                    maxLength={150}
                    value={form.nomeCompleto}
                    onChange={(e) => atualizarCampo('nomeCompleto', e.target.value)}
                    className={classeInput('nomeCompleto')}
                  />
                  {errosCampo.nomeCompleto && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.nomeCompleto}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Matrícula</span>
                  <input
                    type="text"
                    disabled
                    value={colaborador.matricula ?? 'Sem matrícula'}
                    className={`${inputBase} cursor-not-allowed border-line font-mono text-muted tabular-nums opacity-75`}
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Status *</span>
                  <select
                    value={form.status}
                    onChange={(e) => atualizarCampo('status', e.target.value as StatusColaborador)}
                    className={classeInput('status')}
                  >
                    <option value="ACTIVE">Ativo</option>
                    <option value="PRE_ADMISSION">Pré-admissão</option>
                    <option value="ON_LEAVE">Afastado</option>
                    <option value="UNFIT_ADMISSION">Inapto na admissão</option>
                    <option value="TERMINATED">Desligado</option>
                  </select>
                  {errosCampo.status && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.status}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Cargo *</span>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.cargo}
                    onChange={(e) => atualizarCampo('cargo', e.target.value)}
                    className={classeInput('cargo')}
                  />
                  {errosCampo.cargo && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.cargo}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Data de Admissão *</span>
                  <input
                    type="date"
                    max={hoje}
                    value={form.dataAdmissao}
                    onChange={(e) => atualizarCampo('dataAdmissao', e.target.value)}
                    className={`${classeInput('dataAdmissao')} tabular-nums`}
                  />
                  {errosCampo.dataAdmissao && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.dataAdmissao}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Setor *</span>
                  <select
                    value={form.setorId}
                    onChange={(e) => atualizarCampo('setorId', e.target.value)}
                    className={classeInput('setorId')}
                  >
                    <option value="">Selecione um setor...</option>
                    {setores.map((setor) => (
                      <option key={setor.id} value={setor.id}>
                        {setor.nome}
                        {!setor.ativo ? ' (Inativo)' : ''}
                      </option>
                    ))}
                  </select>
                  {errosCampo.setorId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.setorId}</span>
                  )}
                </label>

                <div className="block">
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Turno *</span>
                    <select
                      value={form.turnoSelect}
                      onChange={(e) => atualizarCampo('turnoSelect', e.target.value)}
                      className={classeInput('turno')}
                    >
                      {TURNOS_PADRAO.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                      <option value="OUTRO">Outro (informar)</option>
                    </select>
                  </label>
                  {form.turnoSelect === 'OUTRO' && (
                    <input
                      type="text"
                      maxLength={30}
                      value={form.turnoCustom}
                      onChange={(e) => atualizarCampo('turnoCustom', e.target.value)}
                      placeholder="Informe o turno"
                      className={`${classeInput('turno')} mt-2`}
                    />
                  )}
                  {errosCampo.turno && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.turno}</span>
                  )}
                </div>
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
                  {enviando ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
