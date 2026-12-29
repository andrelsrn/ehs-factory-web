import axios, { isAxiosError } from 'axios'
import { fetchComCache, invalidarCache, peekCache } from './queryCache'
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
  LoginRequest,
  LoginResponse,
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
  CarteirinhaTreinamento,
  TreinamentoCatalogo,
  TreinamentoCatalogoRequest,
  TreinamentoRealizadoRequest,
} from '../types/api'

export * from '../types/api'
export { invalidarCache, peekCache }

export const ORBIS_TOKEN_KEY = 'orbis_token'
export const ORBIS_USER_KEY = 'orbis_user'
export const ORBIS_UNAUTHORIZED_EVENT = 'orbis:unauthorized'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

/** Sincroniza o token no header padrão do Axios e no localStorage imediatamente (evita race condition). */
export function definirTokenSessao(token: string | null): void {
  if (token) {
    localStorage.setItem(ORBIS_TOKEN_KEY, token)
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  } else {
    localStorage.removeItem(ORBIS_TOKEN_KEY)
    delete api.defaults.headers.common.Authorization
  }
}

export function limparSessaoLocal(): void {
  definirTokenSessao(null)
  localStorage.removeItem(ORBIS_USER_KEY)
  localStorage.removeItem('token')
  invalidarCache()
}

// Restaura o header padrão imediatamente ao carregar o módulo (se já houver sessão salva)
const tokenInicialModulo = localStorage.getItem(ORBIS_TOKEN_KEY)
if (tokenInicialModulo) {
  api.defaults.headers.common.Authorization = `Bearer ${tokenInicialModulo}`
}

let redirecionandoParaLogin = false

api.interceptors.request.use((config) => {
  const url = config.url ?? ''
  // Nunca envia um token antigo/inválido na própria chamada de login
  if (!url.includes('/auth/login')) {
    const token = localStorage.getItem(ORBIS_TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  } else if (config.headers && 'Authorization' in config.headers) {
    delete config.headers.Authorization
  }
  return config
})

/** Decodifica o campo `exp` de um JWT sem dependências externas; retorna `true` apenas se expirado de forma comprovada. */
export function tokenJwtExpirado(token: string | null): boolean {
  if (!token) return true
  try {
    const partes = token.split('.')
    if (partes.length < 2) return false
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const payload = JSON.parse(atob(padded)) as { exp?: unknown }
    if (typeof payload.exp !== 'number') return false
    return Date.now() >= payload.exp * 1000
  } catch {
    // Formato não padrão: deixa o backend validar em vez de deslogar no cliente
    return false
  }
}

function isErroSessaoExpirada(error: unknown): boolean {
  if (!isAxiosError<ProblemDetail>(error)) return false
  const status = error.response?.status
  if (status === 401) return true
  if (status === 403) {
    const texto = `${error.response?.data?.detail ?? ''} ${error.response?.data?.title ?? ''}`
    return /jwt\s*(expir|inv[aá]lid)|token\s*(expir|inv[aá]lid)/i.test(texto)
  }
  return false
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && isErroSessaoExpirada(error)) {
      const url = error.config?.url ?? ''
      const isLoginRequest = url.includes('/auth/login')
      const tinhaToken = Boolean(localStorage.getItem(ORBIS_TOKEN_KEY))
      const path = window.location.pathname
      const emRotaPublica = path === '/login' || path.startsWith('/reportar')

      if (!isLoginRequest && tinhaToken && !emRotaPublica && !redirecionandoParaLogin) {
        redirecionandoParaLogin = true
        limparSessaoLocal()
        window.dispatchEvent(new Event(ORBIS_UNAUTHORIZED_EVENT))
        window.location.assign('/login?expirada=1')
      }
    }
    return Promise.reject(error)
  }
)

// ---------- Autenticação ----------
export async function loginApi(payload: LoginRequest): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login', payload)
  redirecionandoParaLogin = false
  if (data?.token) {
    definirTokenSessao(data.token)
  }
  return data
}

/** Extrai uma mensagem amigável do ProblemDetail (campo `detail`). */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError<ProblemDetail>(error)) {
    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return 'Tempo limite excedido ao conectar com o servidor. Tente novamente.'
    }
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

// ---------- Chaves de Cache ----------
export const cacheKeyDashboard = (filtros: DashboardFiltros = {}) =>
  `dashboard:${filtros.dataInicio ?? ''}:${filtros.dataFim ?? ''}`
export const cacheKeyPiramide = (filtros: DashboardFiltros = {}) =>
  `piramide:${filtros.dataInicio ?? ''}:${filtros.dataFim ?? ''}`
export const cacheKeySetores = () => 'setores'
export const cacheKeyColaboradores = (params: PaginacaoParams = {}) =>
  `colaboradores:${params.page ?? 0}:${params.size ?? 20}`
export const cacheKeyEpis = () => 'epis'
export const cacheKeyEntregasVencendo = (dias = 15) => `entregas-epi-vencendo:${dias}`
export const cacheKeyAcidentes = () => 'acidentes'
export const cacheKeyKaizens = () => 'kaizens'
export const cacheKeyObservacoes = () => 'observacoes'
export const cacheKeyEquipeMedica = () => 'saude:equipe'
export const cacheKeyConsultas = () => 'saude:consultas'
export const cacheKeyAfastamentos = () => 'saude:afastamentos'
export const cacheKeyTreinamentosCatalogo = () => 'treinamentos:catalogo'
export const cacheKeyCarteirinha = (colaboradorId: string) => `treinamentos:carteirinha:${colaboradorId}`

// ---------- Dashboard ----------
export async function getDashboard(
  filtros: DashboardFiltros = {},
  forcar = false
): Promise<DashboardResponse> {
  const params: DashboardFiltros = {}
  if (filtros.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros.dataFim) params.dataFim = filtros.dataFim
  return fetchComCache(
    cacheKeyDashboard(params),
    async () => {
      const { data } = await api.get<DashboardResponse>('/dashboard', { params })
      return data
    },
    { forcar }
  )
}

export async function getPiramideBird(
  filtros: DashboardFiltros = {},
  forcar = false
): Promise<PiramideBirdResponse> {
  const params: DashboardFiltros = {}
  if (filtros.dataInicio) params.dataInicio = filtros.dataInicio
  if (filtros.dataFim) params.dataFim = filtros.dataFim
  return fetchComCache(
    cacheKeyPiramide(params),
    async () => {
      const { data } = await api.get<PiramideBirdResponse>('/dashboard/piramide-bird', { params })
      return data
    },
    { forcar }
  )
}

// ---------- Observações (QR Code) ----------
export async function getObservacoes(forcar = false): Promise<Observacao[]> {
  return fetchComCache(
    cacheKeyObservacoes(),
    async () => {
      const { data } = await api.get<Observacao[]>('/observacoes')
      return data
    },
    { forcar }
  )
}

export async function criarObservacao(payload: ObservacaoRequest): Promise<Observacao> {
  const { data } = await api.post<Observacao>('/observacoes', payload)
  invalidarCache('observacoes', 'piramide:', 'dashboard:')
  return data
}

export async function tratarObservacao(id: string, payload: TratarObservacaoRequest): Promise<Observacao> {
  const { data } = await api.patch<Observacao>(`/observacoes/${id}/tratar`, payload)
  invalidarCache('observacoes', 'piramide:', 'dashboard:')
  return data
}

// ---------- RH ----------
export async function getSetores(forcar = false): Promise<Setor[]> {
  return fetchComCache(
    cacheKeySetores(),
    async () => {
      const { data } = await api.get<Setor[]>('/setores')
      return data
    },
    { staleTimeMs: 300_000, forcar }
  )
}

export async function getColaboradores(
  params: PaginacaoParams = {},
  forcar = false
): Promise<Page<Colaborador>> {
  return fetchComCache(
    cacheKeyColaboradores(params),
    async () => {
      const { data } = await api.get<Page<Colaborador>>('/colaboradores', { params })
      return data
    },
    { forcar }
  )
}

export async function getColaboradorPorId(id: string): Promise<Colaborador> {
  const { data } = await api.get<Colaborador>(`/colaboradores/${id}`)
  return data
}

export async function criarColaborador(payload: ColaboradorRequest): Promise<Colaborador> {
  const { data } = await api.post<Colaborador>('/colaboradores', payload)
  invalidarCache('colaboradores:', 'dashboard:')
  return data
}

export async function atualizarColaborador(id: string, payload: ColaboradorUpdateRequest): Promise<Colaborador> {
  const { data } = await api.put<Colaborador>(`/colaboradores/${id}`, payload)
  invalidarCache('colaboradores:', 'dashboard:')
  return data
}

// ---------- EPIs ----------
export async function getEpis(forcar = false): Promise<Epi[]> {
  return fetchComCache(
    cacheKeyEpis(),
    async () => {
      const { data } = await api.get<Epi[]>('/epis')
      return data
    },
    { forcar }
  )
}

export async function criarEpi(payload: EpiRequest): Promise<Epi> {
  const { data } = await api.post<Epi>('/epis', payload)
  invalidarCache('epis', 'dashboard:')
  return data
}

export async function registrarEntregaEpi(payload: EntregaEpiRequest): Promise<EntregaEpi> {
  const { data } = await api.post<EntregaEpi>('/entregas-epi', payload)
  invalidarCache('epis', 'entregas-epi-vencendo:', 'dashboard:')
  return data
}

export async function getEntregasEpiVencendo(dias = 15, forcar = false): Promise<EntregaEpi[]> {
  return fetchComCache(
    cacheKeyEntregasVencendo(dias),
    async () => {
      const { data } = await api.get<EntregaEpi[]>('/entregas-epi/vencendo', { params: { dias } })
      return data
    },
    { forcar }
  )
}

// ---------- Acidentes ----------
export async function getPartesCorpo(): Promise<ParteCorpo[]> {
  return fetchComCache(
    'partes-corpo',
    async () => {
      const { data } = await api.get<ParteCorpo[]>('/partes-corpo')
      return data
    },
    { staleTimeMs: 300_000 }
  )
}

export async function getAcidentes(forcar = false): Promise<Acidente[]> {
  return fetchComCache(
    cacheKeyAcidentes(),
    async () => {
      const { data } = await api.get<Acidente[]>('/acidentes')
      return data
    },
    { forcar }
  )
}

export async function criarAcidente(payload: AcidenteRequest): Promise<Acidente> {
  const { data } = await api.post<Acidente>('/acidentes', payload)
  invalidarCache('acidentes', 'dashboard:', 'piramide:')
  return data
}

export async function salvarAnaliseHolistica(id: string, payload: AnaliseHolisticaRequest): Promise<Acidente> {
  const { data } = await api.patch<Acidente>(`/acidentes/${id}/analise-holistica`, payload)
  invalidarCache('acidentes', 'dashboard:', 'piramide:')
  return data
}

// ---------- Kaizens ----------
export async function getKaizens(forcar = false): Promise<Kaizen[]> {
  return fetchComCache(
    cacheKeyKaizens(),
    async () => {
      const { data } = await api.get<Kaizen[]>('/kaizens')
      return data
    },
    { forcar }
  )
}

export async function criarKaizen(payload: KaizenRequest): Promise<Kaizen> {
  const { data } = await api.post<Kaizen>('/kaizens', payload)
  invalidarCache('kaizens', 'dashboard:')
  return data
}

export async function avaliarKaizen(id: string, payload: KaizenAvaliacaoRequest): Promise<Kaizen> {
  const { data } = await api.patch<Kaizen>(`/kaizens/${id}/avaliar`, payload)
  invalidarCache('kaizens', 'dashboard:')
  return data
}

// ---------- Saúde Ocupacional ----------
export async function getEquipeMedica(forcar = false): Promise<MembroEquipeMedica[]> {
  return fetchComCache(
    cacheKeyEquipeMedica(),
    async () => {
      const { data } = await api.get<MembroEquipeMedica[]>('/saude/equipe-medica')
      return data
    },
    { forcar }
  )
}

export async function criarMembroEquipeMedica(payload: MembroEquipeMedicaRequest): Promise<MembroEquipeMedica> {
  const { data } = await api.post<MembroEquipeMedica>('/saude/equipe-medica', payload)
  invalidarCache('saude:equipe')
  return data
}

export async function getConsultas(forcar = false): Promise<ConsultaOcupacional[]> {
  return fetchComCache(
    cacheKeyConsultas(),
    async () => {
      const { data } = await api.get<ConsultaOcupacional[]>('/saude/consultas')
      return data
    },
    { forcar }
  )
}

export async function agendarConsulta(payload: ConsultaRequest): Promise<ConsultaOcupacional> {
  const { data } = await api.post<ConsultaOcupacional>('/saude/consultas', payload)
  invalidarCache('saude:consultas', 'dashboard:')
  return data
}

export async function concluirConsulta(
  id: string,
  payload: ConclusaoConsultaRequest
): Promise<ConsultaOcupacional> {
  const { data } = await api.patch<ConsultaOcupacional>(`/saude/consultas/${id}/concluir`, payload)
  invalidarCache('saude:consultas', 'colaboradores:', 'dashboard:')
  return data
}

export async function getAfastamentos(forcar = false): Promise<Afastamento[]> {
  return fetchComCache(
    cacheKeyAfastamentos(),
    async () => {
      const { data } = await api.get<Afastamento[]>('/saude/afastamentos')
      return data
    },
    { forcar }
  )
}

export async function criarAfastamento(payload: AfastamentoRequest): Promise<Afastamento> {
  const { data } = await api.post<Afastamento>('/saude/afastamentos', payload)
  invalidarCache('saude:afastamentos', 'colaboradores:', 'dashboard:')
  return data
}

export async function criarCandidatoAdmissional(payload: CandidatoAdmissionalRequest): Promise<ProntuarioCompleto> {
  const { data } = await api.post<ProntuarioCompleto>('/saude/candidatos', payload)
  invalidarCache('colaboradores:', 'saude:consultas', 'dashboard:')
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

// ---------- Treinamentos & Carteirinha Digital (NRs) ----------
export async function getTreinamentosCatalogo(forcar = false): Promise<TreinamentoCatalogo[]> {
  return fetchComCache(
    cacheKeyTreinamentosCatalogo(),
    async () => {
      const { data } = await api.get<TreinamentoCatalogo[]>('/treinamentos/catalogo')
      return data
    },
    { forcar }
  )
}

export async function criarTreinamentoCatalogo(
  payload: TreinamentoCatalogoRequest
): Promise<TreinamentoCatalogo> {
  const { data } = await api.post<TreinamentoCatalogo>('/treinamentos/catalogo', payload)
  invalidarCache('treinamentos:catalogo')
  return data
}

export async function registrarTreinamentoRealizado(
  payload: TreinamentoRealizadoRequest
): Promise<unknown> {
  const { data } = await api.post('/treinamentos/realizados', payload)
  invalidarCache(`treinamentos:carteirinha:${payload.colaboradorId}`)
  return data
}

export async function getCarteirinhaTreinamento(
  colaboradorId: string,
  forcar = false
): Promise<CarteirinhaTreinamento> {
  return fetchComCache(
    cacheKeyCarteirinha(colaboradorId),
    async () => {
      const { data } = await api.get<CarteirinhaTreinamento>(
        `/treinamentos/carteirinha/${colaboradorId}`
      )
      return data
    },
    { forcar }
  )
}
