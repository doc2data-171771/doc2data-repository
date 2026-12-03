import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import clsx from 'clsx'
import { FileSpreadsheet, FileText, KeyRound, LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react'
import { api, MODO_DEMO, type Formato } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmt } from '../lib/format'
import { definirPreferencia, limparPreferencias, usePreferencias, type Tema } from '../lib/preferencias'
import { AvisoPerigo, Botao, Cabecalho, Entrada, Interruptor, Modal, Painel, Rotulo, mensagemDe, useAvisos } from '../components/ui'

const TEMAS: { valor: Tema; rotulo: string; icone: ReactNode; amostra: string }[] = [
  { valor: 'escuro', rotulo: 'Escuro', icone: <Moon className="size-4" />, amostra: 'bg-[#08090a]' },
  { valor: 'claro', rotulo: 'Claro', icone: <Sun className="size-4" />, amostra: 'bg-[#f7f7f8]' },
  { valor: 'sistema', rotulo: 'Igual ao sistema', icone: <Monitor className="size-4" />, amostra: 'bg-[linear-gradient(135deg,#f7f7f8_50%,#08090a_50%)]' },
]

const FORMATOS: { valor: Formato; rotulo: string; icone: ReactNode }[] = [
  { valor: 'xlsx', rotulo: 'Excel (.xlsx)', icone: <FileSpreadsheet className="size-4" /> },
  { valor: 'csv', rotulo: 'CSV (.csv)', icone: <FileText className="size-4" /> },
]

/** Linha de uma seção: título e explicação à esquerda, controle à direita. */
function Linha({ titulo, descricao, children }: { titulo: string; descricao?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
      <div className="min-w-0">
        <p className="text-[13.5px] font-medium">{titulo}</p>
        {descricao && <p className="text-[12.5px] text-ink-3 mt-0.5">{descricao}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------- perfil

function SecaoPerfil() {
  const { usuario, atualizarUsuario } = useAuth()
  const avisar = useAvisos()
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const mudou = nome.trim() !== '' && nome.trim() !== usuario?.nome

  const salvar = useMutation({
    mutationFn: () => api.atualizarConta({ nome: nome.trim() }),
    onSuccess: (u) => {
      atualizarUsuario({ nome: u.nome })
      setNome(u.nome)
      avisar('Nome atualizado.')
    },
    onError: (e) => avisar(mensagemDe(e), 'erro'),
  })

  return (
    <Painel titulo="Perfil" sub="Como você aparece no doc2data">
      <form
        className="p-5 grid sm:grid-cols-[auto_1fr] gap-5 items-start"
        onSubmit={(e) => {
          e.preventDefault()
          if (mudou) salvar.mutate()
        }}
      >
        <div className="size-14 rounded-full bg-gradient-to-br from-stamp to-[#a855f7] text-white grid place-items-center text-lg font-semibold">
          {fmt.iniciais(nome || usuario?.nome || '?')}
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Rotulo htmlFor="cfg-nome">Nome</Rotulo>
            <Entrada id="cfg-nome" autoComplete="name" maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div>
            <Rotulo htmlFor="cfg-email" extra={<span className="font-normal text-ink-3">não pode ser alterado</span>}>
              E-mail
            </Rotulo>
            <Entrada id="cfg-email" value={usuario?.email ?? ''} disabled className="opacity-70 cursor-not-allowed" />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Botao type="submit" variante="primario" disabled={!mudou} carregando={salvar.isPending}>
              Salvar nome
            </Botao>
          </div>
        </div>
      </form>
    </Painel>
  )
}

// ---------------------------------------------------------------- aparência e preferências

function SecaoAparencia() {
  const { tema } = usePreferencias()
  return (
    <Painel titulo="Aparência" sub="Vale só para este navegador">
      <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Tema">
        {TEMAS.map((t) => {
          const ativo = tema === t.valor
          return (
            <button
              key={t.valor}
              role="radio"
              aria-checked={ativo}
              onClick={() => definirPreferencia('tema', t.valor)}
              className={clsx(
                'text-left rounded-[10px] border p-2.5 transition-colors cursor-pointer',
                ativo ? 'border-stamp ring-2 ring-stamp/20 bg-paper' : 'border-rule-strong hover:border-ink-2',
              )}
            >
              <div className={clsx('h-16 rounded-[6px] border border-rule-strong mb-2.5 relative overflow-hidden', t.amostra)}>
                <span className="absolute left-2 top-2 h-1.5 w-10 rounded-full bg-stamp" />
                <span className="absolute left-2 top-5 h-1.5 w-16 rounded-full bg-[#8a8f98]/50" />
                <span className="absolute left-2 top-8 h-1.5 w-12 rounded-full bg-[#8a8f98]/30" />
              </div>
              <span className={clsx('flex items-center gap-2 text-[13px]', ativo ? 'text-ink font-medium' : 'text-ink-2')}>
                <span className={ativo ? 'text-stamp' : 'text-ink-3'}>{t.icone}</span>
                {t.rotulo}
              </span>
            </button>
          )
        })}
      </div>
    </Painel>
  )
}

function SecaoPreferencias() {
  const p = usePreferencias()
  return (
    <Painel titulo="Preferências" sub="Como o doc2data se comporta no dia a dia">
      <div className="px-5 py-1.5 divide-y divide-rule">
        <Interruptor
          id="cfg-ler"
          titulo="Ler com IA logo depois de enviar"
          descricao="Na Entrada, a leitura começa sozinha assim que o envio termina."
          ligado={p.lerAoEnviar}
          aoMudar={(v) => definirPreferencia('lerAoEnviar', v)}
        />
        <Interruptor
          id="cfg-avancar"
          titulo="Ir para o próximo documento depois de conferir"
          descricao="Ao aprovar ou rejeitar, abre o próximo da mesa de conferência."
          ligado={p.avancarAposConferir}
          aoMudar={(v) => definirPreferencia('avancarAposConferir', v)}
        />
        <Linha titulo="Formato padrão da planilha" descricao="Já vem marcado na tela Planilhas.">
          <div className="inline-flex p-0.5 rounded-[8px] border border-rule-strong bg-sunk/50" role="radiogroup" aria-label="Formato padrão">
            {FORMATOS.map((f) => (
              <button
                key={f.valor}
                role="radio"
                aria-checked={p.formatoPlanilha === f.valor}
                onClick={() => definirPreferencia('formatoPlanilha', f.valor)}
                className={clsx(
                  'inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-[12.5px] transition-colors cursor-pointer',
                  p.formatoPlanilha === f.valor ? 'bg-sheet text-ink font-medium shadow-[0_0_0_1px_var(--rule-strong)]' : 'text-ink-3 hover:text-ink',
                )}
              >
                {f.icone}
                {f.rotulo}
              </button>
            ))}
          </div>
        </Linha>
      </div>
    </Painel>
  )
}

// ---------------------------------------------------------------- segurança

function SecaoSeguranca() {
  const { trocarSessao, sair } = useAuth()
  const avisar = useAvisos()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)

  const trocar = useMutation({
    mutationFn: () => api.trocarSenha(atual, nova),
    onSuccess: (sessao) => {
      trocarSessao(sessao)
      setAtual('')
      setNova('')
      setConfirmacao('')
      avisar('Senha alterada.')
    },
    onError: (e) => setErro(mensagemDe(e)),
  })

  const sairDeTodos = useMutation({
    mutationFn: api.sairDeTodos,
    onSuccess: () => {
      sair()
      avisar('Você saiu de todos os aparelhos.', 'info')
    },
    onError: (e) => avisar(mensagemDe(e), 'erro'),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nova.length < 8) return setErro('A nova senha deve ter pelo menos 8 caracteres')
    if (nova !== confirmacao) return setErro('A confirmação não é igual à nova senha')
    if (nova === atual) return setErro('A nova senha precisa ser diferente da atual')
    trocar.mutate()
  }

  return (
    <Painel titulo="Segurança" sub="Senha e sessões">
      <form onSubmit={enviar} className="p-5 space-y-4 border-b border-rule" noValidate>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <Rotulo htmlFor="cfg-atual">Senha atual</Rotulo>
            <Entrada id="cfg-atual" type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} />
          </div>
          <div>
            <Rotulo htmlFor="cfg-nova" extra={<span className="font-normal text-ink-3">mín. 8</span>}>
              Nova senha
            </Rotulo>
            <Entrada id="cfg-nova" type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} />
          </div>
          <div>
            <Rotulo htmlFor="cfg-conf">Repita a nova senha</Rotulo>
            <Entrada id="cfg-conf" type="password" autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
          </div>
        </div>
        {erro && (
          <p role="alert" className="text-[13px] text-err bg-err-soft border border-err/25 rounded-[6px] px-3 py-2">
            {erro}
          </p>
        )}
        <div className="flex justify-end">
          <Botao type="submit" variante="primario" icone={<KeyRound className="size-4" />} disabled={!atual || !nova || !confirmacao} carregando={trocar.isPending}>
            Trocar senha
          </Botao>
        </div>
      </form>

      <div className="px-5">
        <Linha titulo="Sair de todos os aparelhos" descricao="Encerra a sessão em todos os computadores e celulares, inclusive neste.">
          <Botao icone={<LogOut className="size-4" />} onClick={() => setConfirmandoSaida(true)}>
            Sair de todos
          </Botao>
        </Linha>
      </div>

      <Modal
        aberto={confirmandoSaida}
        aoFechar={() => setConfirmandoSaida(false)}
        titulo="Sair de todos os aparelhos?"
        rodape={
          <>
            <Botao variante="fantasma" onClick={() => setConfirmandoSaida(false)}>
              Cancelar
            </Botao>
            <Botao variante="primario" onClick={() => sairDeTodos.mutate()} carregando={sairDeTodos.isPending} icone={<LogOut className="size-4" />}>
              Sair de todos
            </Botao>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          Você vai precisar entrar de novo em todos os aparelhos, inclusive neste. Use isso se esqueceu a conta aberta em algum computador.
        </p>
      </Modal>
    </Painel>
  )
}

// ---------------------------------------------------------------- zona de perigo

const PALAVRA = 'EXCLUIR'

function ExcluirConta({ aoFechar }: { aoFechar: () => void }) {
  const { sair } = useAuth()
  const avisar = useAvisos()
  const [senha, setSenha] = useState('')
  const [palavra, setPalavra] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const pronto = !!senha && palavra.trim().toUpperCase() === PALAVRA

  const excluir = useMutation({
    mutationFn: () => api.excluirConta(senha),
    onSuccess: () => {
      limparPreferencias()
      sair()
      avisar('Sua conta foi excluída.', 'info')
    },
    onError: (e) => setErro(mensagemDe(e)),
  })

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Excluir minha conta"
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar} disabled={excluir.isPending}>
            Cancelar
          </Botao>
          <Botao variante="perigoForte" onClick={() => excluir.mutate()} disabled={!pronto} carregando={excluir.isPending} icone={<Trash2 className="size-4" />}>
            Excluir conta
          </Botao>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (pronto) excluir.mutate()
        }}
      >
        <AvisoPerigo titulo="Esta ação não pode ser desfeita.">
          <ul className="list-disc pl-4 space-y-0.5">
            <li>Você não vai mais conseguir entrar com esta conta.</li>
            <li>Todos os seus documentos, conferências e planilhas somem para sempre da sua visão.</li>
            <li>Seu e-mail fica livre: dá para criar uma conta nova com ele, mas ela começa vazia.</li>
          </ul>
        </AvisoPerigo>

        <div>
          <Rotulo htmlFor="cfg-exc-senha">Sua senha</Rotulo>
          <Entrada id="cfg-exc-senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus />
        </div>
        <div>
          <Rotulo htmlFor="cfg-exc-palavra">
            Para confirmar, digite <span className="font-mono font-semibold text-err">{PALAVRA}</span>
          </Rotulo>
          <Entrada id="cfg-exc-palavra" value={palavra} onChange={(e) => setPalavra(e.target.value)} autoComplete="off" spellCheck={false} />
        </div>

        {erro && (
          <p role="alert" className="text-[13px] text-err bg-err-soft border border-err/25 rounded-[6px] px-3 py-2">
            {erro}
          </p>
        )}
        {/* permite confirmar com Enter */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

function SecaoPerigo() {
  const [excluindo, setExcluindo] = useState(false)
  return (
    <section className="rounded-[10px] border border-err/30 bg-sheet">
      <header className="px-4 h-11 flex items-center border-b border-err/20">
        <h2 className="text-[13px] font-medium text-err">Zona de perigo</h2>
      </header>
      <div className="px-5">
        <Linha titulo="Excluir minha conta" descricao="Apaga seu acesso e esconde todos os seus documentos para sempre.">
          <Botao variante="perigo" icone={<Trash2 className="size-4" />} onClick={() => setExcluindo(true)}>
            Excluir conta
          </Botao>
        </Linha>
      </div>
      {excluindo && <ExcluirConta aoFechar={() => setExcluindo(false)} />}
    </section>
  )
}

// ---------------------------------------------------------------- página

export function Configuracoes() {
  return (
    <>
      <Cabecalho sobretitulo="Conta" titulo="Configurações" descricao="Seu perfil, a aparência do app, a sua senha e a sua conta." />
      {MODO_DEMO && (
        <p className="mb-5 px-3 py-2 rounded-[6px] bg-stamp-soft text-[12.5px] text-stamp">
          Modo demonstração: as alterações de conta são fictícias e somem ao recarregar a página.
        </p>
      )}
      <div className="max-w-[820px] space-y-5">
        <SecaoPerfil />
        <SecaoAparencia />
        <SecaoPreferencias />
        <SecaoSeguranca />
        <SecaoPerigo />
      </div>
    </>
  )
}
