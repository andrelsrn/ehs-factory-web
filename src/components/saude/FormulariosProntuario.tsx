import { useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Ear, HeartPulse, Loader2, Lock, ShieldAlert, Sparkles } from 'lucide-react'
import { adicionarEntradaProntuario, getErrorMessage } from '../../services/api'
import type {
  ConsultaOcupacional,
  DadosEstruturadosProntuario,
  EntradaProntuario,
  EspecialidadeMedica,
  MembroEquipeMedica,
  ResultadoTriagem,
} from '../../services/api'
import { Badge } from '../ui/Badge'
import {
  ESPECIALIDADE_MEDICA_LABEL,
  RESULTADOS_TRIAGEM_OPCOES,
  RESULTADO_TRIAGEM_LABEL,
  RESULTADO_TRIAGEM_TOM,
  TIPO_CONSULTA_LABEL,
} from '../../utils/saude'
import { formatarDataHoraBr } from '../../utils/acidentes'

interface PropsBaseFormulario {
  colaboradorId: string
  equipeMedica: MembroEquipeMedica[]
  consultasColaborador: ConsultaOcupacional[]
  onRegistrado: (entrada: EntradaProntuario) => void
}

const INPUT_CLS =
  'mt-1 block w-full rounded-xl border border-line bg-subcard px-3.5 py-2.5 text-sm text-main outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

function ordenarProfissionais(equipe: MembroEquipeMedica[], preferida: EspecialidadeMedica) {
  return [...equipe.filter((m) => m.ativo !== false)].sort((a, b) => {
    const aPref = a.especialidade === preferida ? 0 : 1
    const bPref = b.especialidade === preferida ? 0 : 1
    return aPref - bPref || a.nomeCompleto.localeCompare(b.nomeCompleto)
  })
}

/* ==================== 1. MEDICINA DO TRABALHO / ASO ==================== */
export function FormMedicinaAso({
  colaboradorId,
  equipeMedica,
  consultasColaborador,
  onRegistrado,
}: PropsBaseFormulario) {
  const profissionais = ordenarProfissionais(equipeMedica, 'OCCUPATIONAL_MEDICINE')

  const [profissionalId, setProfissionalId] = useState('')
  const [consultaId, setConsultaId] = useState('')
  const [pressaoArterial, setPressaoArterial] = useState('')
  const [frequenciaCardiaca, setFrequenciaCardiaca] = useState('')
  const [pesoKg, setPesoKg] = useState('')
  const [alturaCm, setAlturaCm] = useState('')
  const [anamneseOcupacional, setAnamneseOcupacional] = useState('')
  const [examesComplementares, setExamesComplementares] = useState('')
  const [restricoesLaborais, setRestricoesLaborais] = useState('')
  const [resultadoTriagem, setResultadoTriagem] = useState<ResultadoTriagem>('APPROVED')

  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    if (!profissionalId) {
      setErro('Selecione o médico ou profissional responsável pelo exame.')
      return
    }
    if (!anamneseOcupacional.trim()) {
      setErro('Preencha a anamnese ocupacional.')
      return
    }

    const dadosEstruturados: DadosEstruturadosProntuario = {
      pressaoArterial: pressaoArterial.trim() || null,
      frequenciaCardiaca: frequenciaCardiaca.trim() !== '' ? Number(frequenciaCardiaca) : null,
      pesoKg: pesoKg.trim() !== '' ? Number(pesoKg) : null,
      alturaCm: alturaCm.trim() !== '' ? Number(alturaCm) : null,
      anamneseOcupacional: anamneseOcupacional.trim(),
      examesComplementares: examesComplementares.trim() || null,
      restricoesLaborais: restricoesLaborais.trim() || null,
    }

    setEnviando(true)
    setErro(null)
    try {
      const criada = await adicionarEntradaProntuario(colaboradorId, {
        consultaId: consultaId || undefined,
        profissionalId,
        especialidade: 'OCCUPATIONAL_MEDICINE',
        tipoEntrada: 'ASO_EXAM',
        dadosEstruturados,
        resultadoTriagem,
      })
      setPressaoArterial('')
      setFrequenciaCardiaca('')
      setPesoKg('')
      setAlturaCm('')
      setAnamneseOcupacional('')
      setExamesComplementares('')
      setRestricoesLaborais('')
      onRegistrado(criada)
    } catch (err) {
      setErro(getErrorMessage(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate className="space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <HeartPulse className="h-4 w-4 text-accent" />
        <h3 className="text-sm font-bold text-main">Registrar Avaliação Clínica / Exame ASO</h3>
      </div>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Profissional Examinador *</span>
          <select
            value={profissionalId}
            onChange={(e) => setProfissionalId(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="">Selecione o médico / profissional...</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nomeCompleto} ({p.registroConselho} · {ESPECIALIDADE_MEDICA_LABEL[p.especialidade]})
              </option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Vincular Consulta Agendada (opcional)
          </span>
          <select value={consultaId} onChange={(e) => setConsultaId(e.target.value)} className={INPUT_CLS}>
            <option value="">Sem vínculo direto</option>
            {consultasColaborador.map((c) => (
              <option key={c.id} value={c.id}>
                {TIPO_CONSULTA_LABEL[c.tipoConsulta]} — {formatarDataHoraBr(c.agendadaPara)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Pressão Arterial</span>
          <input
            type="text"
            value={pressaoArterial}
            onChange={(e) => setPressaoArterial(e.target.value)}
            placeholder="Ex.: 120/80 mmHg"
            className={`${INPUT_CLS} tabular-nums`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Freq. Cardíaca (bpm)</span>
          <input
            type="number"
            min={30}
            max={240}
            value={frequenciaCardiaca}
            onChange={(e) => setFrequenciaCardiaca(e.target.value)}
            placeholder="Ex.: 72"
            className={`${INPUT_CLS} tabular-nums`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Peso (kg)</span>
          <input
            type="number"
            min={20}
            max={300}
            step="0.1"
            value={pesoKg}
            onChange={(e) => setPesoKg(e.target.value)}
            placeholder="Ex.: 76.5"
            className={`${INPUT_CLS} tabular-nums`}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Altura (cm)</span>
          <input
            type="number"
            min={100}
            max={250}
            value={alturaCm}
            onChange={(e) => setAlturaCm(e.target.value)}
            placeholder="Ex.: 175"
            className={`${INPUT_CLS} tabular-nums`}
          />
        </label>

        <label className="block sm:col-span-2 lg:col-span-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Anamnese Ocupacional *</span>
          <textarea
            rows={3}
            value={anamneseOcupacional}
            onChange={(e) => setAnamneseOcupacional(e.target.value)}
            placeholder="Histórico clínico-ocupacional, exposição a agentes físicos/químicos/ergonômicos e queixas atuais..."
            className={INPUT_CLS}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Exames Complementares</span>
          <input
            type="text"
            value={examesComplementares}
            onChange={(e) => setExamesComplementares(e.target.value)}
            placeholder="Ex.: Hemograma normal, Acuidade visual 20/20, ECG sem alterações"
            className={INPUT_CLS}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Restrições Laborais</span>
          <input
            type="text"
            value={restricoesLaborais}
            onChange={(e) => setRestricoesLaborais(e.target.value)}
            placeholder="Ex.: Sem restrições / Evitar carga > 15kg"
            className={INPUT_CLS}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Resultado da Triagem *</span>
          <select
            value={resultadoTriagem}
            onChange={(e) => setResultadoTriagem(e.target.value as ResultadoTriagem)}
            className={INPUT_CLS}
          >
            {RESULTADOS_TRIAGEM_OPCOES.map((op) => (
              <option key={op.valor} value={op.valor}>
                {op.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
          {enviando ? 'Salvando...' : 'Registrar Exame Clínico'}
        </button>
      </div>
    </form>
  )
}

/* ==================== 2. FONOAUDIOLOGIA / AUDIOMETRIA ==================== */
export function FormFonoaudiologia({
  colaboradorId,
  equipeMedica,
  consultasColaborador,
  onRegistrado,
}: PropsBaseFormulario) {
  const profissionais = ordenarProfissionais(equipeMedica, 'AUDIOLOGY')

  const [profissionalId, setProfissionalId] = useState('')
  const [consultaId, setConsultaId] = useState('')
  const [tipoExame, setTipoExame] = useState<'ADMISSIONAL' | 'PERIODICO' | 'RETORNO'>('ADMISSIONAL')
  const [repousoAcusticoHoras, setRepousoAcusticoHoras] = useState('14')
  const [odStatus, setOdStatus] = useState('NORMAL')
  const [odObs, setOdObs] = useState('')
  const [oeStatus, setOeStatus] = useState('NORMAL')
  const [oeObs, setOeObs] = useState('')
  const [recomendacao, setRecomendacao] = useState('')
  const [resultadoTriagem, setResultadoTriagem] = useState<ResultadoTriagem>('APPROVED')

  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const passouTriagem = resultadoTriagem === 'APPROVED' || resultadoTriagem === 'RESTRICTED'

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    if (!profissionalId) {
      setErro('Selecione o fonoaudiólogo ou profissional responsável.')
      return
    }

    const dadosEstruturados: DadosEstruturadosProntuario = {
      tipoExame,
      repousoAcusticoHoras: repousoAcusticoHoras.trim() !== '' ? Number(repousoAcusticoHoras) : null,
      orelhaDireita: {
        status: odStatus,
        observacao: odObs.trim() || null,
      },
      orelhaEsquerda: {
        status: oeStatus,
        observacao: oeObs.trim() || null,
      },
      recomendacao: recomendacao.trim() || null,
    }

    setEnviando(true)
    setErro(null)
    try {
      const criada = await adicionarEntradaProntuario(colaboradorId, {
        consultaId: consultaId || undefined,
        profissionalId,
        especialidade: 'AUDIOLOGY',
        tipoEntrada: 'AUDIOMETRY',
        dadosEstruturados,
        resultadoTriagem,
      })
      setOdObs('')
      setOeObs('')
      setRecomendacao('')
      onRegistrado(criada)
    } catch (err) {
      setErro(getErrorMessage(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <Ear className="h-4 w-4 text-accent" />
          <h3 className="text-sm font-bold text-main">Registrar Audiometria Ocupacional</h3>
        </div>
        <Badge tom={RESULTADO_TRIAGEM_TOM[resultadoTriagem]}>
          Parecer: {RESULTADO_TRIAGEM_LABEL[resultadoTriagem]}
        </Badge>
      </div>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Fonoaudiólogo / Profissional *
          </span>
          <select
            value={profissionalId}
            onChange={(e) => setProfissionalId(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="">Selecione o profissional...</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nomeCompleto} ({p.registroConselho} · {ESPECIALIDADE_MEDICA_LABEL[p.especialidade]})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Tipo de Exame *</span>
          <select
            value={tipoExame}
            onChange={(e) => setTipoExame(e.target.value as 'ADMISSIONAL' | 'PERIODICO' | 'RETORNO')}
            className={INPUT_CLS}
          >
            <option value="ADMISSIONAL">Admissional</option>
            <option value="PERIODICO">Periódico</option>
            <option value="RETORNO">Retorno ao Trabalho</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Repouso Acústico (horas)</span>
          <input
            type="number"
            min={0}
            max={72}
            value={repousoAcusticoHoras}
            onChange={(e) => setRepousoAcusticoHoras(e.target.value)}
            className={`${INPUT_CLS} tabular-nums`}
          />
        </label>

        {/* Orelha Direita */}
        <div className="rounded-2xl border border-line bg-subcard/60 p-3.5 sm:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wide text-main">Orelha Direita (OD)</p>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-medium text-muted">Limiar / Status</span>
              <select value={odStatus} onChange={(e) => setOdStatus(e.target.value)} className={INPUT_CLS}>
                <option value="NORMAL">Normal (≤ 25 dB)</option>
                <option value="ALTERADO_LEVE">Alteração Leve</option>
                <option value="ALTERADO_MODERADO">Alteração Moderada</option>
                <option value="ALTERADO_SEVERO">Alteração Severa</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted">Observação OD</span>
              <input
                type="text"
                value={odObs}
                onChange={(e) => setOdObs(e.target.value)}
                placeholder="Ex.: Limiares dentro do padrão"
                className={INPUT_CLS}
              />
            </label>
          </div>
        </div>

        {/* Orelha Esquerda */}
        <div className="rounded-2xl border border-line bg-subcard/60 p-3.5 sm:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wide text-main">Orelha Esquerda (OE)</p>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-medium text-muted">Limiar / Status</span>
              <select value={oeStatus} onChange={(e) => setOeStatus(e.target.value)} className={INPUT_CLS}>
                <option value="NORMAL">Normal (≤ 25 dB)</option>
                <option value="ALTERADO_LEVE">Alteração Leve</option>
                <option value="ALTERADO_MODERADO">Alteração Moderada</option>
                <option value="ALTERADO_SEVERO">Alteração Severa</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-muted">Observação OE</span>
              <input
                type="text"
                value={oeObs}
                onChange={(e) => setOeObs(e.target.value)}
                placeholder="Ex.: Entalhe leve em 4 kHz"
                className={INPUT_CLS}
              />
            </label>
          </div>
        </div>

        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Recomendação (PCA / Protetor Auricular)
          </span>
          <input
            type="text"
            value={recomendacao}
            onChange={(e) => setRecomendacao(e.target.value)}
            placeholder="Ex.: Uso obrigatório de protetor auricular tipo concha em área > 85 dB"
            className={INPUT_CLS}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Vincular Consulta (opcional)
          </span>
          <select value={consultaId} onChange={(e) => setConsultaId(e.target.value)} className={INPUT_CLS}>
            <option value="">Sem vínculo direto</option>
            {consultasColaborador.map((c) => (
              <option key={c.id} value={c.id}>
                {TIPO_CONSULTA_LABEL[c.tipoConsulta]} — {formatarDataHoraBr(c.agendadaPara)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Resultado da Triagem *</span>
          <select
            value={resultadoTriagem}
            onChange={(e) => setResultadoTriagem(e.target.value as ResultadoTriagem)}
            className={INPUT_CLS}
          >
            {RESULTADOS_TRIAGEM_OPCOES.map((op) => (
              <option key={op.valor} value={op.valor}>
                {op.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Destaque visual de aprovação / reprovação na triagem audiométrica */}
      <div
        className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold ${
          passouTriagem
            ? 'border-success/30 bg-mint text-mint-text'
            : 'border-risk/30 bg-risk-bg text-risk'
        }`}
      >
        {passouTriagem ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : (
          <ShieldAlert className="h-4 w-4 shrink-0" />
        )}
        <span>
          {resultadoTriagem === 'APPROVED' && 'Triagem Audiométrica: APROVADO — apto para exposição ocupacional com EPI.'}
          {resultadoTriagem === 'RESTRICTED' &&
            'Triagem Audiométrica: APTO COM RESTRIÇÃO — requer acompanhamento no PCA.'}
          {resultadoTriagem === 'FAILED' &&
            'Triagem Audiométrica: NÃO PASSOU / ALTERADO — encaminhar para avaliação otorrinolaringológica.'}
          {resultadoTriagem === 'RETEST' &&
            'Triagem Audiométrica: REAVALIAR — repetir exame após repouso acústico mínimo de 14h.'}
        </span>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
          {enviando ? 'Salvando...' : 'Registrar Audiometria'}
        </button>
      </div>
    </form>
  )
}

/* ==================== 3. PSICOLOGIA OCUPACIONAL ==================== */
export function FormPsicologia({
  colaboradorId,
  equipeMedica,
  consultasColaborador,
  onRegistrado,
}: PropsBaseFormulario) {
  const profissionais = ordenarProfissionais(equipeMedica, 'PSYCHOLOGY')

  const [profissionalId, setProfissionalId] = useState('')
  const [consultaId, setConsultaId] = useState('')
  const [motivoAvaliacao, setMotivoAvaliacao] = useState('Avaliação Psicossocial Admissional')
  const [aptoFuncaoCritica, setAptoFuncaoCritica] = useState(true)
  const [recomendacaoAcompanhamento, setRecomendacaoAcompanhamento] = useState('')
  const [resultadoTriagem, setResultadoTriagem] = useState<ResultadoTriagem>('APPROVED')
  const [anotacoesConfidenciais, setAnotacoesConfidenciais] = useState('')

  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const aoEnviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return

    if (!profissionalId) {
      setErro('Selecione o psicólogo responsável pela avaliação.')
      return
    }
    if (!motivoAvaliacao.trim()) {
      setErro('Informe o motivo da avaliação psicológica.')
      return
    }

    const dadosEstruturados: DadosEstruturadosProntuario = {
      motivoAvaliacao: motivoAvaliacao.trim(),
      aptoFuncaoCritica,
      recomendacaoAcompanhamento: recomendacaoAcompanhamento.trim() || null,
    }

    setEnviando(true)
    setErro(null)
    try {
      const criada = await adicionarEntradaProntuario(colaboradorId, {
        consultaId: consultaId || undefined,
        profissionalId,
        especialidade: 'PSYCHOLOGY',
        tipoEntrada: 'PSYCHOLOGICAL_EVAL',
        dadosEstruturados,
        resultadoTriagem,
        anotacoesConfidenciais: anotacoesConfidenciais.trim() || undefined,
      })
      setRecomendacaoAcompanhamento('')
      setAnotacoesConfidenciais('')
      onRegistrado(criada)
    } catch (err) {
      setErro(getErrorMessage(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate className="space-y-4">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <Sparkles className="h-4 w-4 text-accent" />
        <h3 className="text-sm font-bold text-main">Registrar Avaliação Psicológica / Psicossocial</h3>
      </div>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Psicólogo Responsável *</span>
          <select
            value={profissionalId}
            onChange={(e) => setProfissionalId(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="">Selecione o psicólogo (CRP)...</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nomeCompleto} ({p.registroConselho} · {ESPECIALIDADE_MEDICA_LABEL[p.especialidade]})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Vincular Consulta (opcional)
          </span>
          <select value={consultaId} onChange={(e) => setConsultaId(e.target.value)} className={INPUT_CLS}>
            <option value="">Sem vínculo direto</option>
            {consultasColaborador.map((c) => (
              <option key={c.id} value={c.id}>
                {TIPO_CONSULTA_LABEL[c.tipoConsulta]} — {formatarDataHoraBr(c.agendadaPara)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Motivo da Avaliação *</span>
          <input
            type="text"
            value={motivoAvaliacao}
            onChange={(e) => setMotivoAvaliacao(e.target.value)}
            placeholder="Ex.: Admissional, NR-35 (Altura), NR-33 (Espaço Confinado)..."
            className={INPUT_CLS}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Resultado da Triagem *</span>
          <select
            value={resultadoTriagem}
            onChange={(e) => setResultadoTriagem(e.target.value as ResultadoTriagem)}
            className={INPUT_CLS}
          >
            {RESULTADOS_TRIAGEM_OPCOES.map((op) => (
              <option key={op.valor} value={op.valor}>
                {op.rotulo}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-3 rounded-2xl border border-line bg-subcard p-3.5 sm:col-span-2">
          <input
            type="checkbox"
            checked={aptoFuncaoCritica}
            onChange={(e) => setAptoFuncaoCritica(e.target.checked)}
            className="h-4 w-4 rounded accent-[#10B981]"
          />
          <span className="text-sm font-semibold text-main">
            Apto psicologicamente para funções críticas (NR-33 / NR-35 / Operação de máquinas)
          </span>
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Recomendação de Acompanhamento (visível no prontuário geral)
          </span>
          <input
            type="text"
            value={recomendacaoAcompanhamento}
            onChange={(e) => setRecomendacaoAcompanhamento(e.target.value)}
            placeholder="Ex.: Reavaliação anual conforme PCMSO"
            className={INPUT_CLS}
          />
        </label>

        <div className="rounded-2xl border border-line bg-subcard/50 p-4 sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-main">
              Anotações Confidenciais de Psicologia (opcional)
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
              <Lock className="h-3 w-3" />
              Sigilo LGPD / CFP
            </span>
          </div>
          <textarea
            rows={3}
            value={anotacoesConfidenciais}
            onChange={(e) => setAnotacoesConfidenciais(e.target.value)}
            placeholder="Anotações clínicas restritas. Ficam ocultas como RESTRITO_LGPD quando o modo de sigilo estiver desativado."
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center gap-2 rounded-full bg-anchor px-5 py-2.5 text-[13px] font-bold text-anchor-text transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
          {enviando ? 'Salvando...' : 'Registrar Avaliação Psicológica'}
        </button>
      </div>
    </form>
  )
}
