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
    ancora: '#0F2E24',
    risco: '#E11D48',
    eixo: '#64748B',
    grade: 'rgba(15,46,36,0.08)',
    cursor: 'rgba(15,46,36,0.05)',
    paleta: ['#0F2E24', '#22C55E', '#BBF7D0', '#D97706', '#E11D48'],
  },
  dark: {
    ancora: '#22C55E',
    risco: '#FB7185',
    eixo: '#71717A',
    grade: 'rgba(255,255,255,0.07)',
    cursor: 'rgba(255,255,255,0.05)',
    paleta: ['#22C55E', '#A1A1AA', '#52525B', '#FBBF24', '#FB7185'],
  },
}
