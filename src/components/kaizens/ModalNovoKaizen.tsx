import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Lightbulb, Loader2, RefreshCw, X } from 'lucide-react'
import { criarKaizen, getColaboradores, getErrorMessage, getFieldErrors } from '../../services/api'
import type { CategoriaKaizen, Colaborador, Kaizen, Setor } from '../../services/api'
import { IconBox } from '../ui/IconBox'
import { CATEGORIAS_KAIZEN_OPCOES } from '../../utils/kaizens'
import { STATUS_COLABORADOR_LABEL } from '../../utils/colaboradores'

interface ModalNovoKaizenProps {
  aberto: boolean
  setores: Setor[]
  onFechar: () => void
  onSucesso: (kaizen: Kaizen) => void
}

interface FormKaizenState {
  titulo: string
  autorId: string
  setorId: string
  categoria: CategoriaKaizen
  pontuacaoErgonomicaAntes: string
  urlImagemAntes: string
  descricaoProblema: string
  solucaoImplementada: string
}

const ESTADO_INICIAL: FormKaizenState = {
  titulo: '',
  autorId: '',
  setorId: '',
  categoria: 'ERGONOMICS',
  pontuacaoErgonomicaAntes: '',
  urlImagemAntes: '',
  descricaoProblema: '',
  solucaoImplementada: '',
}

export function ModalNovoKaizen({ aberto, setores, onFechar, onSucesso }: ModalNovoKaizenProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [carregandoColab, setCarregandoColab] = useState(false)
  const [erroColab, setErroColab] = useState<string | null>(null)

  const [form, setForm] = useState<FormKaizenState>(ESTADO_INICIAL)
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const carregarAutores = useCallback(async () => {
    setCarregandoColab(true)
    setErroColab(null)
    try {
      const pag = await getColaboradores({ page: 0, size: 200 })
      setColaboradores(pag.content ?? [])
    } catch (e) {
      setErroColab(getErrorMessage(e))
    } finally {
      setCarregandoColab(false)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    setForm(ESTADO_INICIAL)
    setErrosCampo({})
    setErroGeral(null)
    setEnviando(false)
    void carregarAutores()
  }, [aberto, carregarAutores])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const atualizarCampo = <K extends keyof FormKaizenState>(campo: K, valor: FormKaizenState[K]) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errosCampo[campo]) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia[campo]
        return copia
      })
    }
  }

  const aoSelecionarAutor = (autorId: string) => {
    const colab = colaboradores.find((c) => c.id === autorId)
    setForm((prev) => ({
      ...prev,
      autorId,
      setorId: prev.setorId || colab?.setorId || '',
    }))
    if (errosCampo.autorId) {
      setErrosCampo((prev) => {
        const copia = { ...prev }
        delete copia.autorId
        return copia
      })
    }
  }

  const validar = (): Record<string, string> => {
    const erros: Record<string, string> = {}
    const titulo = form.titulo.trim()
    const antesStr = form.pontuacaoErgonomicaAntes.trim()

    if (!titulo) erros.titulo = 'Informe o título da melhoria.'
    else if (titulo.length > 150) erros.titulo = 'O título deve ter no máximo 150 caracteres.'

    if (!form.autorId) erros.autorId = 'Selecione o colaborador autor.'
    if (!form.setorId) erros.setorId = 'Selecione o setor beneficiado.'

    if (antesStr !== '') {
      const n = Number(antesStr)
      if (!Number.isInteger(n) || n < 1 || n > 15) {
        erros.pontuacaoErgonomicaAntes = 'A pontuação ergonômica deve ser um número inteiro entre 1 e 15.'
      }
    }

    if (!form.descricaoProblema.trim()) erros.descricaoProblema = 'Descreva o problema ou risco identificado.'
    if (!form.solucaoImplementada.trim()) erros.solucaoImplementada = 'Descreva a solução proposta ou implementada.'

    return erros
  }

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    const errosValidacao = validar()
    if (Object.keys(errosValidacao).length > 0) {
      setErrosCampo(errosValidacao)
      setErroGeral('Verifique os campos destacados antes de salvar o Kaizen.')
      return
    }

    setEnviando(true)
    setErroGeral(null)
    setErrosCampo({})

    const antesNum =
      form.pontuacaoErgonomicaAntes.trim() !== '' ? Number(form.pontuacaoErgonomicaAntes.trim()) : undefined

    try {
      const criado = await criarKaizen({
        titulo: form.titulo.trim(),
        autorId: form.autorId,
        setorId: form.setorId,
        categoria: form.categoria,
        pontuacaoErgonomicaAntes: antesNum,
        urlImagemAntes: form.urlImagemAntes.trim() || undefined,
        descricaoProblema: form.descricaoProblema.trim(),
        solucaoImplementada: form.solucaoImplementada.trim(),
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
          aria-labelledby="titulo-modal-novo-kaizen"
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
                <IconBox icon={Lightbulb} cor="emerald" />
                <div>
                  <h2 id="titulo-modal-novo-kaizen" className="text-lg font-bold tracking-tight text-main">
                    Novo Kaizen de Segurança e Ergonomia
                  </h2>
                  <p className="text-xs text-muted">
                    Registre iniciativas de melhoria contínua, redução ergonômica (REBA) e proteção fabril.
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

              {erroColab && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-warn/25 bg-warn-bg px-4 py-3 text-xs font-medium text-warn">
                  <span>Não foi possível carregar colaboradores: {erroColab}</span>
                  <button
                    type="button"
                    onClick={() => void carregarAutores()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-main"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recarregar
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Título do Kaizen *</span>
                  <input
                    type="text"
                    maxLength={150}
                    value={form.titulo}
                    onChange={(e) => atualizarCampo('titulo', e.target.value)}
                    placeholder="Ex.: Mesa pantográfica para ajuste de altura na montagem"
                    className={classeInput('titulo')}
                  />
                  {errosCampo.titulo && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.titulo}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Autor *</span>
                  <select
                    value={form.autorId}
                    disabled={carregandoColab}
                    onChange={(e) => aoSelecionarAutor(e.target.value)}
                    className={classeInput('autorId')}
                  >
                    <option value="">
                      {carregandoColab ? 'Carregando colaboradores...' : 'Selecione o autor...'}
                    </option>
                    {colaboradores.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeCompleto} ({c.matricula ?? 'Sem matrícula'})
                        {c.status !== 'ACTIVE' ? ` — ${STATUS_COLABORADOR_LABEL[c.status]}` : ''}
                      </option>
                    ))}
                  </select>
                  {errosCampo.autorId && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.autorId}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Setor *</span>
                  <select
                    value={form.setorId}
                    onChange={(e) => atualizarCampo('setorId', e.target.value)}
                    className={classeInput('setorId')}
                  >
                    <option value="">Selecione o setor...</option>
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

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">Categoria *</span>
                  <select
                    value={form.categoria}
                    onChange={(e) => atualizarCampo('categoria', e.target.value as CategoriaKaizen)}
                    className={classeInput('categoria')}
                  >
                    {CATEGORIAS_KAIZEN_OPCOES.map((cat) => (
                      <option key={cat.valor} value={cat.valor}>
                        {cat.rotulo}
                      </option>
                    ))}
                  </select>
                  {errosCampo.categoria && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.categoria}</span>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Pontuação Ergonômica Antes (1–15, opcional)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    step={1}
                    value={form.pontuacaoErgonomicaAntes}
                    onChange={(e) => atualizarCampo('pontuacaoErgonomicaAntes', e.target.value)}
                    placeholder="Ex.: 11 (escala REBA)"
                    className={`${classeInput('pontuacaoErgonomicaAntes')} tabular-nums`}
                  />
                  {errosCampo.pontuacaoErgonomicaAntes && (
                    <span className="mt-1 block text-xs font-medium text-risk">
                      {errosCampo.pontuacaoErgonomicaAntes}
                    </span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    URL da Imagem "Antes" (opcional)
                  </span>
                  <input
                    type="url"
                    value={form.urlImagemAntes}
                    onChange={(e) => atualizarCampo('urlImagemAntes', e.target.value)}
                    placeholder="https://..."
                    className={classeInput('urlImagemAntes')}
                  />
                  {errosCampo.urlImagemAntes && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.urlImagemAntes}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Descrição do Problema / Risco *
                  </span>
                  <textarea
                    rows={3}
                    value={form.descricaoProblema}
                    onChange={(e) => atualizarCampo('descricaoProblema', e.target.value)}
                    placeholder="Descreva a condição insegura, postura inadequada ou esforço repetitivo identificado..."
                    className={classeInput('descricaoProblema')}
                  />
                  {errosCampo.descricaoProblema && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.descricaoProblema}</span>
                  )}
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Solução Proposta / Implementada *
                  </span>
                  <textarea
                    rows={3}
                    value={form.solucaoImplementada}
                    onChange={(e) => atualizarCampo('solucaoImplementada', e.target.value)}
                    placeholder="Descreva a melhoria aplicada e como ela elimina ou reduz o risco..."
                    className={classeInput('solucaoImplementada')}
                  />
                  {errosCampo.solucaoImplementada && (
                    <span className="mt-1 block text-xs font-medium text-risk">{errosCampo.solucaoImplementada}</span>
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
                  {enviando ? 'Salvando...' : 'Cadastrar Kaizen'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
