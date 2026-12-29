// Interfaces espelhando os contratos da API EHS (/api/v1).
// Enums são uniões de string (tsconfig usa erasableSyntaxOnly).

// ---------- Autenticação ----------
export type PapelUsuario = 'SEGURANCA' | 'SAUDE' | 'SUPERVISOR'

export interface UsuarioAutenticado {
  id: string
  nomeCompleto: string
  email: string
  papel: PapelUsuario
  setorId: string | null
  nomeSetor: string | null
}

export interface LoginRequest {
  email: string
  senha: string
}

export interface LoginResponse extends UsuarioAutenticado {
  token: string
}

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
export type StatusColaborador = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED' | 'PRE_ADMISSION' | 'UNFIT_ADMISSION'

export interface Setor {
  id: string
  nome: string
  grauRisco: number
  ativo: boolean
}

export interface Colaborador {
  id: string
  matricula: string | null
  nomeCompleto: string
  dataAdmissao: string | null
  diasDeCasaAtuais: number | null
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
export type EspecialidadeMedica =
  | 'OCCUPATIONAL_MEDICINE'
  | 'ORTHOPEDICS'
  | 'AUDIOLOGY'
  | 'NURSING'
  | 'PSYCHOLOGY'
export type TipoConsulta =
  | 'ASO_ADMISSION'
  | 'ASO_PERIODIC'
  | 'ASO_RETURN'
  | 'ASO_DISMISSAL'
  | 'SPECIALTY_CONSULT'
export type StatusConsulta = 'SCHEDULED' | 'COMPLETED' | 'CANCELED'
export type ResultadoAso = 'FIT' | 'UNFIT' | 'FIT_WITH_RESTRICTIONS'
export type TipoEntradaProntuario = 'ASO_EXAM' | 'AUDIOMETRY' | 'PSYCHOLOGICAL_EVAL' | 'EVOLUTION'
export type ResultadoTriagem = 'APPROVED' | 'RESTRICTED' | 'FAILED' | 'RETEST'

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

export interface CandidatoAdmissionalRequest {
  nomeCompleto: string
  cpf: string
  cargo: string
  turno: string
  setorId: string
  dataAdmissaoPrevista?: string
  medicoId?: string
  agendadaPara?: string
}

export interface ProntuarioBasicoUpdateRequest {
  alergias: string | null
  tipoSanguineo: string | null
  contatoEmergencia: string | null
}

export type PrimitivoEstruturado = string | number | boolean | null
export type ValorDadoEstruturado = PrimitivoEstruturado | Record<string, PrimitivoEstruturado>
export type DadosEstruturadosProntuario = Record<string, ValorDadoEstruturado>

export interface EntradaProntuario {
  id: string
  consultaId?: string | null
  profissionalId?: string
  nomeProfissional?: string
  nomeMedico?: string
  registroConselho?: string
  registroConselhoProfissional?: string
  especialidade: EspecialidadeMedica
  tipoEntrada: TipoEntradaProntuario
  dadosEstruturados: DadosEstruturadosProntuario | null
  resultadoTriagem: ResultadoTriagem | null
  anotacoesConfidenciais: string | null
  criadoEm?: string
  registradoEm?: string
  dataHora?: string
}

export interface EntradaProntuarioRequest {
  consultaId?: string
  profissionalId: string
  especialidade: EspecialidadeMedica
  tipoEntrada: TipoEntradaProntuario
  dadosEstruturados: DadosEstruturadosProntuario
  resultadoTriagem?: ResultadoTriagem
  anotacoesConfidenciais?: string
}

export interface ProntuarioCompleto {
  prontuarioId: string
  colaboradorId: string
  nomeCompleto: string
  matricula: string | null
  cargo: string
  nomeSetor: string
  status: StatusColaborador
  alergias: string | null
  tipoSanguineo: string | null
  contatoEmergencia: string | null
  entradas: EntradaProntuario[]
}

export interface ProntuarioFiltroParams {
  especialidade?: EspecialidadeMedica
  exibirSigilo?: boolean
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
  setorId?: string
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

export interface ResumoOperacionalDashboard {
  diasSemAcidenteComAfastamento: number | null
  ultimoAcidenteComAfastamento: string | null
  atendimentosHoje: number | null
  razaoQuaseAcidentePorAcidente: number
  pontosRiscoErgonomicoReduzidos: number
}

export interface ComparativoPeriodoAnterior {
  acidentesPeriodoAnterior: number
  variacaoAcidentes: number
  diasPerdidosAnterior: number
  variacaoDiasPerdidos: number
}

export interface TendenciaMensalItem {
  mesReferencia: string
  acidentes: number
  quaseAcidentes: number
  diasPerdidos: number
}

export interface AcidentePorDiaSemana {
  numeroDia: number
  diaSemana: string
  totalAcidentes: number
}

export interface AcidentePorTurno {
  turno: string
  totalAcidentes: number
}

export interface DashboardCompletoResponse {
  dataInicioFiltro: string | null
  dataFimFiltro: string | null
  kpisGerais: KpisGerais
  resumoOperacional: ResumoOperacionalDashboard
  comparativoPeriodoAnterior: ComparativoPeriodoAnterior
  acidentesPorParteCorpo: AcidentePorParteCorpo[]
  acidentesPorTempoCasa: AcidentePorTempoCasa[]
  acidentesPorSetor: AcidentePorSetor[]
  tendenciaMensal: TendenciaMensalItem[]
  acidentesPorDiaSemana: AcidentePorDiaSemana[]
  acidentesPorTurno: AcidentePorTurno[]
}

export type DashboardResponse = DashboardCompletoResponse

export interface DashboardFiltros {
  dataInicio?: string
  dataFim?: string
}

// ---------- Observações (QR Code) & Pirâmide de Bird ----------
export type TipoObservacao = 'UNSAFE_CONDITION' | 'UNSAFE_ACT'
export type StatusObservacao = 'OPEN' | 'IN_ACTION' | 'RESOLVED' | 'DISMISSED'

export interface Observacao {
  id: string
  numeroProtocolo: string
  nomeReportante: string
  matriculaReportante: string
  setorTrabalhoId: string
  nomeSetorTrabalho?: string
  setorOcorrenciaId: string
  nomeSetorOcorrencia?: string
  tipoObservacao: TipoObservacao
  itemSelecionado: string
  detalhes: string | null
  status: StatusObservacao
  acaoTomada: string | null
  criadoEm: string
  atualizadoEm?: string | null
  tratadoEm?: string | null
}

export interface ObservacaoRequest {
  nomeReportante: string
  matriculaReportante: string
  setorTrabalhoId: string
  setorOcorrenciaId: string
  tipoObservacao: TipoObservacao
  itemSelecionado: string
  detalhes?: string
}

export interface TratarObservacaoRequest {
  status: StatusObservacao
  acaoTomada?: string
}

export interface PiramideBirdResponse {
  acidentesComAfastamentoEFatais: number
  acidentesSemAfastamento: number
  quaseAcidentes: number
  condicoesInseguras: number
  comportamentosInseguros: number
  totalBaseDesvios: number
}

// ---------- Treinamentos & Carteirinha Digital (NRs) ----------
export type StatusTreinamento = 'VALID' | 'EXPIRING' | 'EXPIRED'

export interface TreinamentoCatalogo {
  id: string
  nome: string
  codigoNr: string
  validadeMeses: number
  cargaHorariaHoras: number
}

export interface TreinamentoCatalogoRequest {
  nome: string
  codigoNr: string
  validadeMeses: number
  cargaHorariaHoras: number
}

export interface TreinamentoRealizadoRequest {
  colaboradorId: string
  treinamentoId: string
  dataRealizacao: string
  nomeInstrutor?: string
  urlCertificado?: string
}

export interface TreinamentoCarteirinhaItem {
  id: string
  codigoNr: string
  nomeTreinamento: string
  cargaHorariaHoras: number
  dataRealizacao: string
  dataVencimento: string
  nomeInstrutor: string | null
  urlCertificado: string | null
  status: StatusTreinamento
}

export interface CarteirinhaTreinamento {
  colaboradorId: string
  nomeCompleto: string
  matricula: string | null
  cargo: string
  nomeSetor: string
  treinamentos: TreinamentoCarteirinhaItem[]
}
