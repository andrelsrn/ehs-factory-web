import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Loader2, RefreshCw, UserCheck, X } from 'lucide-react'
import {
  criarCandidatoAdmissional,
  getErrorMessage,
  getFieldErrors,
  getSetores,
} from '../../services/api'
import type { MembroEquipeMedica, ProntuarioCompleto, Setor } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { TURNOS_PADRAO, apenasDigitos, mascararCpf } from '../../utils/colaboradores'
import { agoraDatetimeLocal, normalizarDataHoraIso } from '../../utils/acidentes'
import { ESPECIALIDADE_MEDICA_LABEL } from '../../utils/saude'

interface ModalNovoCandidatoProps {
  aberto: boolean
  equipeMedica: MembroEquipeMedica[]
  onFechar: () => void
  onSucesso: (prontuario: ProntuarioCompleto) => void
}

interface FormCandidatoState {
  nomeCompleto: string
  cpf: string
  cargo: string
  turnoSelect: string
  turnoCustom: string
  setorId: string
  dataAdmissaoPrevista: string
  medicoId: string
  agendadaPara: string
}

const ESTADO_INICIAL: FormCandidatoState = {
  nomeCompleto: '',
  cpf: '',
  cargo: '',
  turnoSelect: 'T1',
  turnoCustom: '',
  setorId: '',
  dataAdmissaoPrevista: '',
  medicoId: '',
  agendadaPara: '',
}

export function ModalNovoCandidato({
  aberto,
  equipeMedica,
  onFechar,
  onSucesso,
}: ModalNovoCandidatoProps) {
  const [setores, setSetores] = useState<Setor[]>([])
  const [carregandoSetores, setCarregandoSetores] = useState(false)
  const [erroSetores, setErroSetores] = useState<string | null>(null)

  const [form, setForm] = useState<FormCandidatoState>(ESTADO_INICIAL)
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarSetoresLista = useCallback(async () => {
    setCarregandoSetores(true)
    setErroSetores(null)
    try {
      setSetores(await getSetores())
    } catch (e) {
      setErroSetores(getErrorMessage(e))
    } finally {
      setCarregandoSetores(false)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    setForm(ESTADO_INICIAL)
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarSetoresLista()
  }, [aberto, carregarSetoresLista])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormCandidatoState>(campo: K, valor: FormCandidatoState[K]) => {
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

  const profissionaisAtivos = equipeMedica.filter((m) => m.ativo !== false)

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const nome = form.nomeCompleto.trim()
    const cpfDigitos = apenasDigitos(form.cpf)
    const cargo = form.cargo.trim()
    const turno = form.turnoSelect === 'OUTRO' ? form.turnoCustom.trim() : form.turnoSelect

    if (!nome) erros.nomeCompleto = 'Informe o nome completo do candidato.'
    else if (nome.length > 150) erros.nomeCompleto = 'O nome deve ter no máximo 150 caracteres.'

    if (!cpfDigitos) erros.cpf = 'Informe o CPF.'
    else if (cpfDigitos.length !== 11) erros.cpf = 'O CPF deve conter exatamente 11 dígitos numéricos.'

    if (!cargo) erros.cargo = 'Informe o cargo pretendido.'
    else if (cargo.length > 100) erros.cargo = 'O cargo deve ter no máximo 100 caracteres.'

    if (!turno) erros.turno = 'Informe o turno.'
    if (!form.setorId) erros.setorId = 'Selecione o setor.'

    if (form.agendadaPara && !form.medicoId) {
      erros.medicoId = 'Selecione o médico responsável para agendar o ASO Admissional.'
    }
    if (form.medicoId && !form.agendadaPara) {
      erros.agendadaPara = 'Informe a data e hora futura para o ASO Admissional.'
    }
    if (form.agendadaPara) {
      const ts = new Date(form.agendadaPara).getTime()
      if (Number.isNaN(ts) || ts <= Date.now()) {
        erros.agendadaPara = 'A data e hora do ASO Admissional devem ser futuras.'
      }
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de registrar o candidato.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    const turnoFinal = form.turnoSelect === 'OUTRO' ? form.turnoCustom.trim() : form.turnoSelect

    try {
      const prontuario = await criarCandidatoAdmissional({
        nomeCompleto: form.nomeCompleto.trim(),
        cpf: apenasDigitos(form.cpf),
        cargo: form.cargo.trim(),
        turno: turnoFinal,
        setorId: form.setorId,
        dataAdmissaoPrevista: form.dataAdmissaoPrevista || undefined,
        medicoId: form.medicoId || undefined,
        agendadaPara: form.agendadaPara ? normalizarDataHoraIso(form.agendadaPara) : undefined,
      })
      onSucesso(prontuario)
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
          aria-labelledby="titulo-modal-novo-candidato"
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
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={UserCheck} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-novo-candidato" className="text-lg font-bold tracking-tight text-main">
                    Novo Candidato — ASO Admissional
                  </h2>
                  <p className="text-xs text-muted">
                    Pré-cadastro sem matrícula para abertura de prontuário e triagem ocupacional.
                  </p>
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

              {erroSetores && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-warn/25 bg-warn-bg px-4 py-3 text-xs font-medium text-warn">
                  <span>Não foi possível carregar setores: {erroSetores}</span>
                  <button
                    type="button"
                    onClick={() => void carregarSetoresLista()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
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
                    placeholder="Ex.: Rafael Augusto Martins"
                    className={classeInput('nomeCompleto')}
                  />
                  {errosCampo.nomeCompleto && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.nomeCompleto}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">CPF *</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    value={form.cpf}
                    onChange={(e) => atualizarCampo('cpf', mascararCpf(e.target.value))}
                    placeholder="000.000.000-00"
                    className={`${classeInput('cpf')} font-mono tabular-nums`}
                  />
                  {errosCampo.cpf && <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.cpf}</span>}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Cargo Pretendido *</span>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.cargo}
                    onChange={(e) => atualizarCampo('cargo', e.target.value)}
                    placeholder="Ex.: Soldador Industrial"
                    className={classeInput('cargo')}
                  />
                  {errosCampo.cargo && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.cargo}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Setor *</span>
                  <select
                    value={form.setorId}
                    disabled={carregandoSetores}
                    onChange={(e) => atualizarCampo('setorId', e.target.value)}
                    className={classeInput('setorId')}
                  >
                    <option value="">
                      {carregandoSetores ? 'Carregando setores...' : 'Selecione o setor...'}
                    </option>
                    {setores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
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

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Data de Admissão Prevista (opcional)
                  </span>
                  <input
                    type="date"
                    value={form.dataAdmissaoPrevista}
                    onChange={(e) => atualizarCampo('dataAdmissaoPrevista', e.target.value)}
                    className={`${classeInput('dataAdmissaoPrevista')} tabular-nums`}
                  />
                </label>

                {/* Bloco opcional de agendamento imediato do ASO_ADMISSION */}
                <div className="rounded-2xl border border-line bg-subcard/60 p-4 sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-main">
                    Agendar ASO Admissional agora (opcional)
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    A matrícula oficial só será gerada após conclusão do ASO Admissional como Apto.
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">
                        Médico Examinador
                      </span>
                      <select
                        value={form.medicoId}
                        onChange={(e) => atualizarCampo('medicoId', e.target.value)}
                        className={classeInput('medicoId')}
                      >
                        <option value="">Agendar posteriormente</option>
                        {profissionaisAtivos.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nomeCompleto} — {ESPECIALIDADE_MEDICA_LABEL[m.especialidade]}
                          </option>
                        ))}
                      </select>
                      {errosCampo.medicoId && (
                        <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.medicoId}</span>
                      )}
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium uppercase tracking-wide text-muted">
                        Data e Hora (Futura)
                      </span>
                      <input
                        type="datetime-local"
                        min={agoraDatetimeLocal()}
                        value={form.agendadaPara}
                        onChange={(e) => atualizarCampo('agendadaPara', e.target.value)}
                        className={`${classeInput('agendadaPara')} tabular-nums`}
                      />
                      {errosCampo.agendadaPara && (
                        <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.agendadaPara}</span>
                      )}
                    </label>
                  </div>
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
                  {enviando ? 'Registrando...' : 'Registrar Candidato'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
