import { createContext, useContext } from 'react'

export type Tema = 'light' | 'dark'

export interface TemaContexto {
  tema: Tema
  definirTema: (tema: Tema) => void
}

export const ThemeContext = createContext<TemaContexto | null>(null)

export function useTheme(): TemaContexto {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme deve ser usado dentro de <ThemeProvider>')
  return ctx
}

/** Cores para o Recharts (atributos SVG precisam de valores concretos). */
export interface CoresGrafico {
  ancora: string
  risco: string
  eixo: string
  grade: string
  cursor: string
  paleta: string[]
}

export const CORES_GRAFICO: Record<Tema, CoresGrafico> = {
  light: {
    ancora: '#0B2545',
    risco: '#EF4444',
    eixo: '#475569',
    grade: '#E2E8F0',
    cursor: 'rgba(11,37,69,0.05)',
    paleta: ['#0B2545', '#38BDF8', '#10B981', '#F59E0B', '#EF4444'],
  },
  dark: {
    ancora: '#38BDF8',
    risco: '#EF4444',
    eixo: '#94A3B8',
    grade: 'rgba(148,163,184,0.14)',
    cursor: 'rgba(148,163,184,0.08)',
    paleta: ['#38BDF8', '#10B981', '#F59E0B', '#EF4444', '#94A3B8'],
  },
}
