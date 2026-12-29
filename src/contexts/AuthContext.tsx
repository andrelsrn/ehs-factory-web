import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ORBIS_TOKEN_KEY,
  ORBIS_UNAUTHORIZED_EVENT,
  ORBIS_USER_KEY,
  definirTokenSessao,
  limparSessaoLocal,
  loginApi,
  tokenJwtExpirado,
} from '../services/api'
import type { LoginResponse, PapelUsuario, UsuarioAutenticado } from '../types/api'
import { AuthContext, PAPEIS_VALIDOS } from './auth'

function lerSessaoInicial(): { token: string | null; user: UsuarioAutenticado | null } {
  try {
    const tokenSalvo = localStorage.getItem(ORBIS_TOKEN_KEY)
    const userSalvo = localStorage.getItem(ORBIS_USER_KEY)

    if (!tokenSalvo || !userSalvo || tokenJwtExpirado(tokenSalvo)) {
      if (tokenSalvo || userSalvo) limparSessaoLocal()
      return { token: null, user: null }
    }

    const parsed: unknown = JSON.parse(userSalvo)
    if (!parsed || typeof parsed !== 'object') {
      limparSessaoLocal()
      return { token: null, user: null }
    }

    const candidato = parsed as Partial<Omit<UsuarioAutenticado, 'id'>> & { id?: unknown }
    const idNormalizado =
      typeof candidato.id === 'string'
        ? candidato.id
        : typeof candidato.id === 'number'
          ? String(candidato.id)
          : null
    const papelValido =
      typeof candidato.papel === 'string' &&
      PAPEIS_VALIDOS.includes(candidato.papel as PapelUsuario)

    if (
      !idNormalizado ||
      typeof candidato.nomeCompleto !== 'string' ||
      typeof candidato.email !== 'string' ||
      !papelValido
    ) {
      limparSessaoLocal()
      return { token: null, user: null }
    }

    return {
      token: tokenSalvo,
      user: {
        id: idNormalizado,
        nomeCompleto: candidato.nomeCompleto,
        email: candidato.email,
        papel: candidato.papel as PapelUsuario,
        setorId:
          typeof candidato.setorId === 'string'
            ? candidato.setorId
            : typeof candidato.setorId === 'number'
              ? String(candidato.setorId)
              : null,
        nomeSetor: typeof candidato.nomeSetor === 'string' ? candidato.nomeSetor : null,
      },
    }
  } catch {
    limparSessaoLocal()
    return { token: null, user: null }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessaoInicial] = useState(lerSessaoInicial)
  const [token, setToken] = useState<string | null>(sessaoInicial.token)
  const [user, setUser] = useState<UsuarioAutenticado | null>(sessaoInicial.user)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const aoExpirarSessao = () => {
      setToken(null)
      setUser(null)
    }

    const aoAlterarStorage = (event: StorageEvent) => {
      if (event.key === ORBIS_TOKEN_KEY || event.key === ORBIS_USER_KEY || event.key === null) {
        const atualizada = lerSessaoInicial()
        setToken(atualizada.token)
        setUser(atualizada.user)
      }
    }

    window.addEventListener(ORBIS_UNAUTHORIZED_EVENT, aoExpirarSessao)
    window.addEventListener('storage', aoAlterarStorage)
    return () => {
      window.removeEventListener(ORBIS_UNAUTHORIZED_EVENT, aoExpirarSessao)
      window.removeEventListener('storage', aoAlterarStorage)
    }
  }, [])

  const login = useCallback(async (email: string, senha: string): Promise<LoginResponse> => {
    setLoading(true)
    try {
      limparSessaoLocal()
      const res = await loginApi({ email, senha })

      const usuario: UsuarioAutenticado = {
        id: res.id !== undefined && res.id !== null ? String(res.id) : '',
        nomeCompleto: res.nomeCompleto,
        email: res.email,
        papel: res.papel,
        setorId: res.setorId !== undefined && res.setorId !== null ? String(res.setorId) : null,
        nomeSetor: res.nomeSetor ?? null,
      }

      definirTokenSessao(res.token)
      localStorage.setItem(ORBIS_USER_KEY, JSON.stringify(usuario))
      setToken(res.token)
      setUser(usuario)
      return res
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    limparSessaoLocal()
    setToken(null)
    setUser(null)
  }, [])

  const isAuthenticated = Boolean(token && user)

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
