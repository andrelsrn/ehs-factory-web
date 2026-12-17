import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Colaboradores from './pages/Colaboradores'
import Dashboard from './pages/Dashboard'
import EmConstrucao from './pages/EmConstrucao'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="colaboradores" element={<Colaboradores />} />
          <Route path="epis" element={<EmConstrucao titulo="Controle de EPIs" />} />
          <Route path="acidentes" element={<EmConstrucao titulo="Acidentes" />} />
          <Route path="kaizens" element={<EmConstrucao titulo="Kaizens" />} />
          <Route path="saude" element={<EmConstrucao titulo="Saúde Ocupacional" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
