// Testes de navegador do catálogo e do gestor da P&C TEC 3D.
// Uso: npm run build && npx vite preview --port 5192 (em outro terminal)
//      node scripts/pec3d/testar-gestor.mjs [base]        (padrão http://localhost:5192)
// O catálogo lê o Supabase de verdade (só leitura pública). O gestor roda com a API simulada
// (rotas interceptadas): nenhuma conta é criada e nada é gravado no banco.
import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'

const BASE = process.argv[2] ?? 'http://localhost:5192'
const SB = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
let falhas = 0
const ok = (cond, msg) => {
  console.log(`${cond ? 'ok  ' : 'FALHA'} ${msg}`)
  if (!cond) falhas++
}
await mkdir('teste', { recursive: true })

const navegador = await chromium.launch()
const nova = async (opcoes = {}) => (await navegador.newContext({ locale: 'pt-BR', ...opcoes })).newPage()
// endereço das páginas: no vite preview, com /index.html; no site, como o visitante usa
const local = /localhost|127\.0\.0\.1/.test(BASE)
const pagina = (c, busca = '') => `${BASE}/3d${c ? `/${c}` : ''}${local ? '/index.html' : ''}${busca}`

// 1) catálogo ao vivo
{
  const p = await nova()
  await p.goto(pagina('catalogo'))
  await p.waitForFunction(() => document.querySelector('.catalogo')?.dataset.fonte, null, { timeout: 10000 })
  const fonte = await p.$eval('.catalogo', (e) => e.dataset.fonte)
  const n = await p.$$eval('.catalogo .produto', (l) => l.length)
  ok(fonte === 'supabase' && n > 0, `catálogo lido do Supabase (${n} produtos)`)
  ok(await p.$$eval('.produto a.botao', (l) => l.every((a) => a.href === 'https://ig.me/m/pectec3d' && a.target === '_blank' && a.dataset.comprar)), 'todo "Comprar" abre o Direct do Instagram em nova aba, com o nome do produto')
  ok(await p.$$eval('.produto', (l) => l.every((c) => c.querySelector('a.produto__midia')?.getAttribute('href')?.startsWith('/3d/produto?p='))), 'foto de cada produto leva à página do produto')
  ok((await p.$$eval('.produto .ico-insta', (l) => l.length)) === n, 'ícone do Instagram em cada botão')
  const cats = await p.$$eval('#filtro button', (l) => l.map((b) => b.textContent))
  ok(cats[0] === 'Todas' && cats.length > 2, `filtro por categoria: ${cats.join(' · ')}`)
  await p.click('#filtro button:nth-child(2)')
  const vis = await p.$$eval('.catalogo .produto', (l) => l.filter((c) => !c.hidden).map((c) => c.dataset.categoria))
  ok(vis.length > 0 && vis.length < n && vis.every((c) => c === cats[1]), `filtro "${cats[1]}" mostra só a categoria (${vis.length} de ${n})`)
  await p.click('#filtro button:first-child')
  ok((await p.$$eval('.catalogo .produto', (l) => l.filter((c) => !c.hidden).length)) === n, 'filtro "Todas" volta a mostrar tudo')
  await p.context().close()
}

// 1b) catálogo: imagem do computador (prévia do fatiador, simulação) nunca aparece
{
  const p = await nova()
  await p.route(`${SB}/rest/v1/produtos**`, (r) =>
    r.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        { slug: 'a', nome: 'Só prévia', descricao: '', preco: null, status: 'ativo', fotos: [{ caminho: '/3d/peca-bandeja.jpg', tipo: 'previa' }] },
        { slug: 'b', nome: 'Com foto', descricao: '', preco: 25, status: 'ativo', fotos: [{ caminho: '/3d/peca-ore-confie.jpg', tipo: 'simulacao' }, { caminho: 'b/1.webp', tipo: 'foto', largura: 1200, altura: 900 }] },
        { slug: 'c', nome: 'Ilustrativa', descricao: '', preco: null, status: 'ativo', fotos: [{ caminho: '/3d/peca-bandeja.jpg', tipo: 'ilustrativa' }] },
        { slug: 'd', nome: 'Sob encomenda', descricao: '', preco: null, status: 'sob_encomenda', categoria: 'Natal', fotos: [] },
      ]),
    }),
  )
  await p.goto(pagina('catalogo'))
  await p.waitForFunction(() => document.querySelector('.catalogo')?.dataset.fonte === 'supabase')
  const srcs = await p.$$eval('.produto__midia img', (l) => l.map((i) => i.getAttribute('src')))
  ok(srcs[0] === '/3d/logo-sm.webp' && srcs[1].endsWith('/storage/v1/object/public/produtos/b/1.webp'), 'catálogo mostra só foto tirada da peça (prévia e simulação ficam de fora)')
  const avisos = await p.$$eval('.produto', (l) => l.map((e) => e.querySelector('.produto__aviso')?.textContent || ''))
  ok(srcs[2] === '/3d/peca-bandeja.jpg' && avisos[2] === 'Foto ilustrativa' && avisos[1] === '', 'foto ilustrativa aparece com o selo "Foto ilustrativa" (foto nossa, sem selo)')
  ok((await p.$$eval('.produto__preco', (l) => l.map((e) => e.textContent))).join('|') === 'Sob consulta|R$ 25,00|Sob consulta|Sob encomenda', 'preço formatado, "Sob consulta" e "Sob encomenda" e "Sob consulta" quando vazio')
  await p.context().close()
}

// 1c) Início (mantido como era; só o menu e os links mudaram) e o "Comprar" que copia a mensagem
{
  const ctx = await navegador.newContext({ locale: 'pt-BR', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] })
  const p = await ctx.newPage()
  await p.goto(pagina(''))
  await p.waitForLoadState('networkidle')
  const inicio = await p.evaluate(() => ({
    menu: [...document.querySelectorAll('.topo__menu a')].map((a) => a.textContent.trim()).filter(Boolean).join('|'),
    antigos: [...document.querySelectorAll('a')].filter((a) => /\/3d\/(pecas|encomendas)/.test(a.getAttribute('href') || '')).length,
    largura: document.documentElement.scrollWidth,
  }))
  ok(inicio.menu === 'Vitrine|Personalizar', `menu: ${inicio.menu} (+ Instagram e Encomendar)`)
  ok(inicio.antigos === 0, 'início sem links para as páginas antigas (Peças, Encomendas)')
  ok(inicio.largura <= 390, 'início sem rolagem lateral no celular')
  await p.goto(pagina('catalogo'))
  await p.waitForFunction(() => document.querySelector('.catalogo')?.dataset.fonte)
  await p.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest('a[data-comprar]')) e.preventDefault() }, true))
  const nome = await p.$eval('.produto h3', (h) => h.textContent)
  await p.click('.produto [data-comprar]')
  await p.waitForSelector('#aviso-compra')
  await p.waitForFunction(() => /copiada/.test(document.getElementById('aviso-compra')?.textContent || ''))
  const tipos = await p.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => i.types))
  const aviso = await p.textContent('#aviso-compra')
  ok(tipos.includes('image/png') && aviso.includes('toque e segure') && aviso.includes('Colar') && aviso.includes(`Olá! Quero o produto “${nome}”`), 'Comprar copia a foto e o aviso ensina: toque e segure → Colar, depois mande "Olá! Quero o produto …"')
  await ctx.close()
}

// 1d) página do produto, Personalizar e Vitrine
{
  const p = await nova({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await p.goto(pagina('produto', '?p=kit-canto-de-fe'))
  await p.waitForSelector('.pp__nome', { timeout: 10000 })
  // pela internet a foto grande demora um pouco: espera carregar antes de medir
  await p.waitForFunction(() => { const i = document.querySelector('.pp__foto img'); return i && i.complete && i.naturalWidth > 0 }, null, { timeout: 15000 })
  const pp = await p.evaluate(() => ({ nome: document.querySelector('.pp__nome').textContent, foto: document.querySelector('.pp__foto img')?.naturalWidth || 0, barra: getComputedStyle(document.querySelector('.barra-compra')).position, comprar: document.querySelector('.barra-compra [data-comprar]')?.href, titulo: document.title }))
  ok(pp.nome === 'Kit Canto de Fé' && pp.titulo.startsWith('Kit Canto de Fé') && pp.foto > 0, 'página do produto: nome, título da aba e foto grande')
  ok(pp.barra === 'fixed' && pp.comprar === 'https://ig.me/m/pectec3d', 'página do produto: "Comprar" fixo no rodapé do celular')
  await p.goto(pagina('produto', '?p=nao-existe'))
  await p.waitForSelector('.pp__vazio')
  ok(true, 'produto inexistente: mensagem e link para o catálogo')
  await p.goto(pagina('personalizar'))
  ok((await p.$$eval('.passos3 li', (l) => l.length)) === 3 && (await p.$eval('.encomendas h1', (h) => h.textContent)) === 'Faça sua encomenda' && (await p.$$eval('.encomendas a.botao', (l) => l.some((a) => a.protocol === 'mailto:' && a.pathname === 'pec3d@pectecs.com.br'))) && (await p.$$eval('.encomendas a.botao', (l) => l.some((a) => a.hostname === 'instagram.com' && a.pathname === '/pectec3d'))), 'Personalizar: "Faça sua encomenda", passo a passo de 3 itens, e-mail e Instagram')
  await p.goto(pagina('vitrine'))
  await p.waitForFunction(() => document.querySelectorAll('.alvo').length > 0, null, { timeout: 10000 })
  ok((await p.$$eval('.cats button', (l) => l.length)) >= 2, 'vitrine: abas por categoria')
  await p.locator('.alvo').first().click()
  await p.waitForSelector('#painel:not([hidden])')
  await p.waitForTimeout(1600)
  ok((await p.$eval('#comprar', (a) => a.dataset.comprar)) && (await p.$eval('#ver-no-catalogo', (a) => a.getAttribute('href'))).startsWith('/3d/produto?p='), 'vitrine: painel com "Comprar" e "Ver detalhes da peça"')
  await p.click('#voltar')
  await p.waitForTimeout(1200)
  // no celular a busca fica atrás da lupa, no topo
  await p.click('#busca-abrir')
  await p.fill('#busca', 'presepio')
  await p.waitForSelector('#resultados:not([hidden]) #r-lista li')
  ok((await p.$$eval('#r-lista li', (l) => l.length)) >= 1 && /presépio/i.test(await p.textContent('#r-lista')), 'vitrine: busca (lupa no topo) sem acento acha o presépio')
  await p.context().close()
}

// 2) reserva: Supabase fora do ar
{
  const p = await nova()
  await p.route(`${SB}/**`, (r) => r.abort())
  await p.goto(pagina('catalogo'))
  await p.waitForFunction(() => document.querySelector('.catalogo')?.dataset.fonte, null, { timeout: 10000 })
  const fonte = await p.$eval('.catalogo', (e) => e.dataset.fonte)
  const n = await p.$$eval('.catalogo .produto', (l) => l.length)
  ok(fonte === 'estatico' && n > 0, `sem Supabase, fica o catálogo estático (${n} produtos)`)
  await p.context().close()
}

// 3) gestor: entrar com e-mail e senha (1º fator); sem link mágico nem "esqueci a senha"
{
  const p = await nova()
  let login = null
  await p.route(`${SB}/auth/v1/token**`, async (r) => {
    login = { url: r.request().url(), corpo: JSON.parse(r.request().postData()) }
    await r.fulfill({ status: 400, contentType: 'application/json', body: '{"error_code":"invalid_credentials"}' })
  })
  await p.route(`${SB}/auth/v1/otp**`, (r) => {
    ok(false, 'não deve mais pedir link mágico para entrar')
    return r.abort()
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  ok(await p.isVisible('#tela-entrar'), 'sem sessão, mostra a tela de entrar com e-mail e senha')
  ok((await p.getAttribute('meta[name="robots"]', 'content')) === 'noindex, nofollow', 'gestor com noindex')
  await p.fill('#form-entrar input[name="email"]', 'Alguem@Exemplo.com')
  await p.fill('#form-entrar input[name="senha"]', 'senha-errada')
  await p.click('#form-entrar button')
  await p.waitForSelector('#aviso[data-tipo="erro"]:not([hidden])')
  ok(login?.url.includes('grant_type=password') && login.corpo.email === 'alguem@exemplo.com' && login.corpo.password === 'senha-errada', 'entra pelo e-mail e senha (grant_type=password)')
  ok((await p.textContent('#aviso')).includes('E-mail ou senha incorretos') && (await p.isVisible('#tela-entrar')), 'senha errada: avisa e continua na tela de entrar')
  ok(!(await p.$('#esqueci, #form-esqueci, #form-nova-senha')), 'não há "esqueci a senha" nem troca de senha no gestor')
  ok(!(await p.isVisible('#sair')), 'sem login, o botão Sair não aparece')
  await p.context().close()
}

// sessão simulada (token falso só para a página; a API é interceptada)
const jwt = (aal) => `x.${Buffer.from(JSON.stringify({ email: 'dono@exemplo.com', role: 'authenticated', aal })).toString('base64url')}.y`
const sessaoCom = (aal) => JSON.stringify({ access_token: jwt(aal), refresh_token: 'r', expira_em: Date.now() + 3600_000 })
const sessao = sessaoCom('aal2') // já passou pelo segundo fator
const PRODUTOS = [
  { id: 'a1', slug: 'chaveiro-nome', nome: 'Chaveiro com nome', descricao: 'Desc', preco: null, status: 'ativo', ordem: 10, cores: ['bege'], personalizacao: [], credito: null, fotos: [{ caminho: '/3d/fotos/chaveiro-nome-2-linhas.webp', legenda: 'x', tipo: 'previa', largura: 640, altura: 296 }] },
  { id: 'a2', slug: 'nossa-senhora', nome: 'Nossa Senhora', descricao: 'Desc', preco: 89.9, status: 'pausado', ordem: 20, cores: [], personalizacao: [], credito: null, fotos: [] },
]

// 4) gestor: e-mail fora da allowlist
{
  const p = await nova()
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessao)
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[]' }))
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.waitForSelector('#tela-sem-acesso:not([hidden])')
  ok(true, 'e-mail fora da lista de admins: tela "Sem acesso"')
  await p.context().close()
}

// 4b) gestor: primeiro acesso — sem fator nenhum (QR) e com cadastro pela metade (reaproveita)
const QR_CRU = 'data:image/svg+xml;utf-8,<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" style="fill:#ffffff"/><rect x="10" y="10" width="30" height="30" fill="#000000"/></svg>'
for (const caso of ['sem-fator', 'pela-metade']) {
  const p = await nova({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 })
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessaoCom('aal1'))
  const chamadas = []
  // o app da pessoa tem o cadastro f-velho (pela-metade) ou o f1 recém-criado (sem-fator)
  const fatorDoApp = caso === 'pela-metade' ? 'f-velho' : 'f1'
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/rest/v1/produtos**`, (r) => {
    chamadas.push(`produtos com ${r.request().headers().authorization.includes(jwt('aal2').split('.')[1]) ? 'aal2' : 'aal1'}`)
    return r.fulfill({ contentType: 'application/json', body: '[]' })
  })
  await p.route(`${SB}/auth/v1/**`, async (r) => {
    const u = new URL(r.request().url())
    const m = r.request().method()
    chamadas.push(`${m} ${u.pathname}`)
    if (u.pathname === '/auth/v1/user') {
      const factors = caso === 'pela-metade'
        ? [{ id: 'f-velho', factor_type: 'totp', status: 'unverified', created_at: '2026-12-15T04:57:00Z' }, { id: 'f-novo', factor_type: 'totp', status: 'unverified', created_at: '2026-12-15T05:24:00Z' }]
        : []
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ factors }) })
    }
    if (u.pathname === '/auth/v1/factors' && m === 'POST') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'f1', type: 'totp', totp: { qr_code: QR_CRU, secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://x' } }) })
    const desafio = u.pathname.match(/^\/auth\/v1\/factors\/([^/]+)\/challenge$/)
    if (desafio) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: `c-${desafio[1]}` }) })
    const verifica = u.pathname.match(/^\/auth\/v1\/factors\/([^/]+)\/verify$/)
    if (verifica) {
      const { code } = JSON.parse(r.request().postData())
      if (verifica[1] !== fatorDoApp || code !== '123456') return r.fulfill({ status: 422, contentType: 'application/json', body: '{"error_code":"mfa_verification_failed"}' })
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: jwt('aal2'), refresh_token: 'r2', expires_in: 3600 }) })
    }
    return r.fulfill({ status: 404, body: '{}' })
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  if (caso === 'sem-fator') {
    await p.waitForSelector('#tela-2fa-cadastro:not([hidden])')
    await p.waitForFunction(() => document.getElementById('qr').complete)
    const larguraQr = await p.$eval('#qr', (i) => i.naturalWidth)
    ok((await p.textContent('#chave-totp')) === 'JBSWY3DPEHPK3PXP' && larguraQr > 0, `sem fator: mostra o QR code (carrega de verdade, ${larguraQr} px) e a chave`)
    ok(!chamadas.some((c) => c.startsWith('produtos')), 'sem fator: sem confirmar o código, a lista nem é pedida')
    await p.fill('#tela-2fa-cadastro input[name="codigo"]', '000000')
    await p.click('#tela-2fa-cadastro button')
    await p.waitForSelector('#aviso[data-tipo="erro"]:not([hidden])')
    ok(await p.isVisible('#tela-2fa-cadastro'), 'sem fator: código errado não entra')
    await p.fill('#tela-2fa-cadastro input[name="codigo"]', '123456')
    await p.click('#tela-2fa-cadastro button')
  } else {
    await p.waitForSelector('#tela-2fa:not([hidden])')
    ok((await p.isVisible('#pendente')) && !chamadas.includes('POST /auth/v1/factors') && !chamadas.some((c) => c.startsWith('DELETE')), 'pela metade: não cria outro cadastro nem apaga nada; pede o código do app que já tem')
    await p.screenshot({ path: 'teste/gestor3d-pela-metade-celular.png', fullPage: true })
    await p.fill('#tela-2fa input[name="codigo"]', '123456')
    await p.click('#tela-2fa button')
  }
  await p.waitForSelector('#tela-lista:not([hidden])')
  ok(chamadas.includes('produtos com aal2') && (caso === 'sem-fator' || chamadas.includes('POST /auth/v1/factors/f-velho/verify')), `${caso}: código do app confirma o cadastro e abre a lista (aal2)`)
  await p.context().close()
}

// 4b0) cadastro pela metade, mas o app não tem: botão gera um QR novo
{
  const p = await nova()
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessaoCom('aal1'))
  let cadastros = 0
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/auth/v1/**`, (r) => {
    const u = new URL(r.request().url())
    if (u.pathname === '/auth/v1/user') return r.fulfill({ contentType: 'application/json', body: '{"factors":[{"id":"f-velho","factor_type":"totp","status":"unverified","created_at":"2026-12-15T04:57:00Z"}]}' })
    if (u.pathname === '/auth/v1/factors' && r.request().method() === 'POST') {
      cadastros++
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'f1', totp: { qr_code: QR_CRU, secret: 'NOVACHAVE' } }) })
    }
    return r.fulfill({ status: 404, body: '{}' })
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.waitForSelector('#tela-2fa:not([hidden])')
  await p.click('#novo-qr')
  await p.waitForSelector('#tela-2fa-cadastro:not([hidden])')
  ok(cadastros === 1 && (await p.textContent('#chave-totp')) === 'NOVACHAVE', 'pela metade + "mostrar um QR novo": cria um cadastro novo e mostra QR e chave')
  await p.context().close()
}

// 4b1) conta que já tem app confirmado nunca vê o cadastro
{
  const p = await nova()
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessaoCom('aal1'))
  let cadastrou = false
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/auth/v1/**`, (r) => {
    const u = new URL(r.request().url())
    if (u.pathname === '/auth/v1/factors' && r.request().method() === 'POST') cadastrou = true
    if (u.pathname === '/auth/v1/user') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ factors: [{ id: 'f9', factor_type: 'totp', status: 'unverified' }, { id: 'f1', factor_type: 'totp', status: 'verified' }] }) })
    return r.fulfill({ status: 404, body: '{}' })
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.waitForSelector('#tela-2fa:not([hidden])')
  ok(!cadastrou && !(await p.isVisible('#tela-2fa-cadastro')), 'conta com app confirmado: só pede o código, nunca oferece cadastro')
  await p.context().close()
}

// 4b2) link antigo com token no endereço não serve para entrar
{
  const p = await nova()
  await p.goto(`${BASE}/gestor3d/index.html#access_token=${jwt('aal2')}&refresh_token=r&expires_in=3600&type=recovery`)
  await p.waitForSelector('#tela-entrar:not([hidden])')
  ok(!(await p.url()).includes('access_token') && !(await p.evaluate(() => localStorage.getItem('pec3d-gestor-sessao'))), 'link com token no endereço é ignorado (vai para o login com senha)')
  await p.context().close()
}

// 4c) senha certa -> pede o código -> lista
for (const caso of ['senha']) {
  const p = await nova()
  let novaSenha = null
  await p.route(`${SB}/auth/v1/token**`, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: jwt('aal1'), refresh_token: 'r1', expires_in: 3600 }) }))
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/rest/v1/produtos**`, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(PRODUTOS) }))
  await p.route(`${SB}/auth/v1/user`, async (r) => {
    if (r.request().method() === 'PUT') {
      novaSenha = { corpo: JSON.parse(r.request().postData()), auth: r.request().headers().authorization }
      return r.fulfill({ contentType: 'application/json', body: '{"id":"u1"}' })
    }
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ factors: [{ id: 'f1', factor_type: 'totp', status: 'verified' }] }) })
  })
  await p.route(`${SB}/auth/v1/factors/f1/challenge`, (r) => r.fulfill({ contentType: 'application/json', body: '{"id":"c1"}' }))
  await p.route(`${SB}/auth/v1/factors/f1/verify`, (r) =>
    JSON.parse(r.request().postData()).code === '123456'
      ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: jwt('aal2'), refresh_token: 'r2', expires_in: 3600 }) })
      : r.fulfill({ status: 422, contentType: 'application/json', body: '{"error_code":"mfa_verification_failed"}' }),
  )
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.fill('#form-entrar input[name="email"]', 'dono@exemplo.com')
  await p.fill('#form-entrar input[name="senha"]', 'senha-certa-123')
  await p.click('#form-entrar button')
  await p.waitForSelector('#tela-2fa:not([hidden])')
  ok(true, `${caso}: depois do 1º fator, pede o código do app (2º fator)`)
  ok(!(await p.url()).includes('access_token'), `${caso}: nenhum token fica no endereço`)
  ok(!(await p.$('#tela-lista:not([hidden])')), `${caso}: sem o código, a lista não abre`)
  await p.fill('#tela-2fa input[name="codigo"]', '000000')
  await p.click('#tela-2fa button')
  await p.waitForSelector('#aviso[data-tipo="erro"]:not([hidden])')
  ok((await p.isVisible('#tela-2fa')) && (await p.textContent('#aviso')).includes('Código incorreto'), `${caso}: código errado não entra e não derruba a sessão`)
  await p.fill('#tela-2fa input[name="codigo"]', '123 456')
  await p.click('#tela-2fa button')
  await p.waitForSelector('#tela-lista:not([hidden])')
  ok(novaSenha === null, 'senha certa + código certo leva à lista')
  await p.context().close()
}

// 4d) gestor: lista agrupada por categoria, busca e filtro de status
{
  const p = await nova({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessao)
  const lista = [
    { id: 'n1', slug: 'kit', nome: 'Kit Canto de Fé', status: 'ativo', ordem: 100, categoria: 'Fé e Devoção', fotos: [] },
    { id: 'n2', slug: 'mini-aparecida', nome: 'Mini Nossa Senhora Aparecida', status: 'sob_encomenda', ordem: 105, categoria: 'Fé e Devoção', fotos: [] },
    { id: 'n3', slug: 'presepio', nome: 'Presépio Sagrada Família', status: 'sob_encomenda', ordem: 400, categoria: 'Natal', fotos: [] },
    { id: 'n4', slug: 'antigo', nome: 'Produto antigo', status: 'pausado', ordem: 900, categoria: null, fotos: [] },
  ]
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/rest/v1/produtos**`, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(lista) }))
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.waitForSelector('#tela-lista:not([hidden])')
  const abas = await p.$$eval('#g-abas button', (l) => l.map((b) => b.textContent))
  ok(abas.join('|') === 'Personalizados com nome0|Fé e Devoção2|Lembrancinhas0|Datas comemorativas0|Natal1|Luminárias0|Chaveiros fofos0|Decoração0|Acessórios0|Casa e cozinha0|Escritório0|Sem categoria1', `abas por categoria com contador: ${abas.join(' · ')}`)
  const nomes = async () => p.$$eval('#lista .admin__item b', (l) => l.map((b) => b.textContent))
  ok((await nomes()).join('|') === 'Kit Canto de Fé|Mini Nossa Senhora Aparecida', 'começa na primeira categoria com produtos, na ordem do campo "ordem"')
  await p.screenshot({ path: 'teste/gestor3d-categorias-celular.png', fullPage: true })
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'lista do gestor sem rolagem lateral no celular')
  await p.click('#g-abas button:nth-child(5)')
  ok((await nomes()).join('|') === 'Presépio Sagrada Família', 'aba Natal mostra só os de Natal')
  await p.fill('#g-busca', 'aparecida')
  ok((await nomes()).join('|') === 'Mini Nossa Senhora Aparecida', 'busca pelo nome procura em todas as categorias (sem acento)')
  await p.fill('#g-busca', '')
  await p.click('#g-abas button:nth-child(2)')
  await p.click('#g-status button:nth-child(3)')
  ok((await nomes()).join('|') === 'Mini Nossa Senhora Aparecida', 'filtro de status "Sob encomenda"')
  await p.click('#g-status button:nth-child(1)')
  await p.click('#novo')
  ok((await p.$eval('select[name="categoria"]', (s) => s.value)) === 'Fé e Devoção' && (await p.$$eval('select[name="categoria"] option', (l) => l.length)) === 12, 'produto novo já vem na categoria da aba; categoria é lista fixa')
  await p.context().close()
}

// 5) gestor: admin edita preço e envia foto (redimensionada no navegador)
{
  const p = await nova({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await p.addInitScript((s) => localStorage.setItem('pec3d-gestor-sessao', s), sessao)
  let patch = null
  let envio = null
  await p.route(`${SB}/rest/v1/admins**`, (r) => r.fulfill({ contentType: 'application/json', body: '[{"email":"dono@exemplo.com"}]' }))
  await p.route(`${SB}/rest/v1/produtos**`, async (r) => {
    const req = r.request()
    if (req.method() === 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(PRODUTOS) })
    if (req.method() === 'PATCH') {
      patch = { url: req.url(), corpo: JSON.parse(req.postData()), auth: req.headers().authorization }
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ ...PRODUTOS[0], ...patch.corpo }]) })
    }
    return r.fulfill({ status: 400, body: '{}' })
  })
  await p.route(`${SB}/storage/v1/object/**`, async (r) => {
    const req = r.request()
    envio = { url: req.url(), tipo: req.headers()['content-type'], corpo: req.postDataBuffer() }
    await r.fulfill({ contentType: 'application/json', body: '{"Key":"x"}' })
  })
  await p.goto(`${BASE}/gestor3d/index.html`)
  await p.waitForSelector('#tela-lista:not([hidden])')
  ok((await p.$$eval('#lista li', (l) => l.length)) === 2, 'admin vê a lista (inclusive o pausado)')
  await p.screenshot({ path: 'teste/gestor-lista-celular.png', fullPage: true })

  await p.click('#lista li:first-child button')
  await p.waitForSelector('#tela-editor:not([hidden])')
  await p.fill('input[name="preco"]', '49,90')
  await p.fill('textarea[name="cores"]', 'bege\nmarrom')
  await p.selectOption('select[name="categoria"]', 'Natal')
  await p.selectOption('select[name="status"]', 'sob_encomenda')
  const foto = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#c08a60' } }).jpeg().toBuffer()
  await writeFile('teste/foto-grande.jpg', foto)
  await p.setInputFiles('#arquivo', 'teste/foto-grande.jpg')
  await p.waitForFunction(() => document.querySelectorAll('#fotos li').length === 2)
  await p.screenshot({ path: 'teste/gestor-editor-celular.png', fullPage: true })
  await p.click('#salvar')
  await p.waitForSelector('#tela-lista:not([hidden])')
  ok(patch?.corpo.preco === 49.9, 'preço "49,90" gravado como 49.9')
  ok(JSON.stringify(patch?.corpo.cores) === '["bege","marrom"]', 'cores gravadas uma por linha')
  ok(patch?.corpo.categoria === 'Natal' && patch?.corpo.status === 'sob_encomenda', 'gestor grava a categoria e o status "sob encomenda"')
  ok(patch?.auth?.startsWith('Bearer x.'), 'gravação vai com o token de quem entrou')
  ok(envio && /^image\/(webp|jpeg)$/.test(envio.tipo) && envio.url.includes('/storage/v1/object/produtos/chaveiro-nome/'), `foto enviada ao bucket como ${envio?.tipo}`)
  if (envio) {
    const meta = await sharp(envio.corpo).metadata()
    ok(Math.max(meta.width, meta.height) === 1200, `foto reduzida no navegador para ${meta.width}x${meta.height} (${Math.round(envio.corpo.length / 1024)} KB)`)
  }
  const fotos = patch?.corpo.fotos || []
  ok(fotos.length === 2 && fotos[1].caminho.startsWith('chaveiro-nome/') && fotos[1].largura === 1200, 'produto passa a citar a foto nova')
  await p.context().close()
}

await navegador.close()
console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo certo')
process.exit(falhas ? 1 : 0)
