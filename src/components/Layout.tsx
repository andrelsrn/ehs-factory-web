import { useState } from 'react'
import type { ComponentType } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ChevronRight,
  HardHat,
  HeartPulse,
  LayoutDashboard,
  Lightbulb,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react'
import { useTheme } from '../theme/theme'

interface ItemMenu {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
}

const itens: ItemMenu[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/colaboradores', label: 'Colaboradores', icon: Users },
  { to: '/epis', label: 'Controle de EPIs', icon: HardHat },
  { to: '/acidentes', label: 'Acidentes', icon: AlertTriangle },
  { to: '/kaizens', label: 'Kaizens', icon: Lightbulb },
  { to: '/saude', label: 'Saúde Ocupacional', icon: HeartPulse },
]

// Usuário logado (placeholder até existir autenticação JWT)
const USUARIO = { nome: 'André Silva', detalhe: 'Planta 01 · T1', iniciais: 'AS' }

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

function Sidebar() {
  const [aberto, setAberto] = useState(false)
  const { tema, definirTema } = useTheme()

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
      className="sticky top-5 flex h-[calc(100vh-40px)] shrink-0 flex-col gap-3.5 overflow-hidden rounded-[26px] border border-line bg-card p-2.5 shadow-card"
    >
      {/* Marca + toggle */}
      <div className={`flex items-center gap-2 border-b border-line pb-2.5 ${aberto ? 'justify-between pl-1' : 'justify-center'}`}>
        {aberto && (
          <span className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-main">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-accent/40 bg-[#0F2E24] text-[#BBF7D0]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            EHS Factory
          </span>
        )}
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
      <div className={`flex gap-1 rounded-[14px] border border-line bg-subcard p-1 ${aberto ? 'flex-row' : 'flex-col'}`}>
        {btnTema('light', 'Claro', Sun)}
        {btnTema('dark', 'Escuro', Moon)}
      </div>

      {/* Navegação */}
      <nav className="flex flex-col gap-1">
        {aberto && (
          <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-[0.09em] text-muted">Monitoramento</p>
        )}
        {itens.map(({ to, label, icon: Icone }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            className={({ isActive }) =>
              `flex h-10 items-center gap-3 rounded-[14px] px-2.5 text-[13.5px] font-semibold whitespace-nowrap ${
                aberto ? 'justify-start' : 'justify-center'
              } ${isActive ? 'bg-anchor text-anchor-text' : 'text-body hover:bg-subcard hover:text-main'}`
            }
          >
            <Icone className="h-[18px] w-[18px] shrink-0" />
            <Rotulo aberto={aberto}>{label}</Rotulo>
          </NavLink>
        ))}
      </nav>

      {/* Rodapé: usuário logado */}
      <div className="mt-auto border-t border-line pt-3">
        <div
          className={`flex items-center gap-2.5 rounded-[14px] border border-line bg-subcard ${
            aberto ? 'justify-start px-2.5 py-2' : 'justify-center p-1.5'
          }`}
        >
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-accent/45 bg-[#0F2E24] text-xs font-bold text-[#BBF7D0]">
            {USUARIO.iniciais}
          </div>
          {aberto && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-bold text-main">{USUARIO.nome}</p>
              <p className="truncate text-[11px] text-muted">{USUARIO.detalhe}</p>
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  )
}

export default function Layout() {
  return (
    <div className="mx-auto flex max-w-[1520px] items-start gap-5 p-5">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
