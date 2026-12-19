// Testes das regras da compra (api/_loja.ts) com a InfinitePay, o Melhor Envio e o banco simulados.
// Uso: node --test scripts/pec3d/testar-loja.mjs      (nada sai para a internet)
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

Object.assign(process.env, { PEC3D_SUPABASE_SECRET: 'sb_secret_falsa', INFINITEPAY_HANDLE: '$lojateste', MELHOR_ENVIO_TOKEN: 'falso' })
delete process.env.LOJA_MODO_TESTE
delete process.env.SMTP_USER
const loja = await import('../../api/_loja.ts')

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const produto = { slug: 'suporte', nome: 'Suporte', preco: 1990, personaliza: true, peso_g: 38, embalagens: [], dias: 3 }
const padrao = { id: 'e1', nome: 'Padrão', preco: 0, caixa: [16, 11, 8], peso_g: 62, cabem: 1 }
const cliente = { nome: 'Ana Exemplo', email: 'ana@exemplo.com', telefone: '73900000000', cpf: '52998224725' }
let pedido, respostas, chamadas
const json = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status })

beforeEach(() => {
  pedido = {
    id: ID, numero: 1001, situacao: 'aguardando', itens: [{ slug: 'suporte', nome: 'Suporte', quantidade: 2, preco: 1990 }], personalizacao: 'Ana',
    cliente, endereco: null, frete: { id: '1', nome: 'PAC', prazo: 'x' }, valor_itens: 3980, valor_frete: 2190, valor_total: 6170, pago_em: null,
  }
  chamadas = []
  respostas = { check: { success: true, paid: true, amount: 6170, paid_amount: 6900, capture_method: 'credit_card', installments: 3 } }
  globalThis.fetch = async (url, o = {}) => {
    url = String(url)
    const corpo = o.body ? JSON.parse(o.body) : null
    chamadas.push({ url, metodo: o.method ?? 'GET', corpo, cabecalhos: o.headers })
    if (url.includes('/rest/v1/pedidos')) {
      if (o.method === 'PATCH') {
        if (pedido.pago_em) return json([]) // o filtro pago_em=is.null do banco
        Object.assign(pedido, corpo)
        return json([pedido])
      }
      return json(url.includes(ID) || url.includes('numero=eq.1001&') ? [{ ...pedido }] : [])
    }
    if (url.endsWith('/payment_check')) return json(respostas.check, respostas.checkStatus)
    if (url.endsWith('/links')) return json({ url: respostas.link ?? 'https://checkout.infinitepay.com.br/lojateste?lenc=x' })
    if (url.includes('melhorenvio')) return json(respostas.frete ?? [], respostas.freteStatus)
    throw new Error(`chamada inesperada: ${url}`)
  }
})
const aviso = (extra = {}) => loja.confirmarPagamento({ pedido: ID, transacao: 't1', slug: 's1', ...extra })
const calado = async (fn) => {
  const original = console.error
  console.error = () => {}
  try {
    return await fn()
  } finally {
    console.error = original
  }
}

test('pagamento confirmado na InfinitePay marca o pedido, mesmo com juros do parcelamento', async () => {
  const p = await calado(() => aviso())
  assert.equal(p.situacao, 'pago')
  assert.equal(pedido.pagamento.valor_pago, 6900)
  const consulta = chamadas.find((c) => c.url.endsWith('/payment_check'))
  assert.deepEqual(consulta.corpo, { handle: 'lojateste', order_nsu: ID, transaction_nsu: 't1', slug: 's1' })
})

test('aviso falso, pagamento recusado ou de outro valor não marca como pago', async () => {
  for (const check of [{ success: false }, { success: true, paid: false, amount: 6170 }, { success: true, paid: true, amount: 100 }]) {
    respostas.check = check
    await calado(() => aviso())
    assert.equal(pedido.pago_em, null, JSON.stringify(check))
  }
  respostas.check = { success: true, paid: true, amount: 6170 }
  await aviso({ transacao: undefined })
  await aviso({ slug: { $ne: null } })
  assert.equal(pedido.pago_em, null)
  assert.equal(await aviso({ pedido: "x' or 1=1" }), null)
})

test('aviso repetido não marca nem avisa duas vezes', async () => {
  const emails = []
  const original = console.error
  console.error = (t) => emails.push(t) // sem SMTP, cada tentativa de e-mail deixa um registro
  await Promise.all([aviso(), aviso(), aviso()])
  await aviso()
  console.error = original
  assert.equal(emails.length, 1)
})

test('InfinitePay fora do ar: dá erro, para o aviso ser mandado de novo', async () => {
  respostas.checkStatus = 500
  await assert.rejects(aviso())
  assert.equal(pedido.pago_em, null)
})

test('link: valores em centavos, frete como item, e só aceita endereço da InfinitePay', async () => {
  assert.match(await loja.criarLink(pedido), /^https:\/\/checkout\.infinitepay\.com\.br\//)
  const { corpo, cabecalhos } = chamadas.at(-1)
  assert.equal(corpo.items.reduce((s, i) => s + i.price * i.quantity, 0), pedido.valor_total)
  assert.equal(corpo.order_nsu, ID)
  assert.equal(corpo.options, undefined)
  assert.equal(cabecalhos['x-api-key'], undefined)
  assert.ok(!JSON.stringify(corpo).includes(cliente.cpf), 'o CPF não vai para a InfinitePay')
  for (const link of ['https://infinitepay.io.golpe.com/x', 'http://checkout.infinitepay.io/x', 'javascript:alert(1)', '']) {
    respostas.link = link
    await calado(() => assert.rejects(loja.criarLink(pedido), { status: 502 }))
  }
})

test('com a chave da InfinitePay, o link aceita um pagamento só e vence', async () => {
  process.env.INFINITEPAY_API_KEY = 'inchk_falsa'
  await loja.criarLink(pedido)
  delete process.env.INFINITEPAY_API_KEY
  assert.equal(chamadas.at(-1).corpo.options.single_payment, true)
  assert.equal(chamadas.at(-1).corpo.options.require_delivery_address, false)
  assert.ok(new Date(chamadas.at(-1).corpo.options.valid_until) > new Date())
})

test('frete: soma a produção, ordena, tira os que têm erro e oferece a retirada', async () => {
  respostas.frete = [
    { id: 2, name: 'SEDEX', custom_price: '32.50', custom_delivery_range: { min: 3, max: 3 }, company: { name: 'Correios' } },
    { id: 1, name: 'PAC', price: '99', custom_price: '21.90', custom_delivery_range: { min: 6, max: 9 }, company: { name: 'Correios' } },
    { id: 17, name: 'Mini', error: 'x', company: { name: 'Correios' } },
  ]
  const o = await loja.calcularFrete(produto, padrao, 2, '01001000')
  assert.deepEqual(o.map((x) => [x.id, x.preco]), [['1', 2190], ['2', 3250], ['retirada', 0]])
  assert.match(o[0].prazo, /9 a 12 dias úteis/)
  assert.match(o[1].prazo, /em 6 dias úteis/)
  assert.deepEqual(chamadas[0].corpo.products[0], { id: 'suporte', length: 16, width: 11, height: 8, weight: 0.1, insurance_value: 19.9, quantity: 2 })
})

test('frete: outra transportadora só aparece se economizar de verdade, ou sem Correios', async () => {
  const opcao = (id, nome, preco, empresa) => ({ id, name: nome, custom_price: preco, custom_delivery_range: { min: 1, max: 2 }, company: { name: empresa } })
  const ids = async (...frete) => {
    respostas.frete = frete
    return (await loja.calcularFrete(produto, padrao, 1, '01001000')).map((x) => x.id)
  }
  const pac = opcao(1, 'PAC', '52.82', 'Correios')
  const jad = opcao(3, '.Package', '23.10', 'Jadlog')
  assert.deepEqual(await ids(opcao(16, 'Express', '50.00', 'Azul Cargo'), pac), ['1', 'retirada'])
  assert.deepEqual(await ids(pac, opcao(2, 'SEDEX', '67.90', 'Correios'), jad), ['3', '1', '2', 'retirada'])
  assert.deepEqual(await ids(jad, { ...pac, error: 'não atende' }), ['3', 'retirada'])
  // cotam o frete, mas não têm onde postar em Itabuna
  assert.deepEqual(await ids(pac, opcao(35, 'Standard', '17.44', 'Total Express'), opcao(31, 'Express', '22.98', 'Loggi'), opcao(34, 'Loggi Ponto', '23.55', 'Loggi'), opcao(27, '.Package Centralizado', '22.04', 'Jadlog')), ['1', 'retirada'])
})

test('frete: token vencido avisa a pessoa; CEP ruim aponta o campo', async () => {
  respostas.freteStatus = 401
  await calado(() => assert.rejects(loja.calcularFrete(produto, padrao, 1, '01001000'), { status: 503 }))
  respostas.freteStatus = 422
  await assert.rejects(loja.calcularFrete(produto, padrao, 1, '99999999'), { status: 400 })
})

test('campos: CPF, telefone com 55, quantidade e nome completo', () => {
  assert.ok(loja.cpfValido('52998224725'))
  for (const c of ['52998224724', '11111111111', '123', '']) assert.ok(!loja.cpfValido(c), c)
  assert.equal(loja.lerCliente({ ...cliente, telefone: '+55 (73) 90000-0000', cpf: '529.982.247-25' }).telefone, '73900000000')
  assert.throws(() => loja.lerCliente({ ...cliente, nome: 'Ana' }), { status: 400 })
  assert.throws(() => loja.lerCliente({ ...cliente, email: 'a@b.com, c@d.com' }), { status: 400 })
  for (const q of [0, 21, 1.5, 'x', null]) assert.throws(() => loja.lerQuantidade(q), { status: 400 }, String(q))
})

test('modo de teste nunca vale na Vercel', async () => {
  Object.assign(process.env, { LOJA_MODO_TESTE: '1', VERCEL: '1' })
  respostas.check = { success: false }
  await aviso()
  delete process.env.LOJA_MODO_TESTE
  delete process.env.VERCEL
  assert.equal(pedido.pago_em, null)
  assert.ok(chamadas.some((c) => c.url.endsWith('/payment_check')))
})

test('e-mail do cliente: o que a pessoa digitou nunca vira código, e o CPF não vai', () => {
  const e = loja.montarEmails({ ...pedido, personalizacao: '<img src=x onerror=alert(1)>', cliente: { ...cliente, nome: '<b>Ana</b> X' } }, 'Pix')
  assert.ok(!/<img|<b>Ana/.test(e.cliente.html))
  assert.ok(e.cliente.html.includes('&lt;img') && e.cliente.html.includes('R$ 61,70'))
  assert.ok(!(e.cliente.html + e.cliente.texto).includes(cliente.cpf))
  assert.ok(e.loja.texto.includes(cliente.cpf))
})

test('meus pedidos: só com o número e o e-mail certos, e sem dizer qual errou', async () => {
  assert.equal(await loja.acharPedido('1001', ' ANA@exemplo.com '), ID)
  const erros = []
  for (const [n, e] of [['1001', 'outra@exemplo.com'], ['9999', 'ana@exemplo.com'], ['1001', ''], ['', 'ana@exemplo.com'], [null, null]]) {
    await assert.rejects(loja.acharPedido(n, e), (x) => (erros.push(`${x.status} ${x.message}`), true))
  }
  assert.equal(new Set(erros).size, 1)
  chamadas.length = 0
  await loja.acharPedido('1001&select=*', 'x@x.com').catch(() => {})
  assert.ok(chamadas.every((c) => c.url.endsWith('/pedidos?numero=eq.1001&limit=1')), 'só números chegam ao banco')
})

test('embalagens: volumes cheios e o resto, com o peso das peças e da caixa', () => {
  const quatro = { ...padrao, cabem: 4 }
  const v = loja.volumes(produto, quatro, 10)
  assert.deepEqual(v.map((x) => [x.quantity, x.weight, x.insurance_value]), [[2, 0.214, 79.6], [1, 0.138, 39.8]])
  assert.equal(new Set(v.map((x) => x.id)).size, 2)
  assert.equal(loja.volumes(produto, quatro, 3).length, 1)
  assert.deepEqual([1, 4, 5].map((q) => loja.quantasEmbalagens(quatro, q)), [1, 1, 2])
})

test('embalagens: só as ligadas e completas; a pessoa não inventa uma', () => {
  const linha = { id: 'e1', nome: 'Padrão', preco: '0.00', comprimento_cm: 16, largura_cm: 11, altura_cm: 8, peso_g: 62 }
  const todas = [linha, { ...linha, id: 'e2', nome: 'Presente', preco: 6.5 }, { ...linha, id: 'e3', altura_cm: 0 }, { ...linha, id: 'e4' }]
  const e = loja.embalagensDaPeca([{ id: 'e2', cabem: 2 }, { id: 'e1', cabem: 1 }, { id: 'e3', cabem: 1 }, { id: 'e4', cabem: 0 }, null], todas)
  assert.deepEqual(e.map((x) => [x.id, x.preco, x.cabem]), [['e1', 0, 1], ['e2', 650, 2]])
  assert.deepEqual(loja.embalagensDaPeca('x', todas), [])
  const p = { ...produto, embalagens: e }
  assert.equal(loja.escolherEmbalagem(p, 'e2').nome, 'Presente')
  for (const id of ['e4', undefined, null, {}]) assert.throws(() => loja.escolherEmbalagem(p, id), { status: 409 }, String(id))
  assert.equal(loja.escolherEmbalagem({ ...produto, embalagens: [e[0]] }, undefined).id, 'e1')
})
