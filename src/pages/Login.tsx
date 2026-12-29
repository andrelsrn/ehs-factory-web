import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  Mail,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  Triangle,
  Users,
} from 'lucide-react'
import { rotaInicialPorPapel, useAuth } from '../contexts/auth'
import { getErrorMessage } from '../services/api'
import type { PapelUsuario, ProblemDetail } from '../types/api'
import { useTheme } from '../theme/theme'
import { OrbisMark } from '../components/ui/OrbisLogo'

interface ContaDemo {
  papel: PapelUsuario
  titulo: string
  email: string
  senha: string
  descricao: string
  icon: typeof ShieldCheck
  corIcone: string
  corBordaHover: string
}

const CONTAS_DEMO: ReadonlyArray<ContaDemo> = [
  {
    papel: 'SEGURANCA',
    titulo: 'Segurança',
    email: 'admin@orbis.com',
    senha: 'Orbis@2026',
    descricao: 'SST, EPIs, Acidentes, Kaizens e Pirâmide de Bird (sem CID/prontuário).',
    icon: ShieldCheck,
    corIcone: 'bg-mint text-mint-text',
    corBordaHover: 'hover:border-emerald-500/45',
  },
  {
    papel: 'SAUDE',
    titulo: 'Saúde',
    email: 'saude@orbis.com',
    senha: 'Orbis@2026',
    descricao: 'Saúde Ocupacional, ASOs, Prontuário Digital e CID-10.',
    icon: HeartPulse,
    corIcone: 'bg-sky-500/10 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
    corBordaHover: 'hover:border-sky-500/45',
  },
  {
    papel: 'SUPERVISOR',
    titulo: 'Supervisor',
    email: 'supervisor@orbis.com',
    senha: 'Orbis@2026',
    descricao: 'Visão do próprio setor, observações, acidentes e Carteirinha de NRs.',
    icon: Users,
    corIcone: 'bg-warn-bg text-warn',
    corBordaHover: 'hover:border-amber-500/45',
  },
]

export default function Login() {
  const { user, isAuthenticated, loading, login } = useAuth()
  const { tema, definirTema } = useTheme()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessaoExpirada = searchParams.get('expirada') === '1'

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [demoCarregando, setDemoCarregando] = useState<PapelUsuario | null>(null)

  if (isAuthenticated && user) {
    return <Navigate to={rotaInicialPorPapel(user.papel)} replace />
  }

  const executarLogin = async (emailAlvo: string, senhaAlvo: string) => {
    setErro(null)
    try {
      const res = await login(emailAlvo, senhaAlvo)
      navigate(rotaInicialPorPapel(res.papel), { replace: true })
    } catch (err) {
      if (isAxiosError<ProblemDetail>(err) && err.response?.status === 401) {
        setErro(err.response.data?.detail || 'E-mail ou senha inválidos.')
      } else {
        setErro(getErrorMessage(err))
      }
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const emailLimpo = email.trim()
    if (!emailLimpo || !senha) {
      setErro('Informe seu e-mail e senha para entrar.')
      return
    }

    setDemoCarregando(null)
    await executarLogin(emailLimpo, senha)
  }

  const handleLoginDemo = async (conta: ContaDemo) => {
    setEmail(conta.email)
    setSenha(conta.senha)
    setDemoCarregando(conta.papel)
    try {
      await executarLogin(conta.email, conta.senha)
    } finally {
      setDemoCarregando(null)
    }
  }

  const inputCls =
    'block w-full rounded-2xl border border-line bg-subcard py-3 text-sm text-main placeholder:text-muted outline-none transition-colors focus:border-accent focus:bg-card focus:ring-2 focus:ring-accent/20'

  return (
    <div className="relative grid min-h-screen w-full grid-cols-1 bg-page lg:grid-cols-12">
      {/* Alternador de tema */}
      <div className="fixed top-4 right-4 z-20">
        <button
          type="button"
          onClick={() => definirTema(tema === 'light' ? 'dark' : 'light')}
          title={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
          aria-label={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
          className="btn-action flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-body shadow-card hover:border-line-strong hover:text-main"
        >
          {tema === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>

      {/* Painel institucional (esquerda) */}
      <aside
        style={{ background: 'linear-gradient(155deg, #0B2545 0%, #0F3460 65%, #0B2545 100%)' }}
        className="relative hidden flex-col justify-between overflow-hidden px-10 py-12 text-[#F1F5F9] lg:col-span-5 lg:flex xl:px-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#38BDF8]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#10B981]/15 blur-3xl"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <OrbisMark className="h-11 w-11 shrink-0" />
            <div>
              <p className="text-2xl font-bold tracking-tight text-white">Orbis</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-sky-200/80">
                360° Protection • Health • Compliance • Kaizen
              </p>
            </div>
          </div>

          <div className="mt-14 max-w-md">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-[34px]">
              Gestão integrada de segurança, saúde ocupacional e melhoria contínua.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-sky-100/80">
              Acompanhe indicadores em tempo real, proteja dados clínicos com controle de acesso por
              papel e transforme desvios operacionais em ações preventivas.
            </p>
          </div>
        </div>

        <ul className="relative z-10 mt-12 space-y-4 border-t border-white/10 pt-8 text-sm">
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/20 text-[#6EE7B7]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-white">Segurança &amp; NR-06</p>
              <p className="text-xs text-sky-100/70">
                Controle de EPIs, validade de CA, acidentes, CAT e ações corretivas.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/20 text-[#7DD3FC]">
              <HeartPulse className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-white">Saúde Ocupacional &amp; LGPD</p>
              <p className="text-xs text-sky-100/70">
                Prontuário digital multidisciplinar, ASOs e sigilo clínico automático.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#FCD34D]">
              <Triangle className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-white">Melhoria Contínua &amp; Pirâmide de Bird</p>
              <p className="text-xs text-sky-100/70">
                Kaizens de ergonomia e captura rápida de desvios via QR Code no chão de fábrica.
              </p>
            </div>
          </li>
        </ul>
      </aside>

      {/* Painel do formulário (direita) */}
      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-7">
        {/* Marca compacta para mobile/tablet */}
        <div className="mb-6 flex flex-col items-center text-center lg:hidden">
          <div className="flex items-center gap-2.5">
            <OrbisMark className="h-10 w-10 shrink-0" />
            <span className="text-2xl font-bold tracking-tight text-main">Orbis</span>
          </div>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            360° Protection • Health • Compliance • Kaizen
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md rounded-[26px] border border-line bg-card p-7 shadow-card sm:p-9"
        >
          <div>
            <h2 className="text-[26px] font-bold tracking-tight text-main">Acesse sua conta</h2>
            <p className="mt-1 text-sm text-body">
              Entre com seu e-mail corporativo e senha para acessar o painel.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            {sessaoExpirada && !erro && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-warn-bg px-4 py-3 text-sm font-medium text-warn"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Sua sessão expirou. Faça login novamente para continuar.</span>
              </div>
            )}

            {erro && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@empresa.com.br"
                  disabled={loading}
                  className={`${inputCls} pr-4 pl-10`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-senha"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
              >
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="login-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  disabled={loading}
                  className={`${inputCls} pr-11 pl-10`}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  title={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-card hover:text-main"
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-action mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-anchor px-5 py-3 text-sm font-bold text-anchor-text hover:opacity-95 disabled:opacity-70"
            >
              {loading && !demoCarregando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar</span>
              )}
            </button>
          </form>

          {/* Acesso rápido de demonstração */}
          <section aria-label="Acesso rápido de demonstração" className="mt-6 border-t border-line pt-5">
            <p className="text-center text-xs font-semibold uppercase tracking-wide text-muted">
              Acesso rápido de demonstração
            </p>
            <div className="mt-3 space-y-2.5">
              {CONTAS_DEMO.map((conta) => {
                const Icone = conta.icon
                const carregandoEste = loading && demoCarregando === conta.papel
                return (
                  <button
                    key={conta.papel}
                    type="button"
                    disabled={loading}
                    onClick={() => void handleLoginDemo(conta)}
                    className={`group flex w-full cursor-pointer items-start gap-3 rounded-2xl border border-line bg-subcard p-3 text-left transition-all duration-150 ease-out hover:-translate-y-0.5 hover:bg-card hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100 ${conta.corBordaHover}`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${conta.corIcone}`}
                    >
                      {carregandoEste ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Icone className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-main">{conta.titulo}</span>
                        <span className="text-[11px] font-semibold text-accent">
                          {carregandoEste ? 'Entrando...' : 'Entrar →'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-body">{conta.descricao}</p>
                      <p className="mt-1 font-mono text-[10.5px] text-muted tabular-nums">
                        {conta.email} / {conta.senha}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          <div className="mt-5 border-t border-line pt-4 text-center">
            <Link
              to="/reportar"
              className="group inline-flex items-center gap-2 text-xs font-semibold text-body transition-colors hover:text-main"
            >
              <QrCode className="h-4 w-4 text-accent transition-transform duration-150 group-hover:scale-110" />
              <span>Reportar condição ou comportamento via QR Code</span>
            </Link>
          </div>
        </motion.div>

        <p className="mt-6 text-center text-xs text-muted">
          Orbis — Saúde, Segurança e Gestão 360°
        </p>
      </main>
    </div>
  )
}
