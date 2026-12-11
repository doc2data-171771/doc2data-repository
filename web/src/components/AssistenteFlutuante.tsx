import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowUp, Sparkles, X } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmt } from '../lib/format'
import { mensagemDe } from './ui'

interface Mensagem {
  de: 'voce' | 'ia'
  texto: string
  erro?: boolean
  analisados?: number
  total?: number
}

const SUGESTOES = [
  'Qual é a soma dos valores de todos os documentos?',
  'Liste os boletos com vencimento nos próximos 30 dias.',
  'Quais documentos têm CNPJ ou CPF repetido?',
  'Resuma os documentos que ainda faltam conferir.',
]

// Documentos marcados na tela aberta: quando há algum, o assistente pergunta só sobre eles.
let foco: string[] = []
const ouvintes = new Set<() => void>()
function definirFoco(ids: string[]) {
  foco = ids
  ouvintes.forEach((f) => f())
}

/** Use nas telas com documentos marcáveis para o assistente perguntar só sobre os marcados. */
export function useFocoAssistente(ids: string[]) {
  const chave = ids.join(',')
  useEffect(() => {
    definirFoco(chave ? chave.split(',') : [])
    return () => definirFoco([])
  }, [chave])
}

/** Assistente IA em um balão no canto da tela, disponível em todas as páginas da área logada. */
export function AssistenteFlutuante() {
  const { usuario } = useAuth()
  const [aberto, setAberto] = useState(false)
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [texto, setTexto] = useState('')
  const lista = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const marcados = useSyncExternalStore(
    (cb) => {
      ouvintes.add(cb)
      return () => ouvintes.delete(cb)
    },
    () => foco,
  )

  const perguntar = useMutation({
    mutationFn: ({ pergunta, ids }: { pergunta: string; ids: string[] }) => api.perguntar(pergunta, ids),
    onSuccess: (r) =>
      setMensagens((m) => [...m, { de: 'ia', texto: r.resposta, analisados: r.documentos_analisados, total: r.documentos_total }]),
    onError: (e) => setMensagens((m) => [...m, { de: 'ia', texto: mensagemDe(e), erro: true }]),
  })

  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight
  }, [mensagens.length, perguntar.isPending, aberto])

  useEffect(() => {
    if (!aberto) return
    campo.current?.focus()
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [aberto])

  function enviar(pergunta: string) {
    const p = pergunta.trim()
    if (!p || perguntar.isPending) return
    setMensagens((m) => [...m, { de: 'voce', texto: p }])
    setTexto('')
    perguntar.mutate({ pergunta: p, ids: marcados })
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault()
    enviar(texto)
  }

  return (
    <>
      {aberto && (
        <section
          aria-label="Assistente IA"
          className="fixed z-40 bottom-20 right-4 sm:right-6 w-[min(400px,calc(100vw-32px))] h-[min(560px,calc(100dvh-112px))] flex flex-col rounded-[14px] border border-rule-strong bg-sheet shadow-2xl"
        >
          <header className="flex items-center gap-2.5 px-4 h-12 border-b border-rule shrink-0">
            <span className="size-6 rounded-full grid place-items-center bg-stamp text-white">
              <Sparkles className="size-3.5" />
            </span>
            <div className="flex-1 min-w-0 leading-tight">
              <h2 className="text-[13.5px] font-semibold">Assistente IA</h2>
              <p className="text-[11.5px] text-ink-3 truncate">
                {marcados.length
                  ? `Sobre ${marcados.length === 1 ? 'o documento marcado' : `os ${marcados.length} documentos marcados`}`
                  : 'Sobre todos os seus documentos lidos'}
              </p>
            </div>
            <button onClick={() => setAberto(false)} className="p-1.5 rounded-[6px] text-ink-3 hover:text-ink hover:bg-sunk" aria-label="Fechar assistente">
              <X className="size-4" />
            </button>
          </header>

          <div ref={lista} className="flex-1 overflow-y-auto px-4 py-4 space-y-4" aria-live="polite">
            {!mensagens.length && (
              <div className="pt-2 text-center">
                <p className="text-[14px] font-medium">O que você quer saber dos seus documentos?</p>
                <p className="text-[12.5px] text-ink-3 mt-1">Marque documentos na Conferência ou em Documentos para perguntar só sobre eles.</p>
                <div className="mt-4 grid gap-2 text-left">
                  {SUGESTOES.map((s) => (
                    <button
                      key={s}
                      onClick={() => enviar(s)}
                      className="px-3 py-2 rounded-[8px] border border-rule bg-paper/40 hover:bg-sunk hover:border-rule-strong text-[12.5px] text-ink-2 hover:text-ink transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mensagens.map((m, i) => (
              <div key={i} className={clsx('flex gap-2.5', m.de === 'voce' && 'flex-row-reverse')}>
                <div
                  className={clsx(
                    'size-6 shrink-0 rounded-full grid place-items-center text-[9.5px] font-semibold',
                    m.de === 'voce' ? 'bg-sunk text-ink-2' : 'bg-stamp text-white',
                  )}
                  aria-hidden
                >
                  {m.de === 'voce' ? (usuario ? fmt.iniciais(usuario.nome) : 'VC') : <Sparkles className="size-3" />}
                </div>
                <div
                  className={clsx(
                    'rounded-[10px] px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap break-words min-w-0',
                    m.de === 'voce' ? 'bg-stamp-soft text-ink' : m.erro ? 'bg-err-soft text-err border border-err/25' : 'bg-paper/50 border border-rule',
                  )}
                >
                  {m.texto}
                  {m.analisados !== undefined && (
                    <p className="mt-1.5 text-[11.5px] text-ink-3">
                      {m.total && m.total > m.analisados
                        ? `Analisou os ${m.analisados} mais recentes de ${m.total} documentos.`
                        : `${m.analisados} ${m.analisados === 1 ? 'documento analisado' : 'documentos analisados'}`}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {perguntar.isPending && (
              <div className="flex gap-2.5" role="status">
                <div className="size-6 rounded-full grid place-items-center bg-stamp text-white">
                  <Sparkles className="size-3 animate-pulse" />
                </div>
                <p className="text-[12.5px] text-ink-3 py-1">Analisando seus documentos…</p>
              </div>
            )}
          </div>

          <form onSubmit={aoEnviar} className="p-3 border-t border-rule shrink-0">
            <div className="flex items-end gap-2 rounded-[10px] border border-rule-strong bg-paper p-1.5 focus-within:border-stamp focus-within:ring-2 focus-within:ring-stamp/20">
              <label htmlFor="instrucao-ia" className="sr-only">Instrução para a IA</label>
              <textarea
                id="instrucao-ia"
                ref={campo}
                rows={1}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    enviar(texto)
                  }
                }}
                maxLength={2000}
                placeholder="Ex.: some o valor das notas de novembro"
                className="flex-1 resize-none bg-transparent px-2 py-1 text-[13px] text-ink placeholder:text-ink-3 focus:outline-none max-h-32 field-sizing-content"
              />
              <button
                type="submit"
                disabled={!texto.trim() || perguntar.isPending}
                className="size-7 shrink-0 grid place-items-center rounded-[7px] bg-stamp text-white disabled:opacity-40 hover:brightness-110"
                aria-label="Enviar instrução"
              >
                <ArrowUp className="size-4" />
              </button>
            </div>
            <p className="text-[11px] text-ink-3 mt-1.5 px-1">A IA pode errar: confira os números importantes.</p>
          </form>
        </section>
      )}

      <button
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-label={aberto ? 'Fechar assistente IA' : 'Abrir assistente IA'}
        title="Assistente IA"
        className="group fixed z-40 bottom-4 right-4 sm:right-6 h-12 px-3.5 sm:pr-5 rounded-full flex items-center gap-2 bg-gradient-to-br from-stamp to-[#a855f7] text-white font-medium text-[14px] ring-4 ring-stamp/25 shadow-[0_8px_30px_-4px_rgb(124_127_255/0.6)] transition duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:hover:scale-105 hover:ring-8 hover:shadow-[0_12px_40px_-4px_rgb(168_85_247/0.75)]"
      >
        {aberto ? (
          <X className="size-5" />
        ) : (
          <Sparkles className="size-5 transition-transform duration-300 motion-safe:group-hover:rotate-[20deg] motion-safe:group-hover:scale-125" />
        )}
        <span className="hidden sm:inline">{aberto ? 'Fechar' : 'Pergunte à IA'}</span>
        {!aberto && marcados.length > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-sheet text-stamp border border-stamp text-[11px] font-semibold grid place-items-center tnum">
            {marcados.length}
          </span>
        )}
      </button>
    </>
  )
}
