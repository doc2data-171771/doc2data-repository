// Preferências do usuário guardadas neste navegador (localStorage).
// Um "store" simples: qualquer tela que use usePreferencias() é atualizada na hora
// quando outra tela muda algo (ex.: o botão de tema da barra lateral e a tela de Configurações).

import { useSyncExternalStore } from 'react'
import type { Formato } from './api'

export type Tema = 'escuro' | 'claro' | 'sistema'

export interface Preferencias {
  tema: Tema
  /** Entrada: começar a leitura pela IA assim que o envio termina. */
  lerAoEnviar: boolean
  /** Conferência: abrir o próximo documento da fila depois de aprovar ou rejeitar. */
  avancarAposConferir: boolean
  /** Planilhas: formato marcado ao abrir a tela. */
  formatoPlanilha: Formato
}

const PADRAO: Preferencias = {
  tema: 'escuro', // escuro por padrão, como o Linear
  lerAoEnviar: true,
  avancarAposConferir: true,
  formatoPlanilha: 'xlsx',
}

// O tema continua na chave antiga para não perder a escolha de quem já usava o app.
const CHAVE_TEMA = 'doc2data.tema'
const CHAVE = 'doc2data.preferencias'

function ler(): Preferencias {
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Preferencias>
    const tema = localStorage.getItem(CHAVE_TEMA)
    return {
      ...PADRAO,
      ...salvas,
      tema: tema === 'claro' || tema === 'escuro' || tema === 'sistema' ? tema : PADRAO.tema,
    }
  } catch {
    return PADRAO
  }
}

let atual = ler()
const ouvintes = new Set<() => void>()

const midiaEscura = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

/** Aplica o tema na página (classe "dark" no <html>). */
export function aplicarTema(tema: Tema = atual.tema) {
  const escuro = tema === 'sistema' ? !!midiaEscura?.matches : tema === 'escuro'
  document.documentElement.classList.toggle('dark', escuro)
}

// No tema "sistema", acompanha a troca de claro/escuro do computador
midiaEscura?.addEventListener('change', () => {
  if (atual.tema === 'sistema') {
    aplicarTema()
    ouvintes.forEach((f) => f())
  }
})

export function definirPreferencia<K extends keyof Preferencias>(chave: K, valor: Preferencias[K]) {
  atual = { ...atual, [chave]: valor }
  try {
    const { tema, ...resto } = atual
    localStorage.setItem(CHAVE_TEMA, tema)
    localStorage.setItem(CHAVE, JSON.stringify(resto))
  } catch {
    /* navegação privada: vale só enquanto a aba estiver aberta */
  }
  if (chave === 'tema') aplicarTema()
  ouvintes.forEach((f) => f())
}

/** Volta tudo ao padrão (usado ao excluir a conta). */
export function limparPreferencias() {
  try {
    localStorage.removeItem(CHAVE)
    localStorage.removeItem(CHAVE_TEMA)
  } catch {
    /* ignora */
  }
  atual = { ...PADRAO }
  aplicarTema()
  ouvintes.forEach((f) => f())
}

function assinar(f: () => void) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

export function usePreferencias() {
  return useSyncExternalStore(assinar, () => atual)
}

/** O tema que está de fato na tela agora (resolve "sistema"). */
export function temaEfetivo(tema: Tema): 'escuro' | 'claro' {
  if (tema !== 'sistema') return tema
  return midiaEscura?.matches ? 'escuro' : 'claro'
}
