// Interfaces espelhando os contratos da API EHS (/api/v1).
// Enums são uniões de string (tsconfig usa erasableSyntaxOnly).

export interface Page<T> {
  content: T[]
  totalElements?: number
  totalPages?: number
  number?: number
  size?: number
}

export interface PaginacaoParams {
  page?: number
  size?: number
}

/** ProblemDetail (RFC 7807) retornado pelo Spring Boot */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
  fields?: Record<string, string>
}

// ---------- RH ----------
export type StatusColaborador = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED'

export interface Setor {
  id: string
  nome: string
  grauRisco: number
  ativo: boolean
}

export interface Colaborador {
  id: string
  matricula: string
  nomeCompleto: string
  dataAdmissao: string
  diasDeCasaAtuais: number
  cargo: string
  turno: string
  setorId: string
  nomeSetor: string
  status: StatusColaborador
}

export interface ColaboradorRequest {
  matricula?: string
  nomeCompleto: string
  cpf: string
  dataAdmissao: string
  cargo: string
  turno: string
  setorId: string
}

export interface ColaboradorUpdateRequest {
  nomeCompleto: string
  dataAdmissao: string
  cargo: string
  turno: string
  setorId: string
  status: StatusColaborador
}

// ---------- EPIs ----------
export type MotivoEntregaEpi = 'ADMISSION' | 'PERIODIC_REPLACEMENT' | 'DAMAGE' | 'LOSS'

export interface Epi {
  id: string
  nome: string
  numeroCa: string
  validadeCa: string
  vidaUtilDias: number
  quantidadeEstoque: number
  caVencido: boolean
  criadoEm?: string | null
  atualizadoEm?: string | null
}

export interface EpiRequest {
  nome: string
  numeroCa: string
  validadeCa: string
  vidaUtilDias: number
  quantidadeEstoque: number
}

export interface EntregaEpi {
  id: string
  colaboradorId: string
  nomeColaborador: string
  matriculaColaborador: string
  epiId: string
  nomeEpi: string
  numeroCa: string
  quantidade: number
  dataEntrega: string
  dataPrevistaTroca: string
  motivoEntrega: MotivoEntregaEpi
  hashAssinaturaDigital: string
}

export interface EntregaEpiRequest {
  colaboradorId: string
  epiId: string
  quantidade: number
  motivoEntrega: MotivoEntregaEpi
  tokenAssinaturaColaborador: string
}

// ---------- Acidentes ----------
export type TipoAcidente = 'TYPICAL' | 'COMMUTE' | 'NEAR_MISS'
export type GravidadeAcidente = 'WITHOUT_LEAVE' | 'WITH_LEAVE' | 'FATAL'
export type StatusAcidente = 'UNDER_INVESTIGATION' | 'ACTION_PLAN_OPEN' | 'CLOSED'

export interface ParteCorpo {
  id: string
  codigoEsocial: string
  nome: string
  grupoAnatomico: string
}

export interface AnaliseHolistica {
  categoriaCausaRaiz: string
  cincoPorques: string[]
  ishikawa: Record<string, string>
  resumoAcoesCorretivas: string
}

export interface Acidente {
  id: string
  numeroProtocolo: string
  colaboradorId: string
  nomeColaborador: string
  matriculaColaborador: string
  setorOcorrenciaId: string
  nomeSetorOcorrencia: string
  dataHoraOcorrencia: string
  diasCasaNoAcidente: number
  tipoAcidente: TipoAcidente
  gravidade: GravidadeAcidente
  parteCorpoAtingida: string | null
  grupoAnatomico: string | null
  numeroCat: string | null
  descricao: string
  analiseHolistica: AnaliseHolistica | null
  status: StatusAcidente
}

export interface AcidenteRequest {
  colaboradorId: string
  setorOcorrenciaId: string
  dataHoraOcorrencia: string
  tipoAcidente: TipoAcidente
  gravidade: GravidadeAcidente
  parteCorpoId?: string
  numeroCat?: string
  descricao: string
}

export interface AnaliseHolisticaRequest {
  categoriaCausaRaiz: string
  cincoPorques: string[]
  ishikawa: Record<string, string>
  resumoAcoesCorretivas: string
  novoStatus?: StatusAcidente
}

// ---------- Kaizens ----------
export type CategoriaKaizen = 'ERGONOMICS' | 'MACHINE_GUARDING' | 'CHEMICAL' | 'LAYOUT'
export type StatusKaizen = 'PENDING_REVIEW' | 'APPROVED' | 'IMPLEMENTED' | 'REJECTED'

export interface Kaizen {
  id: string
  titulo: string
  autorId?: string
  nomeAutor: string
  setorId: string
  nomeSetor: string
  categoria: CategoriaKaizen
  pontuacaoErgonomicaAntes: number | null
  pontuacaoErgonomicaDepois: number | null
  reducaoRiscoErgonomico: number | null
  urlImagemAntes: string | null
  urlImagemDepois: string | null
  descricaoProblema: string
  solucaoImplementada: string
  status: StatusKaizen
  criadoEm: string
}

export interface KaizenRequest {
  titulo: string
  autorId: string
  setorId: string
  categoria: CategoriaKaizen
  pontuacaoErgonomicaAntes?: number
  urlImagemAntes?: string
  descricaoProblema: string
  solucaoImplementada: string
}

export interface KaizenAvaliacaoRequest {
  status: StatusKaizen
  pontuacaoErgonomicaDepois?: number
  urlImagemDepois?: string
}

// ---------- Saúde Ocupacional ----------
export type EspecialidadeMedica = 'OCCUPATIONAL_MEDICINE' | 'ORTHOPEDICS' | 'AUDIOLOGY' | 'NURSING'
export type TipoConsulta =
  | 'ASO_ADMISSION'
  | 'ASO_PERIODIC'
  | 'ASO_RETURN'
  | 'ASO_DISMISSAL'
  | 'SPECIALTY_CONSULT'
export type StatusConsulta = 'SCHEDULED' | 'COMPLETED' | 'CANCELED'
export type ResultadoAso = 'FIT' | 'UNFIT' | 'FIT_WITH_RESTRICTIONS'

export interface MembroEquipeMedica {
  id: string
  nomeCompleto: string
  registroConselho: string
  especialidade: EspecialidadeMedica
  ativo: boolean
  criadoEm?: string | null
}

export interface MembroEquipeMedicaRequest {
  nomeCompleto: string
  registroConselho: string
  especialidade: EspecialidadeMedica
}

export interface ConsultaOcupacional {
  id: string
  colaboradorId: string
  nomeColaborador?: string
  medicoId: string
  nomeMedico?: string
  especialidadeMedico?: EspecialidadeMedica
  especialidade?: EspecialidadeMedica
  tipoConsulta: TipoConsulta
  agendadaPara: string
  status: StatusConsulta
  resultadoAso: ResultadoAso | null
  anotacoesClinicas?: string | null
  concluidaEm?: string | null
}

export interface ConsultaRequest {
  colaboradorId: string
  medicoId: string
  tipoConsulta: TipoConsulta
  agendadaPara: string
}

export interface ConclusaoConsultaRequest {
  resultadoAso: ResultadoAso
  anotacoesClinicas?: string
}

export interface Afastamento {
  id: string
  colaboradorId: string
  nomeColaborador: string
  setorColaborador: string
  acidenteId: string | null
  dataInicio: string
  dataFim: string
  totalDias: number
  codigoCid10: string | null
  encaminhamentoInss: boolean
}

export interface AfastamentoRequest {
  colaboradorId: string
  acidenteId?: string
  dataInicio: string
  dataFim: string
  codigoCid10?: string
}

// ---------- Dashboard ----------
export interface KpisGerais {
  colaboradoresAtivos: number
  colaboradoresAfastados: number
  totalAcidentesTipicosETrajeto: number
  acidentesComAfastamento: number
  totalQuaseAcidentes: number
  episVencendoEm15Dias: number
  kaizensImplantados: number
  totalDiasPerdidosAfastamento: number
  encaminhamentosInss: number
}

export interface AcidentePorSetor {
  nomeSetor: string
  grauRisco: number
  totalAcidentes: number
  acidentesComAfastamento: number
  kaizensImplantados: number
}

export interface AcidentePorParteCorpo {
  parteCorpo: string
  grupoAnatomico: string
  quantidadeAcidentes: number
  percentual: number
}

export interface AcidentePorTempoCasa {
  faixaTempoCasa: string
  quantidadeAcidentes: number
  percentual: number
}

export interface DashboardResponse {
  dataInicioFiltro: string | null
  dataFimFiltro: string | null
  kpisGerais: KpisGerais
  acidentesPorParteCorpo: AcidentePorParteCorpo[]
  acidentesPorTempoCasa: AcidentePorTempoCasa[]
  acidentesPorSetor: AcidentePorSetor[]
}

export interface DashboardFiltros {
  dataInicio?: string
  dataFim?: string
}
