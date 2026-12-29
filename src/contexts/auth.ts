import { createContext, useContext } from 'react'
import type { LoginResponse, PapelUsuario, UsuarioAutenticado } from '../types/api'

export interface AuthContextValue {
  user: UsuarioAutenticado | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  login: (email: string, senha: string) => Promise<LoginResponse>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}

export const PAPEIS_VALIDOS: ReadonlyArray<PapelUsuario> = ['SEGURANCA', 'SAUDE', 'SUPERVISOR']

export const ROTULO_PAPEL: Record<PapelUsuario, string> = {
  SEGURANCA: 'Segurança',
  SAUDE: 'Saúde',
  SUPERVISOR: 'Supervisor',
}

export function rotaInicialPorPapel(papel: PapelUsuario): string {
  if (papel === 'SAUDE') return '/saude'
  return '/'
}

export function formatarDetalheUsuario(user: UsuarioAutenticado): string {
  if (user.papel === 'SUPERVISOR' && user.nomeSetor) {
    return `Supervisor · ${user.nomeSetor}`
  }
  return ROTULO_PAPEL[user.papel]
}

export function obterIniciais(nomeCompleto: string): string {
  const partes = nomeCompleto.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'OR'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}

export function podeAcessarRota(papel: PapelUsuario | undefined, destino: string): boolean {
  if (!papel) return false
  const pathname = destino.split('?')[0]

  if (pathname === '/') return true
  if (pathname === '/colaboradores') {
    return papel === 'SEGURANCA' || papel === 'SAUDE'
  }
  if (pathname === '/epis' || pathname === '/kaizens') {
    return papel === 'SEGURANCA'
  }
  if (
    pathname === '/acidentes' ||
    pathname === '/seguranca/piramide' ||
    pathname === '/observacoes' ||
    pathname === '/treinamentos'
  ) {
    return papel === 'SEGURANCA' || papel === 'SUPERVISOR'
  }
  if (pathname === '/saude' || pathname.startsWith('/saude/')) {
    return papel === 'SAUDE'
  }
  return false
}
