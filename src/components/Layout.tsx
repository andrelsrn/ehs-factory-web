import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ChevronRight,
  GraduationCap,
  HardHat,
  HeartPulse,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Sun,
  Triangle,
  Users,
  X,
} from 'lucide-react'
import { formatarDetalheUsuario, obterIniciais, useAuth } from '../contexts/auth'
import type { PapelUsuario } from '../types/api'
import { useTheme } from '../theme/theme'
import { OrbisMark } from './ui/OrbisLogo'

interface ItemMenu {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  roles: PapelUsuario[]
}

const itens: ItemMenu[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['SEGURANCA', 'SAUDE', 'SUPERVISOR'] },
  { to: '/colaboradores', label: 'Colaboradores', icon: Users, roles: ['SEGURANCA', 'SAUDE'] },
  { to: '/epis', label: 'Controle de EPIs', icon: HardHat, roles: ['SEGURANCA'] },
  { to: '/acidentes', label: 'Acidentes', icon: AlertTriangle, roles: ['SEGURANCA', 'SUPERVISOR'] },
  { to: '/treinamentos', label: 'Treinamentos', icon: GraduationCap, roles: ['SEGURANCA', 'SUPERVISOR'] },
  { to: '/seguranca/piramide', label: 'Pirâmide de Bird', icon: Triangle, roles: ['SEGURANCA', 'SUPERVISOR'] },
  { to: '/kaizens', label: 'Kaizens', icon: Lightbulb, roles: ['SEGURANCA'] },
  { to: '/saude', label: 'Saúde Ocupacional', icon: HeartPulse, roles: ['SAUDE'] },
]

function Rotulo({ aberto, children }: { aberto: boolean; children: string }) {
  return (
    <AnimatePresence initial={false}>
      {aberto && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={{ duration: 0.15 }}
          className="truncate"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

function SidebarDesktop() {
  const [aberto, setAberto] = useState(false)
  const { tema, definirTema } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const itensVisiveis = user ? itens.filter((i) => i.roles.includes(user.papel)) : []
  const nomeUsuario = user?.nomeCompleto ?? 'Usuário'
  const detalheUsuario = user ? formatarDetalheUsuario(user) : ''
  const iniciaisUsuario = obterIniciais(nomeUsuario)

  const sair = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const btnTema = (valor: 'light' | 'dark', rotulo: string, Icone: typeof Sun) => (
    <button
      type="button"
      title={`Modo ${rotulo}`}
      onClick={() => definirTema(valor)}
      className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold ${
        tema === valor ? 'bg-card text-main shadow-sm' : 'text-body hover:text-main'
      }`}
    >
      <Icone className="h-[15px] w-[15px] shrink-0" />
      {aberto && <span>{rotulo}</span>}
    </button>
  )

  return (
    <motion.aside
      initial={false}
      animate={{ width: aberto ? 236 : 60 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="sticky top-5 z-30 hidden h-[calc(100vh-40px)] shrink-0 flex-col gap-3.5 overflow-visible rounded-[26px] border border-sidebar-line bg-sidebar p-2.5 shadow-card lg:flex print:hidden"
    >
      {/* Marca + toggle */}
      <div
        className={`flex border-b border-line pb-2.5 ${
          aberto ? 'items-center justify-between pl-1' : 'flex-col items-center gap-2.5'
        }`}
      >
        <span className="flex items-center gap-2 text-xl font-bold tracking-tight text-main" title="Orbis">
          <OrbisMark className="h-8 w-8 shrink-0" />
          {aberto && 'Orbis'}
        </span>
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          title="Expandir / Recolher menu"
          aria-expanded={aberto}
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-line bg-subcard text-body hover:border-line-strong hover:text-main"
        >
          <ChevronRight className={`h-4 w-4 transition-transform duration-300 ${aberto ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Seletor de tema */}
      <div
        className={`flex gap-1 rounded-[14px] border border-line bg-subcard p-1 ${
          aberto ? 'flex-row' : 'flex-col'
        }`}
      >
        {btnTema('light', 'Claro', Sun)}
        {btnTema('dark', 'Escuro', Moon)}
      </div>

      {/* Navegação */}
      <nav className="flex flex-col gap-1">
        {aberto && (
          <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-[0.09em] text-muted">
            Monitoramento
          </p>
        )}
        {itensVisiveis.map(({ to, label, icon: Icone }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            aria-label={label}
            className={({ isActive }) =>
              `group relative flex h-10 items-center gap-3 rounded-[14px] px-2.5 text-[13.5px] font-semibold whitespace-nowrap ${
                aberto ? 'justify-start' : 'justify-center'
              } ${isActive ? 'bg-anchor text-anchor-text' : 'text-body hover:bg-subcard hover:text-main'}`
            }
          >
            <Icone className="h-[18px] w-[18px] shrink-0" />
            <Rotulo aberto={aberto}>{label}</Rotulo>
            {!aberto && (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full z-50 ml-3 translate-x-1 whitespace-nowrap rounded-xl border border-slate-700/80 bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] opacity-0 shadow-lg transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
              >
                {label}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Rodapé: usuário logado */}
      <div className="mt-auto space-y-2 border-t border-line pt-3">
        <div
          title={!aberto ? `${nomeUsuario} — ${detalheUsuario}` : undefined}
          className={`flex items-center gap-2.5 rounded-[14px] border border-line bg-subcard ${
            aberto ? 'justify-start px-2.5 py-2' : 'justify-center p-1.5'
          }`}
        >
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-accent/45 bg-brand text-xs font-bold text-white">
            {iniciaisUsuario}
          </div>
          {aberto && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-bold text-main">{nomeUsuario}</p>
              <p className="truncate text-[11px] text-muted">{detalheUsuario}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={sair}
          title="Sair"
          aria-label="Sair"
          className={`btn-action group relative flex h-9 w-full items-center gap-2.5 rounded-[14px] border border-line bg-subcard px-2.5 text-[13px] font-semibold text-body hover:border-risk/30 hover:bg-risk-bg hover:text-risk ${
            aberto ? 'justify-start' : 'justify-center'
          }`}
        >
          <LogOut className="h-[16px] w-[16px] shrink-0" />
          <Rotulo aberto={aberto}>Sair</Rotulo>
          {!aberto && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full z-50 ml-3 translate-x-1 whitespace-nowrap rounded-xl border border-slate-700/80 bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] opacity-0 shadow-lg transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
            >
              Sair
            </span>
          )}
        </button>
      </div>
    </motion.aside>
  )
}

function MenuMobileOverlay() {
  const [aberto, setAberto] = useState(false)
  const { tema, definirTema } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const itensVisiveis = user ? itens.filter((i) => i.roles.includes(user.papel)) : []
  const nomeUsuario = user?.nomeCompleto ?? 'Usuário'
  const detalheUsuario = user ? formatarDetalheUsuario(user) : ''
  const iniciaisUsuario = obterIniciais(nomeUsuario)

  const sair = () => {
    setAberto(false)
    logout()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (!aberto) return

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false)
    }

    const aoRedimensionar = () => {
      if (window.innerWidth >= 1024) setAberto(false)
    }

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', aoTeclar)
    window.addEventListener('resize', aoRedimensionar)

    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', aoTeclar)
      window.removeEventListener('resize', aoRedimensionar)
    }
  }, [aberto])

  return (
    <>
      {/* Barra superior compacta visível apenas em < lg */}
      <header className="flex w-full items-center justify-between gap-3 rounded-[22px] border border-sidebar-line bg-sidebar px-4 py-2.5 shadow-card lg:hidden print:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAberto(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={aberto}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-subcard text-main transition-colors hover:border-line-strong"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-main">
            <OrbisMark className="h-7 w-7 shrink-0" />
            Orbis
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => definirTema(tema === 'light' ? 'dark' : 'light')}
            title={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            aria-label={tema === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main"
          >
            {tema === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <div
            title={`${nomeUsuario} — ${detalheUsuario}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/45 bg-brand text-xs font-bold text-white"
          >
            {iniciaisUsuario}
          </div>
        </div>
      </header>

      {/* Drawer / Overlay fixo com backdrop escuro em < lg */}
      <AnimatePresence>
        {aberto && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu principal">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setAberto(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-10 flex w-[264px] max-w-[82vw] flex-col gap-3.5 overflow-y-auto border-r border-sidebar-line bg-sidebar p-4 shadow-hover"
            >
              {/* Topo do drawer */}
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="flex items-center gap-2 text-xl font-bold tracking-tight text-main">
                  <OrbisMark className="h-8 w-8 shrink-0" />
                  Orbis
                </span>
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  aria-label="Fechar menu"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-subcard text-body transition-colors hover:border-line-strong hover:text-main"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Seletor de tema */}
              <div className="flex gap-1 rounded-[14px] border border-line bg-subcard p-1">
                <button
                  type="button"
                  onClick={() => definirTema('light')}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold ${
                    tema === 'light' ? 'bg-card text-main shadow-sm' : 'text-body hover:text-main'
                  }`}
                >
                  <Sun className="h-[15px] w-[15px] shrink-0" />
                  <span>Claro</span>
                </button>
                <button
                  type="button"
                  onClick={() => definirTema('dark')}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold ${
                    tema === 'dark' ? 'bg-card text-main shadow-sm' : 'text-body hover:text-main'
                  }`}
                >
                  <Moon className="h-[15px] w-[15px] shrink-0" />
                  <span>Escuro</span>
                </button>
              </div>

              {/* Links de navegação (fecha ao clicar em uma rota) */}
              <nav className="flex flex-col gap-1">
                <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-[0.09em] text-muted">
                  Monitoramento
                </p>
                {itensVisiveis.map(({ to, label, icon: Icone }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    title={label}
                    onClick={() => setAberto(false)}
                    className={({ isActive }) =>
                      `flex h-10 items-center gap-3 rounded-[14px] px-3 text-[13.5px] font-semibold whitespace-nowrap ${
                        isActive ? 'bg-anchor text-anchor-text' : 'text-body hover:bg-subcard hover:text-main'
                      }`
                    }
                  >
                    <Icone className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </nav>

              {/* Rodapé: usuário logado */}
              <div className="mt-auto space-y-2 border-t border-line pt-3">
                <div className="flex items-center gap-2.5 rounded-[14px] border border-line bg-subcard px-2.5 py-2">
                  <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-accent/45 bg-brand text-xs font-bold text-white">
                    {iniciaisUsuario}
                  </div>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[13px] font-bold text-main">{nomeUsuario}</p>
                    <p className="truncate text-[11px] text-muted">{detalheUsuario}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={sair}
                  className="btn-action flex h-9 w-full items-center justify-center gap-2 rounded-[14px] border border-line bg-subcard px-3 text-[13px] font-semibold text-body hover:border-risk/30 hover:bg-risk-bg hover:text-risk"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Sair</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-screen w-full flex-col gap-4 overflow-x-clip px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-start lg:gap-5">
      <MenuMobileOverlay />
      <SidebarDesktop />
      <main className="w-full min-w-0 flex-1 overflow-x-hidden pb-2">
        <Outlet />
      </main>
    </div>
  )
}
