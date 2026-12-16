import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  HardHat,
  HeartPulse,
  LayoutDashboard,
  Lightbulb,
  Users,
} from 'lucide-react'
import type { ComponentType } from 'react'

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

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col">
        <div className="flex items-center gap-2 px-6 py-5 text-white font-bold text-lg border-b border-slate-800">
          <Activity className="h-6 w-6 text-emerald-400" />
          EHS Factory
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {itens.map(({ to, label, icon: Icone }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800'
                }`
              }
            >
              <Icone className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-8">
        <Outlet />
      </main>
    </div>
  )
}
