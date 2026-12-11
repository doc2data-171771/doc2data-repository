// Nova tentativa quando o Gemini está sobrecarregado, sem chamar a API de verdade.
const test = require('node:test');
const assert = require('node:assert/strict');

const { chamarGemini } = require('../src/services/gemini');

function simularRespostas(...status) {
  const chamadas = [];
  global.fetch = async () => {
    chamadas.push(1);
    return new Response('{}', { status: status[chamadas.length - 1] });
  };
  return chamadas;
}

test('tenta de novo depois de 429 e 503 e devolve a resposta boa', async () => {
  const chamadas = simularRespostas(429, 503, 200);
  const r = await chamarGemini({}, { esperas: [1, 1] });
  assert.equal(r.status, 200);
  assert.equal(chamadas.length, 3);
});

test('não tenta de novo em erro do pedido (400)', async () => {
  const chamadas = simularRespostas(400, 200);
  const r = await chamarGemini({}, { esperas: [1, 1] });
  assert.equal(r.status, 400);
  assert.equal(chamadas.length, 1);
});

test('desiste quando acabam as tentativas', async () => {
  const chamadas = simularRespostas(503, 503, 503, 200);
  const r = await chamarGemini({}, { esperas: [1, 1] });
  assert.equal(r.status, 503);
  assert.equal(chamadas.length, 3);
});

test('não espera se a espera passaria do prazo total', async () => {
  const chamadas = simularRespostas(429, 200);
  const r = await chamarGemini({}, { prazoMs: 5000, esperas: [1] });
  assert.equal(r.status, 429);
  assert.equal(chamadas.length, 1);
});
