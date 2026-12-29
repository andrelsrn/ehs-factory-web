import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckSquare, Loader2, TrendingDown, TrendingUp, X } from 'lucide-react'
import { avaliarKaizen, getErrorMessage, getFieldErrors } from '../../services/api'
import type { Kaizen, StatusKaizen } from '../../services/api'
import { Badge } from '../ui/Badge'
import { IconBox } from '../ui/IconBox'
import { STATUS_KAIZEN_OPCOES } from '../../utils/kaizens'
import { calcularReducaoReba, formatarNumero } from '../../utils/format'

interface ModalAvaliarKaizenProps {
  kaizen: Kaizen | null
  onFechar: () => void
  onSucesso: (atualizado: Kaizen) => void
}

export function ModalAvaliarKaizen({ kaizen, onFechar, onSucesso }: ModalAvaliarKaizenProps) {
  const [status, setStatus] = useState<StatusKaizen>('APPROVED')
  const [pontuacaoDepois, setPontuacaoDepois] = useState('')
  const [urlImagemDepois, setUrlImagemDepois] = useState('')

  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!kaizen) return
    setStatus(kaizen.status)
    setPontuacaoDepois(
      kaizen.pontuacaoErgonomicaDepois !== null && kaizen.pontuacaoErgonomicaDepois !== undefined
        ? String(kaizen.pontuacaoErgonomicaDepois)
        : ''
    )
    setUrlImagemDepois(kaizen.urlImagemDepois ?? '')
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
  }, [kaizen])

  useEffect(() => {
    if (!kaizen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [kaizen, enviando, onFechar])

  const isErgonomia = kaizen?.categoria === 'ERGONOMICS'
  const previaReba = (() => {
    if (!kaizen || !isErgonomia || kaizen.pontuacaoErgonomicaAntes === null) return null
    const dep = pontuacaoDepois.trim() !== '' ? Number(pontuacaoDepois.trim()) : NaN
    if (!Number.isInteger(dep) || dep < 1 || dep > 15) return null
    return calcularReducaoReba(kaizen.pontuacaoErgonomicaAntes, dep)
  })()

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!kaizen || enviando) return

    const erros: Record<string, string> = {}
    const depStr = pontuacaoDepois.trim()
    if (depStr !== '') {
      const n = Number(depStr)
      if (!Number.isInteger(n) || n < 1 || n > 15) {
        erros.pontuacaoErgonomicaDepois = 'A pontuação ergonômica "Depois" deve ser um inteiro entre 1 e 15.'
      }
    }

    if (Object.keys(erros).length > 0) {
      setErrosCampo(erros)
      setErroGeral('Corrija os campos destacados antes de salvar a avaliação.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    try {
      const atualizado = await avaliarKaizen(kaizen.id, {
        status,
        pontuacaoErgonomicaDepois: depStr !== '' ? Number(depStr) : undefined,
        urlImagemDepois: urlImagemDepois.trim() || undefined,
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
      {kaizen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-avaliar-kaizen"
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
                <IconBox icon={CheckSquare} cor="sky" />
                <div>
                  <h2 id="titulo-modal-avaliar-kaizen" className="text-lg font-bold tracking-tight text-main">
                    Avaliar / Atualizar Kaizen
                  </h2>
                  <p className="text-xs text-muted">Atualize o status da melhoria e a pontuação ergonômica final.</p>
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
              {/* Referência do Kaizen */}
              <div className="mb-4 rounded-2xl border border-line bg-subcard p-3.5">
                <p className="text-sm font-bold text-main">{kaizen.titulo}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Autor: <strong className="text-body">{kaizen.nomeAutor}</strong> · Setor:{' '}
                  <strong className="text-body">{kaizen.nomeSetor}</strong>
                </p>
                {isErgonomia && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="text-muted">Pontuação REBA Antes:</span>
                    <span className="font-bold text-main">
                      {kaizen.pontuacaoErgonomicaAntes !== null
                        ? `${formatarNumero(kaizen.pontuacaoErgonomicaAntes)} pts`
                        : 'Não informada'}
                    </span>
                    {previaReba && previaReba.reducao !== null && (
                      <Badge tom={previaReba.piora ? 'perigo' : previaReba.melhora ? 'sucesso' : 'neutro'}>
                        {previaReba.piora ? (
                          <TrendingUp className="mr-1 h-3 w-3" />
                        ) : previaReba.melhora ? (
                          <TrendingDown className="mr-1 h-3 w-3" />
                        ) : null}
                        {previaReba.deltaRotulo} REBA{previaReba.piora ? ' · Piora' : ''}
                      </Badge>
                    )}
                  </div>
                )}
              </div>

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
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Status da Melhoria *</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StatusKaizen)}
                    className={classeInput('status')}
                  >
                    {STATUS_KAIZEN_OPCOES.map((op) => (
                      <option key={op.valor} value={op.valor}>
                        {op.rotulo}
                      </option>
                    ))}
                  </select>
                </label>

                {isErgonomia && (
                  <label className="block">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Pontuação Ergonômica Depois (1–15, opcional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      step={1}
                      value={pontuacaoDepois}
                      onChange={(e) => {
                        setPontuacaoDepois(e.target.value)
                        if (errosCampo.pontuacaoErgonomicaDepois) {
                          setErrosCampo((prev) => {
                            const copia = { ...prev }
                            delete copia.pontuacaoErgonomicaDepois
                            return copia
                          })
                        }
                      }}
                      placeholder="Ex.: 4 (escala REBA após melhoria)"
                      className={`${classeInput('pontuacaoErgonomicaDepois')} tabular-nums`}
                    />
                    {errosCampo.pontuacaoErgonomicaDepois && (
                      <span className="mt-1 block text-xs font-medium text-risk">
                        {errosCampo.pontuacaoErgonomicaDepois}
                      </span>
                    )}
                  </label>
                )}

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    URL da Imagem "Depois" (opcional)
                  </span>
                  <input
                    type="url"
                    value={urlImagemDepois}
                    onChange={(e) => setUrlImagemDepois(e.target.value)}
                    placeholder="https://..."
                    className={classeInput('urlImagemDepois')}
                  />
                  {errosCampo.urlImagemDepois && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.urlImagemDepois}</span>
                  )}
                </label>
              </div>

              {/* Rodapé */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onFechar}
                  disabled={enviando}
                  className="btn-action rounded-full border border-line bg-subcard px-5 py-2.5 text-[13px] font-semibold text-main hover:border-line-strong disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="btn-action inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text hover:opacity-95 disabled:opacity-60"
                >
                  {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {enviando ? 'Salvando...' : 'Salvar Avaliação'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
