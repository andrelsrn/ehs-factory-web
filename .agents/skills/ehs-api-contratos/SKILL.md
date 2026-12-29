---
name: ehs-api-contratos
description: Contratos REST, DTOs, enums e regras de negócio do backend Spring Boot EHS/SST. Use sempre que criar ou editar services, tipos TypeScript, formulários ou telas que consumam /api/v1.
---

# Contratos da API EHS (`/api/v1`)

Sempre respeite os nomes exatos dos campos e enums abaixo ao integrar telas com o backend:

## 0. Autenticação (`/auth`)
- `POST /auth/login` -> `{ email, senha }` -> `{ token, id, nomeCompleto, email, papel, setorId, nomeSetor }`
- Enum `PapelUsuario`: `SEGURANCA` | `SAUDE` | `SUPERVISOR`

## 1. RH (`/setores` e `/colaboradores`)
- `GET /setores` -> `Array<{ id: string, nome: string, grauRisco: number, ativo: boolean }>`
- `GET /colaboradores` -> Paginado (`content`: `Array<{ id, matricula, nomeCompleto, dataAdmissao, diasDeCasaAtuais, cargo, turno, setorId, nomeSetor, status }>`)
- `POST /colaboradores` -> `{ matricula?, nomeCompleto, cpf (11 dígitos), dataAdmissao (YYYY-MM-DD), cargo, turno, setorId }` (`matricula` opcional; backend gera automaticamente no formato `MAT-YYYY-NNNN`)
- `PUT /colaboradores/{id}` -> `{ nomeCompleto, dataAdmissao (YYYY-MM-DD), cargo, turno, setorId, status }`
- Enum `StatusColaborador`: `ACTIVE` | `ON_LEAVE` | `TERMINATED` | `PRE_ADMISSION` | `UNFIT_ADMISSION`

## 2. EPIs (`/epis` e `/entregas-epi`)
- `GET /epis` -> `Array<{ id, nome, numeroCa, validadeCa, vidaUtilDias, quantidadeEstoque, caVencido }>`
- `POST /epis` -> `{ nome, numeroCa, validadeCa (YYYY-MM-DD), vidaUtilDias, quantidadeEstoque }`
- `POST /entregas-epi` -> `{ colaboradorId, epiId, quantidade, motivoEntrega, tokenAssinaturaColaborador }`
- `GET /entregas-epi/vencendo?dias=15` -> `Array<{ id, colaboradorId, nomeColaborador, matriculaColaborador, epiId, nomeEpi, numeroCa, quantidade, dataEntrega, dataPrevistaTroca, motivoEntrega, hashAssinaturaDigital }>`
- Enum `MotivoEntregaEpi`: `ADMISSION` | `PERIODIC_REPLACEMENT` | `DAMAGE` | `LOSS`

## 3. Acidentes (`/partes-corpo` e `/acidentes`)
- `GET /partes-corpo` -> `Array<{ id, codigoEsocial, nome, grupoAnatomico }>`
- `GET /acidentes` -> `Array<{ id, numeroProtocolo, colaboradorId, nomeColaborador, matriculaColaborador, setorOcorrenciaId, nomeSetorOcorrencia, dataHoraOcorrencia, diasCasaNoAcidente, tipoAcidente, gravidade, parteCorpoAtingida, grupoAnatomico, numeroCat, descricao, analiseHolistica, status }>` (obs.: não há `GET /acidentes/{id}`; o array já traz o objeto completo)
- `POST /acidentes` -> `{ colaboradorId, setorOcorrenciaId, dataHoraOcorrencia (YYYY-MM-DDTHH:mm:ss), tipoAcidente, gravidade, parteCorpoId?, numeroCat?, descricao }`
- `PATCH /acidentes/{id}/analise-holistica` -> `{ categoriaCausaRaiz, cincoPorques: string[], ishikawa: Record<string, string>, resumoAcoesCorretivas, novoStatus? }`
- Enums:
  - `TipoAcidente`: `TYPICAL` | `COMMUTE` | `NEAR_MISS`
  - `GravidadeAcidente`: `WITHOUT_LEAVE` | `WITH_LEAVE` | `FATAL`
  - `StatusAcidente`: `UNDER_INVESTIGATION` | `ACTION_PLAN_OPEN` | `CLOSED`

## 4. Kaizens (`/kaizens`)
- `GET /kaizens` -> `Array<{ id, titulo, nomeAutor, setorId, nomeSetor, categoria, pontuacaoErgonomicaAntes, pontuacaoErgonomicaDepois, reducaoRiscoErgonomico, urlImagemAntes, urlImagemDepois, descricaoProblema, solucaoImplementada, status, criadoEm }>`
- `POST /kaizens` -> `{ titulo, autorId, setorId, categoria, pontuacaoErgonomicaAntes?, urlImagemAntes?, descricaoProblema, solucaoImplementada }`
- `PATCH /kaizens/{id}/avaliar` -> `{ status, pontuacaoErgonomicaDepois?, urlImagemDepois? }`
- Enums:
  - `CategoriaKaizen`: `ERGONOMICS` | `MACHINE_GUARDING` | `CHEMICAL` | `LAYOUT`
  - `StatusKaizen`: `PENDING_REVIEW` | `APPROVED` | `IMPLEMENTED` | `REJECTED`

## 5. Saúde Ocupacional (`/saude/...`)
- `GET /saude/equipe-medica` -> `Array<{ id, nomeCompleto, registroConselho, especialidade, ativo, criadoEm }>`
- `POST /saude/equipe-medica` -> `{ nomeCompleto, registroConselho, especialidade }` (`OCCUPATIONAL_MEDICINE` | `ORTHOPEDICS` | `AUDIOLOGY` | `NURSING` | `PSYCHOLOGY`)
- `GET /saude/consultas` -> `Array<{ id, colaboradorId, nomeColaborador, medicoId, nomeMedico, especialidade?, tipoConsulta, agendadaPara, status, resultadoAso, anotacoesClinicas? }>` (`status`: `SCHEDULED` | `COMPLETED` | `CANCELED`)
- `POST /saude/consultas` -> `{ colaboradorId, medicoId, tipoConsulta, agendadaPara (YYYY-MM-DDTHH:mm:ss futura) }` (`ASO_ADMISSION` | `ASO_PERIODIC` | `ASO_RETURN` | `ASO_DISMISSAL` | `SPECIALTY_CONSULT`)
- `PATCH /saude/consultas/{id}/concluir` -> `{ resultadoAso, anotacoesClinicas? }` (`FIT` | `UNFIT` | `FIT_WITH_RESTRICTIONS`)
- `POST /saude/afastamentos` -> `{ colaboradorId, acidenteId?, dataInicio, dataFim, codigoCid10? }`
- `GET /saude/afastamentos` -> `Array<{ id, colaboradorId, nomeColaborador, setorColaborador, acidenteId, dataInicio, dataFim, totalDias, codigoCid10, encaminhamentoInss }>` (o backend mascara ou libera `codigoCid10` automaticamente conforme o papel JWT; quando restrito, `codigoCid10` vem como `"RESTRITO_LGPD"`).
- `POST /saude/candidatos` -> `{ nomeCompleto, cpf, cargo, turno, setorId, dataAdmissaoPrevista?, medicoId?, agendadaPara? }` -> retorna `ProntuarioCompletoResponse` (`status: PRE_ADMISSION`, `matricula: null`).
- `GET /saude/prontuarios/{colaboradorId}?especialidade={opcional}&exibirSigilo={true|false}` -> `{ prontuarioId, colaboradorId, nomeCompleto, matricula, cargo, nomeSetor, status, alergias, tipoSanguineo, contatoEmergencia, entradas }`.
- `PUT /saude/prontuarios/{colaboradorId}` -> `{ alergias, tipoSanguineo, contatoEmergencia }`.
- `POST /saude/prontuarios/{colaboradorId}/entradas` -> `{ consultaId?, profissionalId, especialidade, tipoEntrada, dadosEstruturados, resultadoTriagem?, anotacoesConfidenciais? }`.
  - `TipoEntradaProntuario`: `ASO_EXAM` | `AUDIOMETRY` | `PSYCHOLOGICAL_EVAL` | `EVOLUTION`
  - `ResultadoTriagem`: `APPROVED` | `RESTRICTED` | `FAILED` | `RETEST`

## 6. Dashboard (`/dashboard`)
- `GET /dashboard?dataInicio=YYYY-MM-DD&dataFim=YYYY-MM-DD`
- Retorno (`DashboardCompletoResponse`):
  - `dataInicioFiltro`, `dataFimFiltro`, `kpisGerais`
  - `resumoOperacional`: `{ diasSemAcidenteComAfastamento, ultimoAcidenteComAfastamento, atendimentosHoje, razaoQuaseAcidentePorAcidente, pontosRiscoErgonomicoReduzidos }`
  - `comparativoPeriodoAnterior`: `{ acidentesPeriodoAnterior, variacaoAcidentes, diasPerdidosAnterior, variacaoDiasPerdidos }`
  - `acidentesPorParteCorpo`, `acidentesPorTempoCasa`, `acidentesPorSetor`
  - `tendenciaMensal`: `Array<{ mesReferencia, acidentes, quaseAcidentes, diasPerdidos }>`
  - `acidentesPorDiaSemana`: `Array<{ numeroDia, diaSemana, totalAcidentes }>`
  - `acidentesPorTurno`: `Array<{ turno, totalAcidentes }>`
- `GET /dashboard/piramide-bird?dataInicio=YYYY-MM-DD&dataFim=YYYY-MM-DD` -> `{ acidentesComAfastamentoEFatais, acidentesSemAfastamento, quaseAcidentes, condicoesInseguras, comportamentosInseguros, totalBaseDesvios }`

## 7. Observações via QR Code (`/observacoes`)
- `POST /observacoes` -> `{ nomeReportante, matriculaReportante, setorTrabalhoId, setorOcorrenciaId, tipoObservacao, itemSelecionado, detalhes? }` -> retorna `Observacao` com `numeroProtocolo`
- `GET /observacoes` -> `Array<{ id, numeroProtocolo, nomeReportante, matriculaReportante, setorTrabalhoId, nomeSetorTrabalho?, setorOcorrenciaId, nomeSetorOcorrencia?, tipoObservacao, itemSelecionado, detalhes, status, acaoTomada, criadoEm }>`
- `PATCH /observacoes/{id}/tratar` -> `{ status, acaoTomada? }`
- Enums:
  - `TipoObservacao`: `UNSAFE_CONDITION` | `UNSAFE_ACT`
  - `StatusObservacao`: `OPEN` | `IN_ACTION` | `RESOLVED` | `DISMISSED`

## 8. Treinamentos & Carteirinha Digital (`/treinamentos`)
- `GET /treinamentos/catalogo` -> `Array<{ id, nome, codigoNr, validadeMeses, cargaHorariaHoras }>`
- `POST /treinamentos/catalogo` -> `{ nome, codigoNr, validadeMeses, cargaHorariaHoras }`
- `POST /treinamentos/realizados` -> `{ colaboradorId, treinamentoId, dataRealizacao (YYYY-MM-DD), nomeInstrutor?, urlCertificado? }`
- `GET /treinamentos/carteirinha/{colaboradorId}` -> `{ colaboradorId, nomeCompleto, matricula, cargo, nomeSetor, treinamentos: Array<{ id, codigoNr, nomeTreinamento, cargaHorariaHoras, dataRealizacao, dataVencimento, nomeInstrutor, urlCertificado, status }> }`
- Enum `StatusTreinamento`: `VALID` | `EXPIRING` | `EXPIRED`