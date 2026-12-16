import { NavLink, Outlet } from 'react-router-dom'
import { Activity, AlertTriangle, HardHat, HeartPulse, LayoutDashboard, Lightbulb, Users } from 'lucide-react'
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
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-white/5 bg-slate-950 text-slate-400">
        <div className="flex items-center gap-3 border-b border-white/5 px-6 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <Activity className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-white">EHS Factory</p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500">Telemetria SST</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {itens.map(({ to, label, icon: Icone }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-amber-400 bg-white/5 text-white'
                    : 'border-transparent hover:bg-white/5 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icone
                    className={`h-5 w-5 transition-colors ${
                      isActive ? 'text-amber-400' : 'text-slate-500 group-hover:text-emerald-400'
                    }`}
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/5 px-6 py-4 text-xs text-slate-500">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
          Sistema operacional
        </div>
      </aside>
      <main className="ml-64 min-w-0 p-8">
        <Outlet />
      </main>
    </div>
  )
}
