import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, definirAoExpirar, sessaoStore, type Sessao, type Usuario } from './api'

interface AuthCtx {
  usuario: Usuario | null
  entrar: (email: string, senha: string) => Promise<void>
  registrar: (nome: string, email: string, senha: string) => Promise<void>
  sair: () => void
  /** Troca os dados do usuário guardados (ex.: depois de mudar o nome). */
  atualizarUsuario: (dados: Partial<Usuario>) => void
  /** Troca a sessão inteira (ex.: depois de mudar a senha, a API devolve tokens novos). */
  trocarSessao: (sessao: Sessao) => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [usuario, setUsuario] = useState<Usuario | null>(() => sessaoStore.ler()?.usuario ?? null)

  const sair = useCallback(() => {
    sessaoStore.limpar()
    setUsuario(null)
    qc.clear()
  }, [qc])

  // Sessão expirada: mesmo efeito do "Sair" (inclusive limpar os dados em cache)
  useEffect(() => {
    definirAoExpirar(sair)
  }, [sair])

  const trocarSessao = useCallback((sessao: Sessao) => {
    sessaoStore.salvar(sessao)
    setUsuario(sessao.usuario)
  }, [])

  const entrar = useCallback(async (email: string, senha: string) => {
    trocarSessao(await api.login(email, senha))
  }, [trocarSessao])

  const registrar = useCallback(async (nome: string, email: string, senha: string) => {
    trocarSessao(await api.registrar(nome, email, senha))
  }, [trocarSessao])

  const atualizarUsuario = useCallback((dados: Partial<Usuario>) => {
    const sessao = sessaoStore.ler()
    setUsuario((u) => {
      if (!u) return u
      const novo = { ...u, ...dados }
      if (sessao) sessaoStore.salvar({ ...sessao, usuario: novo })
      return novo
    })
  }, [])

  const valor = useMemo(
    () => ({ usuario, entrar, registrar, sair, atualizarUsuario, trocarSessao }),
    [usuario, entrar, registrar, sair, atualizarUsuario, trocarSessao],
  )
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
