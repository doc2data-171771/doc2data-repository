const express = require('express');
const { admin, anonClient } = require('../supabase');
const { AppError, asyncHandler, throwIfError } = require('../utils/errors');
const { requireString } = require('../utils/validate');

const router = express.Router();

const tokenDe = (req) => (req.headers.authorization || '').split(' ')[1];

// Confere a senha atual tentando um login com ela. Devolve a sessão criada.
async function conferirSenha(email, senha) {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password: senha });
  if (error || !data?.session) throw new AppError(400, 'Senha atual incorreta');
  return data.session;
}

function validarNovaSenha(senha) {
  if (senha.length < 8) throw new AppError(400, 'A nova senha deve ter pelo menos 8 caracteres');
}

// PATCH /conta  { "nome": "..." }  -> muda o nome exibido
router.patch(
  '/',
  asyncHandler(async (req, res) => {
    const nome = requireString(req.body?.nome, 'nome', 120);
    const { data, error } = await admin
      .from('profiles')
      .update({ nome, updated_at: new Date().toISOString() })
      .eq('id', req.user.id)
      .select('id, nome, perfil')
      .single();
    throwIfError(error);
    res.json({ ...data, email: req.user.email });
  })
);

// POST /conta/senha  { "senha_atual": "...", "nova_senha": "..." }
// Devolve uma sessão nova (o front troca os tokens salvos).
router.post(
  '/senha',
  asyncHandler(async (req, res) => {
    const atual = requireString(req.body?.senha_atual, 'senha_atual', 200);
    const nova = requireString(req.body?.nova_senha, 'nova_senha', 200);
    validarNovaSenha(nova);
    if (nova === atual) throw new AppError(400, 'A nova senha precisa ser diferente da atual');

    await conferirSenha(req.user.email, atual);

    const { error } = await admin.auth.admin.updateUserById(req.user.id, { password: nova });
    if (error) {
      console.error('[conta.senha]', error.message);
      throw new AppError(400, 'Não foi possível trocar a senha. Tente outra senha');
    }

    const sessao = await conferirSenha(req.user.email, nova);
    res.json({
      access_token: sessao.access_token,
      refresh_token: sessao.refresh_token,
      expires_at: sessao.expires_at,
      usuario: { id: req.user.id, email: req.user.email, nome: req.user.nome, perfil: req.user.perfil },
    });
  })
);

// POST /conta/sair-de-todos  -> encerra a sessão em todos os aparelhos (inclusive este)
router.post(
  '/sair-de-todos',
  asyncHandler(async (req, res) => {
    const { error } = await admin.auth.admin.signOut(tokenDe(req), 'global');
    if (error) {
      console.error('[conta.sair-de-todos]', error.message);
      throw new AppError(500, 'Não foi possível encerrar as sessões');
    }
    res.status(204).end();
  })
);

// DELETE /conta  { "senha": "..." }
// Exclusão da conta: o login deixa de funcionar e o e-mail fica livre para um novo cadastro.
// Os documentos somem da visão (exclusão lógica); os registros continuam guardados no banco.
router.delete(
  '/',
  asyncHandler(async (req, res) => {
    const senha = requireString(req.body?.senha, 'senha', 200);
    await conferirSenha(req.user.email, senha);

    // Encerra as sessões antes de trocar o e-mail
    await admin.auth.admin.signOut(tokenDe(req), 'global');

    const { error: authError } = await admin.auth.admin.updateUserById(req.user.id, {
      email: `conta-excluida-${req.user.id}@doc2data.invalid`,
      email_confirm: true,
      ban_duration: '876000h', // ~100 anos: impede qualquer login
    });
    if (authError) {
      console.error('[conta.excluir]', authError.message);
      throw new AppError(500, 'Não foi possível excluir a conta. Tente de novo');
    }

    const agora = new Date().toISOString();
    const { error: e1 } = await admin
      .from('profiles')
      .update({ ativo: false, updated_at: agora })
      .eq('id', req.user.id);
    throwIfError(e1);

    const { error: e2 } = await admin
      .from('documentos')
      .update({ excluido_em: agora })
      .eq('enviado_por', req.user.id)
      .is('excluido_em', null);
    throwIfError(e2);

    res.status(204).end();
  })
);

module.exports = router;
