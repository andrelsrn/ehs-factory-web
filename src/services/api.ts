import axios, { isAxiosError } from 'axios'
import type { DashboardFiltros, DashboardResponse, ProblemDetail } from '../types/api'

export * from '../types/api'

export const api = axios.create({
  baseURL: 'http://localhost:8080/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// Preparado para JWT: quando houver login, basta gravar o token em localStorage.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/** Extrai uma mensagem amigável do ProblemDetail (campo `detail`). */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError<ProblemDetail>(error)) {
    if (error.response?.data?.detail) return error.response.data.detail
    if (!error.response) return 'Não foi possível conectar ao servidor. Verifique se a API está em execução.'
    return error.response.data?.title ?? 'Ocorreu um erro ao processar a requisição.'
  }
  return 'Ocorreu um erro inesperado.'
}

export async function getDashboard(filtros: DashboardFiltros = {}): Promise<DashboardResponse> {
  const params: DashboardFiltros = {}
  if (filtros.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros.dataFim) params.dataFim = filtros.dataFim
  const { data } = await api.get<DashboardResponse>('/dashboard', { params })
  return data
}
