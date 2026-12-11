import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { AvisoPerigo, Botao, Modal, mensagemDe, useAvisos } from './ui'

export interface DocParaExcluir {
  id: string
  nome_arquivo: string
}

const MOSTRAR = 5

/**
 * Modal de confirmação para excluir um ou vários documentos.
 * A exclusão é lógica: o documento some de vez da visão do usuário,
 * mas o registro continua guardado no banco de dados.
 */
export function ExcluirDocumentos({ docs, aoFechar, aoExcluir }: { docs: DocParaExcluir[]; aoFechar: () => void; aoExcluir?: (ids: string[]) => void }) {
  const qc = useQueryClient()
  const avisar = useAvisos()
  const [entendi, setEntendi] = useState(false)
  const varios = docs.length > 1

  const excluir = useMutation({
    mutationFn: () => api.excluirDocumentos(docs.map((d) => d.id)),
    onSuccess: ({ excluidos }) => {
      qc.invalidateQueries({ queryKey: ['documentos'] })
      qc.invalidateQueries({ queryKey: ['contagens'] })
      avisar(excluidos.length === 1 ? 'Documento excluído.' : `${excluidos.length} documentos excluídos.`)
      aoExcluir?.(excluidos)
      aoFechar()
    },
    onError: (e) => avisar(mensagemDe(e), 'erro'),
  })

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={varios ? `Excluir ${docs.length} documentos` : 'Excluir documento'}
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar} disabled={excluir.isPending}>
            Cancelar
          </Botao>
          <Botao
            variante="perigoForte"
            onClick={() => excluir.mutate()}
            disabled={!entendi}
            carregando={excluir.isPending}
            icone={<Trash2 className="size-4" />}
          >
            {varios ? `Excluir ${docs.length}` : 'Excluir'}
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <AvisoPerigo titulo="Esta ação não pode ser desfeita.">
          {varios ? 'Os documentos somem' : 'O documento some'} da sua conta para sempre: não {varios ? 'aparecem' : 'aparece'} mais na
          lista, na conferência, no assistente nem em novas planilhas, e não {varios ? 'podem' : 'pode'} ser {varios ? 'recuperados' : 'recuperado'} por aqui.
        </AvisoPerigo>

        <ul className="rounded-[8px] border border-rule divide-y divide-rule bg-paper/50">
          {docs.slice(0, MOSTRAR).map((d) => (
            <li key={d.id} className="flex items-center gap-2.5 px-3 py-2 text-[13px]">
              <FileText className="size-4 text-ink-3 shrink-0" />
              <span className="truncate">{d.nome_arquivo}</span>
            </li>
          ))}
          {docs.length > MOSTRAR && <li className="px-3 py-2 text-[12.5px] text-ink-3">e mais {docs.length - MOSTRAR}…</li>}
        </ul>

        <p className="text-[12.5px] text-ink-3 leading-relaxed">
          Planilhas que você já gerou continuam com os dados {varios ? 'desses documentos' : 'deste documento'}. Por segurança, o registro fica guardado no
          sistema, mas você não terá mais acesso a ele.
        </p>

        <label className="flex items-start gap-2.5 text-[13px] cursor-pointer select-none">
          <input type="checkbox" checked={entendi} onChange={(e) => setEntendi(e.target.checked)} className="size-4 mt-0.5 accent-[var(--err)] cursor-pointer" />
          <span>Entendi que {varios ? 'os documentos não poderão ser recuperados' : 'o documento não poderá ser recuperado'}.</span>
        </label>
      </div>
    </Modal>
  )
}
