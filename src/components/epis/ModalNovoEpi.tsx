import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, HardHat, Loader2, X } from 'lucide-react'
import { criarEpi, getErrorMessage, getFieldErrors } from '../../services/api'
import type { Epi } from '../../services/api'
import { IconBox } from '../ui/IconBox'

interface ModalNovoEpiProps {
  aberto: boolean
  onFechar: () => void
  onSucesso: (epi: Epi) => void
}

interface FormState {
  nome: string
  numeroCa: string
  validadeCa: string
  vidaUtilDias: string
  quantidadeEstoque: string
}

const ESTADO_INICIAL: FormState = {
  nome: '',
  numeroCa: '',
  validadeCa: '',
  vidaUtilDias: '30',
  quantidadeEstoque: '10',
}

export function ModalNovoEpi({ aberto, onFechar, onSucesso }: ModalNovoEpiProps) {
  const [form, setForm] = useState<FormState>(ESTADO_INICIAL)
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

  const atualizarCampo = <K extends keyof FormState>(campo: K, valor: FormState[K]) => {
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
    const nome = form.nome.trim()
    const numeroCa = form.numeroCa.trim()
    const vidaUtil = Number(form.vidaUtilDias)
    const estoque = Number(form.quantidadeEstoque)

    if (!nome) erros.nome = 'Informe o nome do EPI.'
    else if (nome.length > 150) erros.nome = 'O nome deve ter no máximo 150 caracteres.'

    if (!numeroCa) erros.numeroCa = 'Informe o número do CA.'
    else if (numeroCa.length > 30) erros.numeroCa = 'O número do CA deve ter no máximo 30 caracteres.'

    if (!form.validadeCa) erros.validadeCa = 'Informe a validade do CA.'

    if (form.vidaUtilDias.trim() === '' || !Number.isInteger(vidaUtil) || vidaUtil < 1) {
      erros.vidaUtilDias = 'A vida útil deve ser um número inteiro maior ou igual a 1 dia.'
    }

    if (form.quantidadeEstoque.trim() === '' || !Number.isInteger(estoque) || estoque < 0) {
      erros.quantidadeEstoque = 'A quantidade em estoque deve ser um número inteiro maior ou igual a 0.'
    }

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de continuar.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const criado = await criarEpi({
        nome: form.nome.trim(),
        numeroCa: form.numeroCa.trim(),
        validadeCa: form.validadeCa,
        vidaUtilDias: Number(form.vidaUtilDias),
        quantidadeEstoque: Number(form.quantidadeEstoque),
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
          aria-labelledby="titulo-modal-novo-epi"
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
            className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-hover"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="flex items-center gap-3">
                <IconBox icon={HardHat} cor="amber" />
                <div>
                  <h2 id="titulo-modal-novo-epi" className="text-lg font-bold tracking-tight text-main">
                    Cadastrar EPI
                  </h2>
                  <p className="text-xs text-muted">Registre o equipamento, validade do CA, vida útil e estoque.</p>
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
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Nome do EPI *</span>
                  <input
                    type="text"
                    maxLength={150}
                    value={form.nome}
                    onChange={(e) => atualizarCampo('nome', e.target.value)}
                    placeholder="Ex.: Luva Anticorte Nível 5"
                    className={classeInput('nome')}
                  />
                  {errosCampo.nome && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.nome}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Nº do CA *</span>
                  <input
                    type="text"
                    maxLength={30}
                    value={form.numeroCa}
                    onChange={(e) => atualizarCampo('numeroCa', e.target.value)}
                    placeholder="Ex.: CA-41234"
                    className={`${classeInput('numeroCa')} font-mono tabular-nums`}
                  />
                  {errosCampo.numeroCa && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.numeroCa}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Validade do CA *</span>
                  <input
                    type="date"
                    value={form.validadeCa}
                    onChange={(e) => atualizarCampo('validadeCa', e.target.value)}
                    className={`${classeInput('validadeCa')} tabular-nums`}
                  />
                  {errosCampo.validadeCa && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.validadeCa}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Vida Útil (dias) *</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={form.vidaUtilDias}
                    onChange={(e) => atualizarCampo('vidaUtilDias', e.target.value)}
                    className={`${classeInput('vidaUtilDias')} tabular-nums`}
                  />
                  {errosCampo.vidaUtilDias && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.vidaUtilDias}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Quantidade em Estoque *
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.quantidadeEstoque}
                    onChange={(e) => atualizarCampo('quantidadeEstoque', e.target.value)}
                    className={`${classeInput('quantidadeEstoque')} tabular-nums`}
                  />
                  {errosCampo.quantidadeEstoque && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.quantidadeEstoque}</span>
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
                  {enviando ? 'Salvando...' : 'Salvar EPI'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
