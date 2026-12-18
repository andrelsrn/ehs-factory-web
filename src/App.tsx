import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Acidentes from './pages/Acidentes'
import Colaboradores from './pages/Colaboradores'
import Dashboard from './pages/Dashboard'
import Epis from './pages/Epis'
import Kaizens from './pages/Kaizens'
import ProntuarioDigital from './pages/ProntuarioDigital'
import SaudeOcupacional from './pages/SaudeOcupacional'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="colaboradores" element={<Colaboradores />} />
          <Route path="epis" element={<Epis />} />
          <Route path="acidentes" element={<Acidentes />} />
          <Route path="kaizens" element={<Kaizens />} />
          <Route path="saude" element={<SaudeOcupacional />} />
          <Route path="saude/prontuario/:colaboradorId" element={<ProntuarioDigital />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
