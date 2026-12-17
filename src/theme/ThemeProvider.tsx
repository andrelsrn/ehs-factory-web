import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ThemeContext } from './theme'
import type { Tema } from './theme'

function temaInicial(): Tema {
  return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, definirTema] = useState<Tema>(temaInicial)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
    localStorage.setItem('theme', tema)
  }, [tema])

  const valor = useMemo(() => ({ tema, definirTema }), [tema])
  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>
}
