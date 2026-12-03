-- Exclusão de documentos pelo usuário (exclusão lógica).
-- O registro e o arquivo continuam no banco; só somem da visão do usuário.
-- Rodar no SQL Editor do Supabase depois das migrations anteriores.

alter table documentos add column if not exists excluido_em timestamptz;

comment on column documentos.excluido_em is
  'Quando o usuário excluiu o documento. Preenchido = some de todas as telas, mas o registro fica guardado.';

-- Índices para as listagens por dono (só documentos visíveis)
create index if not exists idx_documentos_dono_visiveis
  on documentos (enviado_por, data_envio desc)
  where excluido_em is null;

create index if not exists idx_exportacoes_dono on exportacoes (solicitado_por, created_at desc);
