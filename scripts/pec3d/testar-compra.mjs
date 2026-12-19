// Testes de navegador da compra no site da P&C TEC 3D, do botão até o pedido pago, e da tela de
// pedidos do gestor. Frete, pagamento e banco são de mentira (LOJA_MODO_TESTE, ligado pelo vite dev).
// Uso: npx vite --port 5193 --strictPort (em outro terminal)
//      node scripts/pec3d/testar-compra.mjs [pasta para as imagens]
import { chromium } from 'playwright'

const BASE = 'http://localhost:5193'
const SB = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
const FOTOS = process.argv[2]
const SLUG = 'suporte-celular-coracao'
let falhas = 0
const ok = (cond, msg) => {
  console.log(`${cond ? 'ok  ' : 'FALHA'} ${msg}`)
  if (!cond) falhas++
}
const PECA = {
  id: '1', slug: SLUG, nome: 'Suporte de celular Coração', descricao: 'Firme na mesa.', preco: 19.9, status: 'ativo', ordem: 1, categoria: 'Acessórios', cores: [], variacoes: [],
  personalizacao: ['Nome ou frase em relevo'], vende_online: true, peso_g: 38, dias_producao: 3,
  embalagens: [{ id: '11111111-1111-4111-8111-111111111111', cabem: 1 }, { id: '22222222-2222-4222-8222-222222222222', cabem: 1 }],
  fotos: [{ tipo: 'foto', caminho: '/3d/fotos/suporte-celular-coracao-lado.webp', largura: 1200, altura: 1200 }],
}
// as mesmas do modo de teste do servidor (api/_loja.ts)
const EMBALAGENS = [
  { id: '11111111-1111-4111-8111-111111111111', nome: 'Embalagem padrão', descricao: 'Caixa simples.', preco: 0, comprimento_cm: 16, largura_cm: 11, altura_cm: 8, peso_g: 62, ativa: true, ordem: 10 },
  { id: '22222222-2222-4222-8222-222222222222', nome: 'Caixa de presente', descricao: 'Com laço e cartão.', preco: 6.5, comprimento_cm: 20, largura_cm: 20, altura_cm: 10, peso_g: 150, ativa: true, ordem: 20, foto: '/3d/icone-180.png' },
]
const SEM_PRECO = { ...PECA, id: '2', slug: 'kit-canto-de-fe', nome: 'Kit Canto de Fé', preco: null, status: 'sob_encomenda', vende_online: false }

const navegador = await chromium.launch()
async function nova(largura, altura = 900) {
  const c = await navegador.newContext({ locale: 'pt-BR', viewport: { width: largura, height: altura }, reducedMotion: 'reduce' })
  const p = await c.newPage()
  p.on('pageerror', (e) => ok(false, `erro na página: ${e.message}`))
  await p.route(`${SB}/rest/v1/produtos**`, (r) => {
    const slug = /slug=eq\.([a-z0-9-]+)/.exec(r.request().url())?.[1]
    const lista = [PECA, SEM_PRECO].filter((x) => !slug || x.slug === slug).filter((x) => !r.request().url().includes('status=eq.ativo') || x.status === 'ativo')
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify(lista) })
  })
  await p.route(`${SB}/rest/v1/embalagens**`, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(EMBALAGENS) }))
  return p
}
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
const foto = (p, nome) => FOTOS && p.screenshot({ path: `${FOTOS}/${nome}.png`, fullPage: true })
const abrir = (p) => p.goto(`${BASE}/3d/comprar/index.html?p=${SLUG}`)

// 1) botão: com preço compra no site; sem preço, WhatsApp
{
  const p = await nova(390)
  await p.goto(`${BASE}/3d/catalogo/index.html`)
  await p.waitForFunction(() => document.querySelector('.catalogo')?.dataset.fonte === 'supabase')
  const links = await p.$$eval('.produto a.botao', (l) => l.map((a) => a.getAttribute('href')))
  ok(links[0] === `/3d/comprar?p=${SLUG}` && links[1].startsWith('https://wa.me/'), 'peça com preço compra no site; sem preço, abre o WhatsApp')
  await p.context().close()
}

// 2) compra inteira, no celular
{
  const p = await nova(390)
  await abrir(p)
  await p.waitForSelector('#form-compra:not([hidden])')
  ok(await p.isDisabled('#pagar'), 'sem entrega escolhida, não dá para pagar')
  await p.fill('#personalizacao', '1 com o nome Ana, em rosa; 1 com o nome Beto, em azul')
  await p.click('#mais')
  await p.fill('#cep', '01001000')
  await p.waitForSelector('#fretes .opcao')
  ok((await p.inputValue('#cep')) === '01001-000', 'CEP ganha o traço')
  ok((await p.$$('#fretes .opcao')).length === 3, 'mostra PAC, SEDEX e retirada (o serviço com erro fica de fora)')
  await p.check('input[name=frete][value="1"]')
  ok(/61,70/.test(await p.textContent('#r-total')), 'total: 2 × 19,90 + 21,90 = 61,70')
  ok(await p.isHidden('#r-embalagem'), 'embalagem padrão não aparece como custo')
  const pedidoFrete = p.waitForRequest('**/api/lojafrete')
  ok((await p.$$('#embalagens img')).length === 1, 'embalagem com foto mostra a foto ao cliente')
  await p.check('input[name=embalagem][value^="2222"]')
  ok((await pedidoFrete).postDataJSON().embalagem.startsWith('2222'), 'trocar a embalagem calcula o frete de novo')
  ok(/74,70/.test(await p.textContent('#r-total')) && /13,00/.test(await p.textContent('#r-embalagem')), 'caixa de presente: mais 2 × 6,50, total 74,70')
  await p.click('#pagar')
  await p.waitForSelector('#erro:not([hidden])')
  ok((await p.textContent('#erro')).includes('nome e sobrenome'), 'campo faltando: diz qual é')
  for (const [k, v] of Object.entries({ rua: 'Praça da Sé', numero: '100', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP', nome: 'Ana Exemplo', email: 'ana@exemplo.com', telefone: '(73) 90000-0000', cpf: '529.982.247-24' })) await p.fill(`#${k}`, v)
  await p.click('#pagar')
  await p.waitForFunction(() => document.activeElement?.id === 'cpf')
  ok((await p.textContent('#erro')).includes('CPF'), 'CPF errado: avisa e leva até o campo')
  await p.fill('#cpf', '529.982.247-25')
  ok(await p.isHidden('#erro'), 'ao corrigir, o aviso de erro some')
  ok(await semRolagem(p), 'compra sem rolagem lateral no celular')
  await foto(p, 'compra-celular')
  ok(!(await p.evaluate(() => JSON.stringify(sessionStorage))).includes('529'), 'o CPF não fica guardado no navegador')
  await p.click('#pagar')
  await p.waitForSelector('#resumo:not([hidden])')
  ok((await p.textContent('#titulo')) === 'Pagamento confirmado!' && /74,70/.test(await p.textContent('#p-total')) && /2 × Caixa de presente/.test(await p.textContent('#p-itens')), 'volta do pagamento: confirmado, com o resumo')
  ok(await p.isVisible('#selo'), 'o símbolo de confirmado aparece')
  ok(await semRolagem(p), 'página do pedido sem rolagem lateral')
  await foto(p, 'pedido-celular')
  ok((await p.$$('#passos .feito')).length === 1, 'andamento: só o primeiro passo feito')
  const numero = await p.textContent('#p-numero')
  await p.goto(`${BASE}/3d/pedidos/index.html`)
  ok((await p.textContent('#lista')) === `Pedido ${numero}`, 'Meus pedidos: lembra o pedido feito neste aparelho')
  const guardado = await p.evaluate(() => JSON.stringify(localStorage))
  ok(!/ana|529|Sé/i.test(guardado), 'o aparelho não guarda dado pessoal')
  await p.fill('#numero', numero)
  await p.fill('#email', 'errado@exemplo.com')
  await p.click('#buscar')
  await p.waitForSelector('#erro:not([hidden])')
  ok((await p.textContent('#erro')).includes('Não achamos'), 'e-mail errado não abre o pedido')
  ok(await semRolagem(p), 'Meus pedidos sem rolagem lateral')
  await foto(p, 'meus-pedidos')
  await p.fill('#email', 'Ana@Exemplo.com')
  await p.route('**/3d/pedido?order_nsu=*', (r) => r.continue({ url: r.request().url().replace('/3d/pedido?', '/3d/pedido/index.html?') }))
  let situacao = { situacao: 'enviado', rastreio: 'AB123456789BR' }
  await p.route('**/api/lojastatus', async (r) => {
    const resp = await r.fetch()
    await r.fulfill({ response: resp, json: { ...(await resp.json()), ...situacao } })
  })
  await p.click('#buscar')
  await p.waitForSelector('#resumo:not([hidden])')
  ok((await p.textContent('#titulo')) === 'O seu pedido foi postado!' && (await p.textContent('#p-rastreio')) === 'AB123456789BR' && (await p.$$('#passos .feito')).length === 3, 'número e e-mail certos: mostra que foi postado, com o rastreio')
  ok(!/Praça da Sé|Ana Exemplo|529/.test(await p.textContent('main')), 'a página do pedido não mostra dado pessoal')
  await foto(p, 'pedido-enviado')
  situacao = { situacao: 'cancelado', rastreio: null }
  await p.reload()
  await p.waitForSelector('#resumo:not([hidden])')
  ok((await p.textContent('#titulo')) === 'Pedido cancelado' && (await p.isHidden('#passos')) && (await p.isHidden('#selo')), 'pedido cancelado não mostra símbolo de confirmado')
  await p.context().close()
}

// 3) servidor: preço adulterado, outra origem, peça sem venda e robô
{
  const p = await nova(1280)
  await abrir(p)
  await p.waitForSelector('#form-compra:not([hidden])')
  const pedir = (corpo) =>
    p.evaluate(async (c) => {
      const r = await fetch('/api/lojapedido', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c) })
      return { status: r.status, ...(await r.json()) }
    }, corpo)
  const bom = { slug: SLUG, quantidade: 1, personalizacao: 'Ana', nome: 'Ana Exemplo', email: 'ana@exemplo.com', telefone: '73900000000', cpf: '52998224725', frete: 'retirada', embalagem: '11111111-1111-4111-8111-111111111111', total: 1990, site: '' }
  ok((await pedir(bom)).status === 200, 'retirada não pede endereço')
  ok((await pedir({ ...bom, total: 1 })).status === 409, 'total adulterado no navegador é recusado')
  ok((await pedir({ ...bom, embalagem: '22222222-2222-4222-8222-222222222222' })).status === 409, 'caixa de presente sem pagar por ela é recusada')
  ok((await pedir({ ...bom, embalagem: 'inventada' })).campo === 'embalagem', 'embalagem que não é da peça é recusada')
  ok((await pedir({ ...bom, quantidade: -5 })).status === 400, 'quantidade negativa é recusada')
  ok((await pedir({ ...bom, slug: 'kit-canto-de-fe' })).status === 404, 'peça sem preço não vende pelo site')
  ok((await pedir({ ...bom, personalizacao: '' })).campo === 'personalizacao', 'peça personalizada exige o nome e as cores')
  ok((await pedir({ ...bom, site: 'x' })).status === 400, 'robô que preenche o campo escondido é recusado')
  const fora = await fetch(`${BASE}/api/lojapedido`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://outro.com' }, body: JSON.stringify(bom) })
  ok(fora.status === 403, 'outro site não consegue criar pedido')

  await p.fill('#cep', '01001000')
  await p.waitForSelector('#fretes .opcao')
  await p.check('input[name=frete][value="1"]')
  ok(await semRolagem(p), 'compra sem rolagem lateral no computador')
  await foto(p, 'compra-computador')
  await p.goto(`${BASE}/3d/comprar/index.html?p=kit-canto-de-fe`)
  await p.waitForSelector('#fechado:not([hidden])')
  ok((await p.getAttribute('#fechado-zap', 'href')).startsWith('https://wa.me/'), 'peça sem compra online oferece o WhatsApp')
  await p.goto(`${BASE}/3d/trocas/index.html`)
  ok((await p.textContent('h1')) === 'Trocas e devoluções' && (await semRolagem(p)), 'página de trocas e devoluções')
  await p.context().close()
}

// 4) gestor: pedidos e dados da embalagem (API simulada)
{
  const p = await nova(390)
  const parte = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const token = `${parte({ alg: 'x' })}.${parte({ email: 'admin@exemplo.com', aal: 'aal2' })}.x`
  await p.addInitScript((t) => localStorage.setItem('pec3d-gestor-sessao', JSON.stringify({ access_token: t, refresh_token: 'r', expira_em: Date.now() + 3.6e6 })), token)
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"admin@exemplo.com"}]' }))
  let mudou = null
  let gravou = null
  const pedido = {
    id: 'abc', numero: 1001, situacao: 'pago', itens: [{ nome: '<img src=x onerror=alert(1)>', quantidade: 2, preco: 1990 }], personalizacao: 'Ana em rosa', embalagem: '2 × Caixa de presente', valor_itens: 3980, valor_frete: 2190, valor_total: 6170,
    cliente: { nome: 'Ana Exemplo', email: 'ana@exemplo.com', telefone: '73900000000', cpf: '52998224725' }, endereco: { cep: '01001000', rua: 'Praça da Sé', numero: '100', complemento: '', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
    frete: { nome: 'Correios PAC' }, criado_em: '2026-12-19T15:00:00Z', pago_em: '2026-12-19T15:02:00Z', rastreio: null,
  }
  await p.route(`${SB}/rest/v1/pedidos**`, (r) => {
    if (r.request().method() === 'PATCH') mudou = r.request().postDataJSON()
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify([pedido]) })
  })
  await p.route(`${SB}/rest/v1/produtos?id=**`, (r) => {
    gravou = r.request().postDataJSON()
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify([PECA]) })
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.click('#ir-pedidos')
  await p.waitForSelector('.pedido')
  ok((await p.textContent('.pedido')).includes('Ana em rosa') && (await p.textContent('.pedido')).includes('2 × Caixa de presente') && (await p.$$('.pedido img')).length === 0, 'gestor mostra o pedido, e o texto do cliente nunca vira código')
  ok(await semRolagem(p), 'pedidos sem rolagem lateral no celular')
  await foto(p, 'gestor-pedidos')
  await p.selectOption('.pedido select', 'enviado')
  await p.fill('.pedido input', 'AB123456789BR')
  await p.click('.pedido button')
  await p.waitForFunction(() => /salvo/.test(document.getElementById('aviso').textContent))
  ok(mudou?.situacao === 'enviado' && mudou?.rastreio === 'AB123456789BR' && Object.keys(mudou).length === 2, 'gestor grava só a situação e o rastreio')
  await p.click('#p-filtro button:nth-child(2)')
  ok(decodeURIComponent(await p.getAttribute('.pedido a', 'href')).includes('AB123456789BR'), 'recado do WhatsApp já leva o rastreio')
  await p.click('#ir-produtos')
  await p.click('#lista button')
  await p.fill('#form-produto [name=peso_g]', '')
  await p.click('#salvar')
  await p.waitForFunction(() => /embalagem/.test(document.getElementById('aviso').textContent))
  ok(gravou === null, 'não deixa ligar a compra sem o peso')
  await p.fill('#form-produto [name=peso_g]', '120')
  await foto(p, 'gestor-produto')
  await p.click('#salvar')
  await p.waitForSelector('#tela-lista:not([hidden])')
  ok(gravou?.vende_online === true && gravou?.peso_g === 120 && gravou?.embalagens?.length === 2 && gravou.embalagens[0].cabem === 1, 'gestor grava a compra online, o peso e as embalagens')
  await p.click('#lista button')
  for (const m of await p.$$('#p-embalagens [type=checkbox]')) await m.uncheck()
  gravou = null
  await p.click('#salvar')
  await p.waitForTimeout(150)
  ok(gravou === null && /pelo menos uma embalagem/.test(await p.textContent('#aviso')), 'sem embalagem, não deixa vender no site')
  await p.click('#voltar')

  // embalagens
  let gravada = null
  await p.route(`${SB}/rest/v1/embalagens**`, (r) => {
    if (r.request().method() !== 'GET') gravada = { metodo: r.request().method(), ...r.request().postDataJSON() }
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify(EMBALAGENS) })
  })
  await p.click('#ir-embalagens')
  await p.waitForSelector('#tela-embalagens:not([hidden]) #embalagens li')
  ok((await p.$$('#embalagens li')).length === 2 && /Sem custo/.test(await p.textContent('#embalagens')), 'gestor lista as embalagens')
  for (const [k, v] of Object.entries({ nome: 'Saquinho de tecido', preco: '1.004,90', peso_g: '15', comprimento_cm: '20', largura_cm: '15', altura_cm: '0' })) await p.fill(`#form-embalagem [name=${k}]`, v)
  await p.click('#form-embalagem [type=submit]')
  await p.waitForFunction(() => /altura/.test(document.getElementById('aviso').textContent))
  ok(gravada === null, 'medida zerada não é aceita')
  await p.fill('#form-embalagem [name=altura_cm]', '3')
  const noBucket = []
  await p.route(`${SB}/storage/v1/object/produtos**`, (r) => {
    noBucket.push([r.request().method(), new URL(r.request().url()).pathname.split('/produtos')[1], r.request().postData()])
    return r.fulfill({ contentType: 'application/json', body: '{}' })
  })
  await p.setInputFiles('#e-arquivo', 'public/3d/icone-180.png')
  await p.waitForSelector('#e-foto:not([hidden])')
  ok((await p.$$('#embalagens li img')).length === 1, 'lista de embalagens mostra a foto')
  ok(await semRolagem(p), 'embalagens sem rolagem lateral no celular')
  await foto(p, 'gestor-embalagens')
  await p.click('#form-embalagem [type=submit]')
  await p.waitForFunction(() => /Embalagem salva/.test(document.getElementById('aviso').textContent))
  ok(gravada?.metodo === 'POST' && gravada.preco === 1004.9 && gravada.altura_cm === 3 && gravada.ativa === true && gravada.ordem === 30, 'embalagem nova gravada')
  ok(noBucket.length === 1 && noBucket[0][1] === `/${gravada.foto}` && /^embalagens\/\d+\.webp$/.test(gravada.foto), 'foto da embalagem enviada e ligada a ela')
  ok(await p.isHidden('#e-foto'), 'depois de salvar, o formulário volta vazio')
  // trocar só o nome não mexe na foto; tirar a foto grava sem ela
  await p.click('#embalagens li:nth-child(2) button')
  ok(await p.isVisible('#e-foto'), 'ao editar, a foto atual aparece')
  await p.click('#form-embalagem [type=submit]')
  await p.waitForFunction(() => document.getElementById('embalagem-titulo').textContent === 'Nova embalagem')
  ok(gravada.metodo === 'PATCH' && gravada.foto === '/3d/icone-180.png' && noBucket.length === 1, 'editar sem trocar mantém a foto')
  await p.click('#embalagens li:nth-child(2) button')
  await p.click('#e-tirar')
  await p.click('#form-embalagem [type=submit]')
  await p.waitForFunction(() => document.getElementById('embalagem-titulo').textContent === 'Nova embalagem')
  ok(gravada.foto === null, 'tirar a foto grava sem ela')
  await p.context().close()
}

await navegador.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo certo')
process.exit(falhas ? 1 : 0)
