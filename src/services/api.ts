import axios, { isAxiosError } from 'axios'
import type {
  Acidente,
  AcidenteRequest,
  AnaliseHolisticaRequest,
  Colaborador,
  ColaboradorRequest,
  ColaboradorUpdateRequest,
  DashboardFiltros,
  DashboardResponse,
  EntregaEpi,
  EntregaEpiRequest,
  Epi,
  EpiRequest,
  Kaizen,
  KaizenAvaliacaoRequest,
  KaizenRequest,
  Page,
  PaginacaoParams,
  ParteCorpo,
  ProblemDetail,
  Setor,
} from '../types/api'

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

/** Extrai erros de validação por campo retornados pelo backend, se presentes. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!isAxiosError<ProblemDetail>(error)) return {}
  const data = error.response?.data
  if (data?.errors && typeof data.errors === 'object') return data.errors
  if (data?.fields && typeof data.fields === 'object') return data.fields
  return {}
}

// ---------- Dashboard ----------
export async function getDashboard(filtros: DashboardFiltros = {}): Promise<DashboardResponse> {
  const params: DashboardFiltros = {}
  if (filtros.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros.dataFim) params.dataFim = filtros.dataFim
  const { data } = await api.get<DashboardResponse>('/dashboard', { params })
  return data
}

// ---------- RH ----------
export async function getSetores(): Promise<Setor[]> {
  const { data } = await api.get<Setor[]>('/setores')
  return data
}

export async function getColaboradores(params: PaginacaoParams = {}): Promise<Page<Colaborador>> {
  const { data } = await api.get<Page<Colaborador>>('/colaboradores', { params })
  return data
}

export async function getColaboradorPorId(id: string): Promise<Colaborador> {
  const { data } = await api.get<Colaborador>(`/colaboradores/${id}`)
  return data
}

export async function criarColaborador(payload: ColaboradorRequest): Promise<Colaborador> {
  const { data } = await api.post<Colaborador>('/colaboradores', payload)
  return data
}

export async function atualizarColaborador(id: string, payload: ColaboradorUpdateRequest): Promise<Colaborador> {
  const { data } = await api.put<Colaborador>(`/colaboradores/${id}`, payload)
  return data
}

// ---------- EPIs ----------
export async function getEpis(): Promise<Epi[]> {
  const { data } = await api.get<Epi[]>('/epis')
  return data
}

export async function criarEpi(payload: EpiRequest): Promise<Epi> {
  const { data } = await api.post<Epi>('/epis', payload)
  return data
}

export async function registrarEntregaEpi(payload: EntregaEpiRequest): Promise<EntregaEpi> {
  const { data } = await api.post<EntregaEpi>('/entregas-epi', payload)
  return data
}

export async function getEntregasEpiVencendo(dias = 15): Promise<EntregaEpi[]> {
  const { data } = await api.get<EntregaEpi[]>('/entregas-epi/vencendo', { params: { dias } })
  return data
}

// ---------- Acidentes ----------
export async function getPartesCorpo(): Promise<ParteCorpo[]> {
  const { data } = await api.get<ParteCorpo[]>('/partes-corpo')
  return data
}

export async function getAcidentes(): Promise<Acidente[]> {
  const { data } = await api.get<Acidente[]>('/acidentes')
  return data
}

export async function criarAcidente(payload: AcidenteRequest): Promise<Acidente> {
  const { data } = await api.post<Acidente>('/acidentes', payload)
  return data
}

export async function salvarAnaliseHolistica(id: string, payload: AnaliseHolisticaRequest): Promise<Acidente> {
  const { data } = await api.patch<Acidente>(`/acidentes/${id}/analise-holistica`, payload)
  return data
}

// ---------- Kaizens ----------
export async function getKaizens(): Promise<Kaizen[]> {
  const { data } = await api.get<Kaizen[]>('/kaizens')
  return data
}

export async function criarKaizen(payload: KaizenRequest): Promise<Kaizen> {
  const { data } = await api.post<Kaizen>('/kaizens', payload)
  return data
}

export async function avaliarKaizen(id: string, payload: KaizenAvaliacaoRequest): Promise<Kaizen> {
  const { data } = await api.patch<Kaizen>(`/kaizens/${id}/avaliar`, payload)
  return data
}
