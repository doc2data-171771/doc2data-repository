import { type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import clsx from 'clsx'
import { FileStack, LayoutGrid, LogOut, Moon, ScanLine, Settings, Sheet, Sun } from 'lucide-react'
import { MODO_DEMO } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useContagens } from '../lib/consultas'
import { fmt } from '../lib/format'
import { definirPreferencia, temaEfetivo, usePreferencias } from '../lib/preferencias'
import { useProcessador } from '../lib/processador'
import { AssistenteFlutuante } from './AssistenteFlutuante'
import { Logo } from './ui'

function ItemNav({ para, icone, children, contador, destaque }: { para: string; icone: ReactNode; children: ReactNode; contador?: number; destaque?: boolean }) {
  return (
    <NavLink
      to={para}
      end={para === '/'}
      className={({ isActive }) =>
        clsx(
          'flex items-center gap-2 h-8 px-2.5 rounded-[6px] text-[13px] transition-colors shrink-0 whitespace-nowrap',
          isActive
            ? 'bg-sunk text-ink font-medium shadow-[inset_0_0_0_1px_var(--rule-strong)]'
            : 'text-ink-2 hover:text-ink hover:bg-sunk/60',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={clsx('size-4 [&>svg]:size-4 transition-colors', isActive ? 'text-stamp' : 'text-ink-3')}>{icone}</span>
          <span>{children}</span>
          {!!contador && (
            <span className={clsx('font-mono text-[11px] tnum', destaque && 'px-1.5 rounded-full bg-stamp-soft text-stamp', !destaque && 'text-ink-3')}>
              {contador}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

export function Shell() {
  const { usuario, sair } = useAuth()
  const { tema } = usePreferencias()
  const escuro = temaEfetivo(tema) === 'escuro'
  const { data: contagens } = useContagens()
  const { ativos } = useProcessador()
  const aConferir = contagens?.porStatus.extraido ?? 0

  return (
    <div className="min-h-dvh bg-paper">
      {/* Abas no topo; no celular elas descem para uma segunda linha com rolagem */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur border-b border-rule">
        <div className="max-w-[1320px] mx-auto flex flex-wrap lg:flex-nowrap items-center gap-x-6 px-4 sm:px-6">
          <div className="h-14 flex items-center">
            <Logo />
          </div>
          <nav className="order-last lg:order-none w-full lg:w-auto flex gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-1 px-1">
            <ItemNav para="/" icone={<LayoutGrid />}>Visão geral</ItemNav>
            <ItemNav para="/documentos" icone={<FileStack />} contador={ativos || undefined}>
              Documentos
            </ItemNav>
            <ItemNav para="/conferencia" icone={<ScanLine />} contador={aConferir} destaque>
              Conferência
            </ItemNav>
            <ItemNav para="/planilhas" icone={<Sheet />}>Planilhas</ItemNav>
            <ItemNav para="/configuracoes" icone={<Settings />}>Configurações</ItemNav>
          </nav>
          <div className="ml-auto h-14 flex items-center gap-1">
            {MODO_DEMO && (
              <span className="hidden md:inline px-2 py-1 mr-1 rounded-[6px] bg-stamp-soft text-[11.5px] text-stamp whitespace-nowrap">Modo demonstração</span>
            )}
            <Link to="/configuracoes" className="flex items-center gap-2 rounded-[6px] px-1.5 py-1 hover:bg-sunk/60" title={`${usuario?.nome ?? ''} · Configurações da conta`}>
              <span className="size-7 rounded-full bg-gradient-to-br from-stamp to-[#a855f7] text-white grid place-items-center text-[10.5px] font-semibold shrink-0">
                {usuario ? fmt.iniciais(usuario.nome) : '?'}
              </span>
              <span className="hidden xl:block text-[12.5px] font-medium max-w-[160px] truncate">{usuario?.nome}</span>
            </Link>
            <button
              onClick={() => definirPreferencia('tema', escuro ? 'claro' : 'escuro')}
              className="p-1.5 rounded-[6px] text-ink-3 hover:text-ink hover:bg-sunk"
              aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'}
              title={escuro ? 'Tema claro' : 'Tema escuro'}
            >
              {escuro ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button onClick={sair} className="p-1.5 rounded-[6px] text-ink-3 hover:text-err hover:bg-sunk" aria-label="Sair" title="Sair">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="painel-luz px-4 sm:px-8 lg:px-10 pt-6 lg:pt-8 pb-24">
        <div className="max-w-[1240px] mx-auto">
          <Outlet />
        </div>
      </main>

      <AssistenteFlutuante />
    </div>
  )
}
