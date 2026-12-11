import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { Shell } from './components/Shell'
import { Conferencia } from './pages/Conferencia'
import { Configuracoes } from './pages/Configuracoes'
import { Documento } from './pages/Documento'
import { Documentos } from './pages/Documentos'
import { Inicio } from './pages/Inicio'
import { Login } from './pages/Login'
import { Planilhas } from './pages/Planilhas'
import { VisaoGeral } from './pages/VisaoGeral'

export default function App() {
  const { usuario } = useAuth()
  const [acesso, setAcesso] = useState<'entrar' | 'criar' | null>(null)

  if (!usuario)
    return (
      <>
        <Inicio aoEntrar={() => setAcesso('entrar')} aoCriarConta={() => setAcesso('criar')} />
        {/* desmonta ao fechar, então cada abertura começa com o formulário limpo */}
        {acesso && <Login modoInicial={acesso} aoFechar={() => setAcesso(null)} />}
      </>
    )

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<VisaoGeral />} />
          {/* Entrada agora fica dentro de Documentos e o Assistente virou o balão do canto */}
          <Route path="entrada" element={<Navigate to="/documentos?enviar=1" replace />} />
          <Route path="documentos" element={<Documentos />} />
          <Route path="documentos/:id" element={<Documento />} />
          <Route path="conferencia" element={<Conferencia />} />
          <Route path="assistente" element={<Navigate to="/" replace />} />
          <Route path="planilhas" element={<Planilhas />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
