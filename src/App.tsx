import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import Acidentes from './pages/Acidentes'
import Colaboradores from './pages/Colaboradores'
import Dashboard from './pages/Dashboard'
import Epis from './pages/Epis'
import Kaizens from './pages/Kaizens'
import Login from './pages/Login'
import PiramideBird from './pages/PiramideBird'
import ProntuarioDigital from './pages/ProntuarioDigital'
import ReportarObservacao from './pages/ReportarObservacao'
import SaudeOcupacional from './pages/SaudeOcupacional'
import Treinamentos from './pages/Treinamentos'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas (sem sidebar e sem autenticação) */}
        <Route path="/login" element={<Login />} />
        <Route path="/reportar" element={<ReportarObservacao />} />

        {/* Rotas autenticadas */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />

            {/* Segurança (edição) e Saúde (somente leitura) */}
            <Route element={<ProtectedRoute allowedRoles={['SEGURANCA', 'SAUDE']} />}>
              <Route path="colaboradores" element={<Colaboradores />} />
            </Route>

            {/* Exclusivo Segurança */}
            <Route element={<ProtectedRoute allowedRoles={['SEGURANCA']} />}>
              <Route path="epis" element={<Epis />} />
              <Route path="kaizens" element={<Kaizens />} />
            </Route>

            {/* Segurança e Supervisor */}
            <Route element={<ProtectedRoute allowedRoles={['SEGURANCA', 'SUPERVISOR']} />}>
              <Route path="acidentes" element={<Acidentes />} />
              <Route path="seguranca/piramide" element={<PiramideBird />} />
              <Route path="observacoes" element={<PiramideBird />} />
              <Route path="treinamentos" element={<Treinamentos />} />
            </Route>

            {/* Exclusivo Saúde */}
            <Route element={<ProtectedRoute allowedRoles={['SAUDE']} />}>
              <Route path="saude" element={<SaudeOcupacional />} />
              <Route path="saude/prontuario/:colaboradorId" element={<ProntuarioDigital />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
