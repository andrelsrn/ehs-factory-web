import axios, { isAxiosError } from 'axios'
import type {
  Acidente,
  AcidenteRequest,
  Afastamento,
  AfastamentoRequest,
  AnaliseHolisticaRequest,
  CandidatoAdmissionalRequest,
  Colaborador,
  ColaboradorRequest,
  ColaboradorUpdateRequest,
  ConclusaoConsultaRequest,
  ConsultaOcupacional,
  ConsultaRequest,
  DashboardFiltros,
  DashboardResponse,
  EntradaProntuario,
  EntradaProntuarioRequest,
  EntregaEpi,
  EntregaEpiRequest,
  Epi,
  EpiRequest,
  Kaizen,
  KaizenAvaliacaoRequest,
  KaizenRequest,
  MembroEquipeMedica,
  MembroEquipeMedicaRequest,
  Observacao,
  ObservacaoRequest,
  Page,
  PaginacaoParams,
  ParteCorpo,
  PiramideBirdResponse,
  ProblemDetail,
  ProntuarioBasicoUpdateRequest,
  ProntuarioCompleto,
  ProntuarioFiltroParams,
  Setor,
  TratarObservacaoRequest,
} from '../types/api'

export * from '../types/api'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1',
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

export async function getPiramideBird(filtros: DashboardFiltros = {}): Promise<PiramideBirdResponse> {
  const params: DashboardFiltros = {}
  if (filtros.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros.dataFim) params.dataFim = filtros.dataFim
  const { data } = await api.get<PiramideBirdResponse>('/dashboard/piramide-bird', { params })
  return data
}

// ---------- Observações (QR Code) ----------
export async function getObservacoes(): Promise<Observacao[]> {
  const { data } = await api.get<Observacao[]>('/observacoes')
  return data
}

export async function criarObservacao(payload: ObservacaoRequest): Promise<Observacao> {
  const { data } = await api.post<Observacao>('/observacoes', payload)
  return data
}

export async function tratarObservacao(id: string, payload: TratarObservacaoRequest): Promise<Observacao> {
  const { data } = await api.patch<Observacao>(`/observacoes/${id}/tratar`, payload)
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

// ---------- Saúde Ocupacional ----------
export async function getEquipeMedica(): Promise<MembroEquipeMedica[]> {
  const { data } = await api.get<MembroEquipeMedica[]>('/saude/equipe-medica')
  return data
}

export async function criarMembroEquipeMedica(payload: MembroEquipeMedicaRequest): Promise<MembroEquipeMedica> {
  const { data } = await api.post<MembroEquipeMedica>('/saude/equipe-medica', payload)
  return data
}

export async function getConsultas(): Promise<ConsultaOcupacional[]> {
  const { data } = await api.get<ConsultaOcupacional[]>('/saude/consultas')
  return data
}

export async function agendarConsulta(payload: ConsultaRequest): Promise<ConsultaOcupacional> {
  const { data } = await api.post<ConsultaOcupacional>('/saude/consultas', payload)
  return data
}

export async function concluirConsulta(
  id: string,
  payload: ConclusaoConsultaRequest
): Promise<ConsultaOcupacional> {
  const { data } = await api.patch<ConsultaOcupacional>(`/saude/consultas/${id}/concluir`, payload)
  return data
}

export async function getAfastamentos(visaoMedica = false): Promise<Afastamento[]> {
  const { data } = await api.get<Afastamento[]>('/saude/afastamentos', {
    params: { visaoMedica },
  })
  return data
}

export async function criarAfastamento(payload: AfastamentoRequest): Promise<Afastamento> {
  const { data } = await api.post<Afastamento>('/saude/afastamentos', payload)
  return data
}

export async function criarCandidatoAdmissional(payload: CandidatoAdmissionalRequest): Promise<ProntuarioCompleto> {
  const { data } = await api.post<ProntuarioCompleto>('/saude/candidatos', payload)
  return data
}

export async function getProntuario(
  colaboradorId: string,
  params: ProntuarioFiltroParams = {}
): Promise<ProntuarioCompleto> {
  const query: Record<string, string | boolean> = {
    exibirSigilo: params.exibirSigilo ?? false,
  }
  if (params.especialidade) query.especialidade = params.especialidade
  const { data } = await api.get<ProntuarioCompleto>(`/saude/prontuarios/${colaboradorId}`, {
    params: query,
  })
  return data
}

export async function atualizarProntuarioBasico(
  colaboradorId: string,
  payload: ProntuarioBasicoUpdateRequest
): Promise<ProntuarioCompleto> {
  const { data } = await api.put<ProntuarioCompleto>(`/saude/prontuarios/${colaboradorId}`, payload)
  return data
}

export async function adicionarEntradaProntuario(
  colaboradorId: string,
  payload: EntradaProntuarioRequest
): Promise<EntradaProntuario> {
  const { data } = await api.post<EntradaProntuario>(`/saude/prontuarios/${colaboradorId}/entradas`, payload)
  return data
}
