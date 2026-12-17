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
    ancora: '#2563EB',
    risco: '#E11D48',
    eixo: '#475569',
    grade: '#E2E8F0',
    cursor: 'rgba(37,99,235,0.06)',
    paleta: ['#2563EB', '#0F172A', '#93C5FD', '#D97706', '#E11D48'],
  },
  dark: {
    ancora: '#3B82F6',
    risco: '#FB7185',
    eixo: '#94A3B8',
    grade: 'rgba(255,255,255,0.07)',
    cursor: 'rgba(255,255,255,0.05)',
    paleta: ['#3B82F6', '#94A3B8', '#334155', '#FBBF24', '#FB7185'],
  },
}
