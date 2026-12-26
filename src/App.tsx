import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Acidentes from './pages/Acidentes'
import Colaboradores from './pages/Colaboradores'
import Dashboard from './pages/Dashboard'
import Epis from './pages/Epis'
import Kaizens from './pages/Kaizens'
import PiramideBird from './pages/PiramideBird'
import ProntuarioDigital from './pages/ProntuarioDigital'
import ReportarObservacao from './pages/ReportarObservacao'
import SaudeOcupacional from './pages/SaudeOcupacional'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota pública mobile-first via QR Code (sem sidebar) */}
        <Route path="/reportar" element={<ReportarObservacao />} />

        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="colaboradores" element={<Colaboradores />} />
          <Route path="epis" element={<Epis />} />
          <Route path="acidentes" element={<Acidentes />} />
          <Route path="seguranca/piramide" element={<PiramideBird />} />
          <Route path="kaizens" element={<Kaizens />} />
          <Route path="saude" element={<SaudeOcupacional />} />
          <Route path="saude/prontuario/:colaboradorId" element={<ProntuarioDigital />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
