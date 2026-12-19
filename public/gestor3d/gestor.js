// P&C TEC 3D — gestor de produtos (/gestor3d). Sem biblioteca: fala direto com a API do Supabase.
// Entrada: e-mail e senha (1º fator) + código do app autenticador (2º fator, TOTP). A página não cria
// conta e não troca senha (isso é no Supabase). O app autenticador é cadastrado aqui só no primeiro
// acesso, quando a conta ainda não tem nenhum fator confirmado. Quem pode escrever é decidido no banco
// (RLS + tabela admins + aal2); esta página só mostra o que o banco deixa.
import { SUPABASE_URL, SUPABASE_CHAVE, BUCKET, urlFoto, fotoNoBucket, textoPreco, CATEGORIAS } from '/3d/sb.js'

const CHAVE_SESSAO = 'pec3d-gestor-sessao'
const LADO_MAX = 1200
const $ = (id) => document.getElementById(id)

// ---------------- sessão ----------------
let sessao = lerSessao()

function lerSessao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SESSAO)) || null
  } catch {
    return null
  }
}
function guardarSessao(s) {
  sessao = s
  if (s) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s))
  else localStorage.removeItem(CHAVE_SESSAO)
}
function dadosDoToken(token) {
  try {
    const corpo = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(decodeURIComponent(escape(atob(corpo)))) || {}
  } catch {
    return {}
  }
}
const emailDoToken = (token) => dadosDoToken(token).email || ''
// "aal2" no token = esta sessão já confirmou o código do app autenticador (segundo fator)
const temSegundoFator = () => Boolean(sessao) && dadosDoToken(sessao.access_token).aal === 'aal2'

async function token() {
  if (!sessao) return null
  if (Date.now() < sessao.expira_em - 60_000) return sessao.access_token
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: sessao.refresh_token }),
  })
  if (!r.ok) {
    guardarSessao(null)
    return null
  }
  const d = await r.json()
  guardarSessao({ access_token: d.access_token, refresh_token: d.refresh_token, expira_em: Date.now() + (d.expires_in || 3600) * 1000 })
  return d.access_token
}

// 1º fator: e-mail e senha
async function entrarComSenha(email, senha) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: senha }),
  })
  if (r.status === 429) throw new ErroApi('Muitas tentativas seguidas. Espere alguns minutos e tente de novo.')
  if (!r.ok) throw new ErroApi('E-mail ou senha incorretos.')
  const d = await r.json()
  guardarSessao({ access_token: d.access_token, refresh_token: d.refresh_token, expira_em: Date.now() + (d.expires_in || 3600) * 1000 })
}

async function sair() {
  const t = sessao?.access_token
  guardarSessao(null)
  if (t) fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SUPABASE_CHAVE, Authorization: `Bearer ${t}` } }).catch(() => {})
  mostrar('entrar')
}

// ---------------- API ----------------
class ErroApi extends Error {}

async function api(caminho, { metodo = 'GET', corpo, cabecalhos = {} } = {}) {
  const t = await token()
  if (!t) {
    mostrar('entrar')
    throw new ErroApi('Sua sessão terminou. Entre de novo.')
  }
  const r = await fetch(`${SUPABASE_URL}${caminho}`, {
    method: metodo,
    headers: { apikey: SUPABASE_CHAVE, Authorization: `Bearer ${t}`, ...cabecalhos },
    body: corpo,
  })
  if (r.status === 401) {
    guardarSessao(null)
    mostrar('entrar')
    throw new ErroApi('Sua sessão terminou. Entre de novo.')
  }
  const texto = await r.text()
  const dados = texto ? JSON.parse(texto) : null
  if (!r.ok) {
    const msg = dados?.message || dados?.msg || dados?.error || `erro ${r.status}`
    if (dados?.code === '23505') throw new ErroApi('Já existe um produto com esse endereço curto (slug).')
    if (dados?.code === '42501' || r.status === 403) throw new ErroApi('O banco recusou: este e-mail não tem permissão para alterar.')
    throw new ErroApi(`Não deu certo: ${msg}`)
  }
  return dados
}
const json = { 'Content-Type': 'application/json', Prefer: 'return=representation' }

const listarProdutos = () => api('/rest/v1/produtos?select=*&order=ordem.asc,nome.asc')
const listarEmbalagens = () => api('/rest/v1/embalagens?select=*&order=ordem.asc,nome.asc')
const ehAdmin = async () => ((await api('/rest/v1/admins?select=email')) || []).length > 0
const incluir = (p) => api('/rest/v1/produtos', { metodo: 'POST', corpo: JSON.stringify(p), cabecalhos: json })
const alterar = (id, p) => api(`/rest/v1/produtos?id=eq.${encodeURIComponent(id)}`, { metodo: 'PATCH', corpo: JSON.stringify(p), cabecalhos: json })
const apagar = (id) => api(`/rest/v1/produtos?id=eq.${encodeURIComponent(id)}`, { metodo: 'DELETE', cabecalhos: { Prefer: 'return=minimal' } })

async function enviarFoto(caminho, blob) {
  const rota = caminho.split('/').map(encodeURIComponent).join('/')
  await api(`/storage/v1/object/${BUCKET}/${rota}`, {
    metodo: 'POST',
    corpo: blob,
    cabecalhos: { 'Content-Type': blob.type, 'cache-control': 'max-age=31536000', 'x-upsert': 'false' },
  })
}
async function apagarFotos(caminhos) {
  const doBucket = caminhos.filter(fotoNoBucket)
  if (!doBucket.length) return
  try {
    await api(`/storage/v1/object/${BUCKET}`, { metodo: 'DELETE', corpo: JSON.stringify({ prefixes: doBucket }), cabecalhos: { 'Content-Type': 'application/json' } })
  } catch {
    /* a foto órfã no bucket não atrapalha o site; fica para limpar depois */
  }
}

// ---------------- segundo fator (código do app autenticador, TOTP) ----------------
// O banco só deixa gravar com sessão aal2 (ver supabase/pec3d/migrations/*segundo_fator*).
let fatorAtual = null
const jsonSimples = { 'Content-Type': 'application/json' }

// O Supabase entrega o QR como "data:image/svg+xml;utf-8,<svg ...>" com o SVG cru: os "#" das
// cores cortam o endereço e a imagem quebra. Aqui o SVG é codificado de novo. Só aceita imagem.
function urlDoQr(qr) {
  if (typeof qr !== 'string' || !qr.startsWith('data:image/')) return ''
  if (!qr.startsWith('data:image/svg+xml')) return qr // png/base64: já vem pronto
  const virgula = qr.indexOf(',')
  let svg = qr.slice(virgula + 1)
  if (!svg.trimStart().startsWith('<')) {
    try {
      svg = decodeURIComponent(svg) // já veio codificado
    } catch {
      return ''
    }
  }
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(svg)) return ''
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

let fatoresPendentes = [] // cadastros do app começados e não confirmados (o mais novo primeiro)

async function pedirSegundoFator() {
  const usuario = await api('/auth/v1/user')
  const totp = (usuario?.factors || []).filter((f) => f.factor_type === 'totp')
  const confirmado = totp.find((f) => f.status === 'verified')
  fatoresPendentes = []
  if (confirmado) {
    fatorAtual = confirmado.id
    $('pendente').hidden = true
    $('dica-perdeu').hidden = false
    mostrar('2fa')
    return
  }
  // Cadastro começado e não terminado: não cria outro a cada visita. Pede o código do app que a
  // pessoa já tem; só gera QR novo se ela pedir (a chave só vem no momento do cadastro).
  const pendentes = totp.filter((f) => f.status === 'unverified').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  if (pendentes.length) {
    fatoresPendentes = pendentes.map((f) => f.id)
    fatorAtual = fatoresPendentes[0]
    $('pendente').hidden = false
    $('dica-perdeu').hidden = true
    mostrar('2fa')
    return
  }
  await cadastrarApp()
}

// Primeiro acesso: nenhum fator confirmado. Cadastra o app autenticador (nome único). Conta que já
// tem fator confirmado nunca chega aqui, e o Supabase exige aal2 para cadastrar um segundo.
async function cadastrarApp() {
  const novo = await api('/auth/v1/factors', {
    metodo: 'POST',
    corpo: JSON.stringify({ factor_type: 'totp', issuer: 'P&C TEC 3D', friendly_name: `Gestor ${new Date().toISOString().slice(0, 19)}` }),
    cabecalhos: jsonSimples,
  })
  fatorAtual = novo.id
  fatoresPendentes = []
  const qr = urlDoQr(novo.totp?.qr_code)
  $('qr').closest('.admin__qr').hidden = !qr
  if (qr) $('qr').src = qr
  $('chave-totp').textContent = novo.totp.secret
  mostrar('2fa-cadastro')
}

// Um desafio + verificação num fator. Devolve a sessão nova (aal2) ou null se o código não bateu.
async function verificarNoFator(fatorId, codigo) {
  const desafio = await api(`/auth/v1/factors/${fatorId}/challenge`, { metodo: 'POST', corpo: '{}', cabecalhos: jsonSimples })
  // código errado não pode derrubar a sessão: por isso este pedido não passa pelo api()
  const r = await fetch(`${SUPABASE_URL}/auth/v1/factors/${fatorId}/verify`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, Authorization: `Bearer ${await token()}`, ...jsonSimples },
    body: JSON.stringify({ challenge_id: desafio.id, code: codigo }),
  })
  if (r.status === 429) throw new ErroApi('Muitas tentativas. Espere um pouco e tente de novo.')
  return r.ok ? r.json() : null
}

async function confirmarCodigo(codigo) {
  codigo = codigo.replace(/\s/g, '')
  if (!/^\d{6}$/.test(codigo)) throw new ErroApi('Digite os 6 números que aparecem no app.')
  // cadastro pela metade: o código vale para o cadastro que estiver no app (tenta do mais novo ao mais antigo)
  const fatores = fatoresPendentes.length ? fatoresPendentes : [fatorAtual]
  let d = null
  for (const id of fatores) {
    d = await verificarNoFator(id, codigo)
    if (d) break
  }
  if (!d) throw new ErroApi('Código incorreto ou vencido. Confira o app e tente de novo.')
  guardarSessao({ access_token: d.access_token, refresh_token: d.refresh_token, expira_em: Date.now() + (d.expires_in || 3600) * 1000 })
  if (!temSegundoFator()) throw new ErroApi('O segundo fator não foi confirmado. Tente de novo.')
  fatoresPendentes = []
  avisar('Acesso confirmado.')
  await abrirLista()
}

// ---------------- foto: reduzir no navegador ----------------
async function abrirImagem(arquivo) {
  try {
    return await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  } catch {
    const url = URL.createObjectURL(arquivo)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
async function reduzir(arquivo) {
  const img = await abrirImagem(arquivo)
  const w0 = img.width
  const h0 = img.height
  const escala = Math.min(1, LADO_MAX / Math.max(w0, h0))
  const largura = Math.round(w0 * escala)
  const altura = Math.round(h0 * escala)
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  canvas.getContext('2d').drawImage(img, 0, 0, largura, altura)
  const gerar = (tipo, q) => new Promise((ok) => canvas.toBlob(ok, tipo, q))
  let blob = await gerar('image/webp', 0.85)
  if (!blob || blob.type !== 'image/webp') blob = await gerar('image/jpeg', 0.86) // Safari antigo não gera WebP
  if (!blob) throw new ErroApi('Não consegui ler essa imagem.')
  return { blob, largura, altura, ext: blob.type === 'image/webp' ? 'webp' : 'jpg' }
}

// ---------------- telas ----------------
const TELAS = ['carregando', 'entrar', 'sem-acesso', '2fa-cadastro', '2fa', 'lista', 'pedidos', 'embalagens', 'editor']
function mostrar(tela) {
  for (const t of TELAS) $(`tela-${t}`).hidden = t !== tela
  const logado = Boolean(sessao) && tela !== 'entrar'
  $('sair').hidden = !logado
  $('quem').hidden = !logado
  for (const id of ['ir-pedidos', 'ir-embalagens']) $(id).hidden = tela !== 'lista'
  $('quem').textContent = logado ? emailDoToken(sessao.access_token) : ''
  window.scrollTo(0, 0)
}
let avisoTimer
function avisar(texto, tipo = 'ok') {
  const el = $('aviso')
  el.textContent = texto
  el.dataset.tipo = tipo
  el.hidden = false
  clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => (el.hidden = true), tipo === 'erro' ? 9000 : 4000)
}

// ---------------- lista ----------------
let produtos = []
let embalagens = []
const NOMES_STATUS = { ativo: 'Ativo', rascunho: 'Rascunho', sob_encomenda: 'Sob encomenda', esgotado: 'Esgotado', pausado: 'Pausado' }

// Lista agrupada: abas por categoria (com contador), busca pelo nome e filtro de status.
// A aba escolhida fica guardada nesta aba do navegador.
const SEM_CATEGORIA = 'Sem categoria'
const FILTROS_STATUS = [['', 'Todos'], ['ativo', 'Ativo'], ['sob_encomenda', 'Sob encomenda'], ['rascunho', 'Rascunho'], ['esgotado', 'Esgotado'], ['pausado', 'Pausado']]
const filtro = { cat: sessionStorage.getItem('pec3d-gestor-cat') || '', status: '', busca: '' }
const catDe = (p) => (p.categoria && p.categoria.trim()) || SEM_CATEGORIA
function categoriasDaLista() {
  const extras = [...new Set(produtos.map(catDe))].filter((c) => !CATEGORIAS.includes(c) && c !== SEM_CATEGORIA).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const lista = [...CATEGORIAS, ...extras]
  if (produtos.some((p) => catDe(p) === SEM_CATEGORIA)) lista.push(SEM_CATEGORIA)
  return lista
}

async function abrirLista() {
  if (!temSegundoFator()) return pedirSegundoFator()
  ;[produtos, embalagens] = (await Promise.all([listarProdutos(), listarEmbalagens()])).map((l) => l || [])
  const cats = categoriasDaLista()
  if (!cats.includes(filtro.cat)) filtro.cat = cats.find((c) => produtos.some((p) => catDe(p) === c)) || cats[0]
  desenharFiltros()
  desenharLista()
  mostrar('lista')
}

function desenharFiltros() {
  const abas = $('g-abas')
  abas.replaceChildren(
    ...categoriasDaLista().map((c) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('role', 'tab')
      b.setAttribute('aria-selected', c === filtro.cat ? 'true' : 'false')
      const n = produtos.filter((p) => catDe(p) === c).length
      b.append(c)
      const cont = document.createElement('span')
      cont.textContent = n
      b.append(cont)
      b.addEventListener('click', () => {
        filtro.cat = c
        sessionStorage.setItem('pec3d-gestor-cat', c)
        $('g-busca').value = ''
        filtro.busca = ''
        desenharFiltros()
        desenharLista()
      })
      return b
    }),
  )
  abas.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  const st = $('g-status')
  st.replaceChildren(
    ...FILTROS_STATUS.map(([valor, rotulo]) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = rotulo
      b.setAttribute('aria-pressed', valor === filtro.status ? 'true' : 'false')
      b.addEventListener('click', () => {
        filtro.status = valor
        desenharFiltros()
        desenharLista()
      })
      return b
    }),
  )
}

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function desenharLista() {
  const busca = semAcento(filtro.busca.trim())
  // com busca, procura em todas as categorias; sem busca, só na aba escolhida
  const visiveis = produtos.filter(
    (p) => (busca ? semAcento(p.nome).includes(busca) : catDe(p) === filtro.cat) && (!filtro.status || p.status === filtro.status),
  )
  const nomeStatus = FILTROS_STATUS.find(([v]) => v === filtro.status)?.[1]
  $('g-resumo').textContent = busca
    ? `${visiveis.length} encontrado(s) em todas as categorias${filtro.status ? ` · ${nomeStatus}` : ''}`
    : `${visiveis.length} em ${filtro.cat}${filtro.status ? ` · ${nomeStatus}` : ''}`
  const ul = $('lista')
  ul.replaceChildren(
    ...visiveis.map((p) => {
      const li = document.createElement('li')
      li.className = 'admin__item'
      if (p.status === 'pausado') li.classList.add('admin__item--pausado')
      const img = document.createElement('img')
      const capa = p.fotos?.[0]?.caminho
      img.src = capa ? urlFoto(capa) : '/3d/logo-sm.webp'
      img.alt = ''
      img.loading = 'lazy'
      const txt = document.createElement('div')
      const nome = document.createElement('b')
      nome.textContent = p.nome
      const info = document.createElement('span')
      info.textContent = `${busca ? `${catDe(p)} · ` : ''}${p.preco ? textoPreco({ ...p, status: 'ativo' }) : 'Sem preço'} · ordem ${p.ordem}`
      const st = document.createElement('span')
      st.className = `admin__status admin__status--${p.status}`
      st.textContent = NOMES_STATUS[p.status] || p.status
      txt.append(nome, info, st)
      const bt = document.createElement('button')
      bt.type = 'button'
      bt.className = 'botao botao--leve botao--pequeno'
      bt.textContent = 'Editar'
      bt.addEventListener('click', () => abrirEditor(p))
      li.append(img, txt, bt)
      return li
    }),
  )
  if (!visiveis.length) {
    const li = document.createElement('li')
    li.className = 'admin__vazio'
    li.textContent = busca ? 'Nenhum produto com esse nome.' : 'Nenhum produto aqui com esse filtro.'
    ul.append(li)
  }
}

// ---------------- editor ----------------
let atual = null // produto em edição (null = novo)
let fotos = [] // [{caminho, legenda, tipo, largura, altura}] ou {novo: {blob,...}, previa}
let fotosRemovidas = []

const linhas = (t) => t.split('\n').map((s) => s.trim()).filter(Boolean)
const slugDe = (t) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

function abrirEditor(p) {
  atual = p
  fotos = (p?.fotos || []).map((f) => ({ ...f }))
  fotosRemovidas = []
  const f = $('form-produto')
  f.reset()
  $('editor-titulo').textContent = p ? 'Editar produto' : 'Novo produto'
  f.nome.value = p?.nome || ''
  f.slug.value = p?.slug || ''
  f.slug.readOnly = Boolean(p)
  f.preco.value = p?.preco === null || p?.preco === undefined ? '' : String(p.preco).replace('.', ',')
  f.status.value = p?.status || 'rascunho'
  f.ordem.value = p ? p.ordem : (Math.max(0, ...produtos.map((x) => x.ordem)) + 10)
  const opcoes = [...CATEGORIAS]
  if (p?.categoria && !opcoes.includes(p.categoria)) opcoes.push(p.categoria)
  f.categoria.replaceChildren(
    new Option('Sem categoria', ''),
    ...opcoes.map((c) => new Option(c, c)),
  )
  // produto novo entra na categoria da aba aberta
  f.categoria.value = p ? p.categoria || '' : filtro.cat === SEM_CATEGORIA ? '' : filtro.cat
  f.descricao.value = p?.descricao || ''
  f.cores.value = (p?.cores || []).join('\n')
  f.personalizacao.value = (p?.personalizacao || []).join('\n')
  f.credito.value = p?.credito || ''
  f.vende_online.checked = p?.vende_online === true
  for (const c of CAIXA) f[c].value = p?.[c] ?? (c === 'dias_producao' ? 3 : '')
  desenharEmbalagensDaPeca(p)
  $('esconder').hidden = !p
  $('remover').hidden = !p
  $('esconder').textContent = p?.status === 'pausado' ? 'Mostrar no site' : 'Esconder do site'
  desenharFotos()
  mostrar('editor')
}

function desenharFotos() {
  const ul = $('fotos')
  ul.replaceChildren(
    ...fotos.map((f, i) => {
      const li = document.createElement('li')
      const img = document.createElement('img')
      img.src = f.novo ? f.previa : urlFoto(f.caminho)
      img.alt = ''
      const barra = document.createElement('div')
      if (i > 0) {
        const capa = document.createElement('button')
        capa.type = 'button'
        capa.textContent = 'Usar como capa'
        capa.addEventListener('click', () => {
          fotos.unshift(...fotos.splice(i, 1))
          desenharFotos()
        })
        barra.append(capa)
      } else {
        const tag = document.createElement('span')
        tag.textContent = 'Capa'
        barra.append(tag)
      }
      const tirar = document.createElement('button')
      tirar.type = 'button'
      tirar.textContent = 'Tirar'
      tirar.addEventListener('click', () => {
        const [saiu] = fotos.splice(i, 1)
        if (saiu.novo) URL.revokeObjectURL(saiu.previa)
        else if (saiu.caminho) fotosRemovidas.push(saiu.caminho)
        desenharFotos()
      })
      barra.append(tirar)
      li.append(img, barra)
      return li
    }),
  )
}

async function adicionarArquivos(lista) {
  for (const arquivo of lista) {
    try {
      const r = await reduzir(arquivo)
      fotos.push({ novo: r, previa: URL.createObjectURL(r.blob) })
    } catch (e) {
      avisar(e.message || 'Não consegui ler essa imagem.', 'erro')
    }
  }
  desenharFotos()
}

// peso da peça sem embalagem e dias: só números inteiros
const CAIXA = ['peso_g', 'dias_producao']

function desenharEmbalagensDaPeca(p) {
  const ligadas = new Map((p?.embalagens || []).map((l) => [l.id, l.cabem]))
  $('p-embalagens').replaceChildren(
    ...embalagens
      .filter((e) => e.ativa || ligadas.has(e.id))
      .map((e) => {
        const linha = el('div', 'p-embalagem')
        const rotulo = el('label', 'admin__liga')
        const marca = document.createElement('input')
        marca.type = 'checkbox'
        marca.value = e.id
        marca.checked = ligadas.has(e.id)
        rotulo.append(marca, `${e.nome}${e.ativa ? '' : ' (fora de uso)'}`)
        const cabem = document.createElement('input')
        cabem.inputMode = 'numeric'
        cabem.value = ligadas.get(e.id) || 1
        cabem.setAttribute('aria-label', `Quantas peças cabem em ${e.nome}`)
        if (e.foto) {
          const img = document.createElement('img')
          img.src = urlFoto(e.foto)
          img.alt = ''
          linha.append(img)
        }
        linha.append(rotulo, el('span', '', 'cabem'), cabem)
        return linha
      }),
  )
  if (!embalagens.length) $('p-embalagens').append(el('p', 'admin__dica', 'Nenhuma embalagem cadastrada. Volte à lista e toque em Embalagens.'))
}

function lerCaixa(f, preco) {
  const d = { vende_online: f.vende_online.checked }
  for (const c of CAIXA) {
    const t = f[c].value.trim()
    if (t && !/^\d{1,5}$/.test(t)) throw new ErroApi('Peso e dias: use só números inteiros. Exemplo: 100.')
    d[c] = t ? Number(t) : c === 'dias_producao' ? 3 : null
  }
  d.embalagens = [...$('p-embalagens').querySelectorAll('.p-embalagem')].flatMap((linha) => {
    const [marca, cabem] = linha.querySelectorAll('input')
    if (!marca.checked) return []
    if (!/^[1-9]\d{0,2}$/.test(cabem.value.trim())) throw new ErroApi('Quantas peças cabem na embalagem: use um número a partir de 1.')
    return [{ id: marca.value, cabem: Number(cabem.value) }]
  })
  if (d.vende_online && (!(preco >= 1) || d.peso_g === null || !d.embalagens.length)) {
    throw new ErroApi('Para vender no site, preencha o preço, o peso da peça e escolha pelo menos uma embalagem.')
  }
  return d
}

function lerFormulario() {
  const f = $('form-produto')
  const nome = f.nome.value.trim()
  const slug = (atual?.slug || f.slug.value.trim() || slugDe(nome)).toLowerCase()
  if (!nome) throw new ErroApi('Falta o nome.')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new ErroApi('O endereço curto só pode ter letras minúsculas, números e hífen.')
  let preco = null
  const ptxt = f.preco.value.trim().replace(/^R\$\s*/i, '')
  if (ptxt) {
    preco = Number(ptxt.replace(/\./g, '').replace(',', '.'))
    if (!Number.isFinite(preco) || preco < 0) throw new ErroApi('Preço inválido. Exemplo: 49,90 (ou deixe vazio para "Sob consulta").')
  }
  const ordem = Number.parseInt(f.ordem.value, 10)
  return {
    nome,
    slug,
    preco,
    status: f.status.value,
    ordem: Number.isFinite(ordem) ? ordem : 0,
    categoria: f.categoria.value.trim() || null,
    descricao: f.descricao.value.trim(),
    cores: linhas(f.cores.value),
    personalizacao: linhas(f.personalizacao.value),
    credito: f.credito.value.trim() || null,
    ...lerCaixa(f, preco),
  }
}

async function salvar(extra = {}) {
  const dados = { ...lerFormulario(), ...extra }
  const botao = $('salvar')
  botao.disabled = true
  botao.textContent = 'Salvando…'
  try {
    // 1) fotos novas vão para o bucket, em <slug>/<data>.<ext>
    const finais = []
    for (const [i, f] of fotos.entries()) {
      if (!f.novo) {
        finais.push({ caminho: f.caminho, legenda: f.legenda || dados.nome, tipo: f.tipo || 'foto', largura: f.largura, altura: f.altura })
        continue
      }
      const caminho = `${dados.slug}/${Date.now()}-${i}.${f.novo.ext}`
      await enviarFoto(caminho, f.novo.blob)
      URL.revokeObjectURL(f.previa)
      finais.push({ caminho, legenda: dados.nome, tipo: 'foto', largura: f.novo.largura, altura: f.novo.altura })
    }
    dados.fotos = finais
    // 2) o produto
    const salvo = atual ? await alterar(atual.id, dados) : await incluir(dados)
    if (!salvo || !salvo.length) throw new ErroApi('O banco não confirmou a gravação (sem permissão?).')
    // 3) fotos tiradas saem do bucket
    await apagarFotos(fotosRemovidas)
    avisar('Produto salvo. O site já mostra a mudança.')
    await abrirLista()
  } finally {
    botao.disabled = false
    botao.textContent = 'Salvar'
  }
}

async function remover() {
  if (!atual) return
  if (!confirm(`Remover "${atual.nome}" de vez? Isso não tem volta. Para só tirar do site, use "Esconder do site".`)) return
  await apagar(atual.id)
  await apagarFotos((atual.fotos || []).map((f) => f.caminho))
  avisar('Produto removido.')
  await abrirLista()
}

// ---------------- pedidos ----------------
const SITUACOES = { aguardando: 'Não pago', pago: 'Pago', em_producao: 'Em produção', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado' }
const FILTROS_PEDIDO = [['fazer', 'Para fazer'], ['enviado', 'Enviados'], ['entregue', 'Entregues'], ['aguardando', 'Não pagos'], ['', 'Todos']]
let pedidos = []
let filtroPedido = 'fazer'
const emReais = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const el = (tag, classe, texto) => {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}

async function abrirPedidos() {
  pedidos = (await api('/rest/v1/pedidos?select=*&order=criado_em.desc&limit=200')) || []
  desenharPedidos()
  mostrar('pedidos')
}

function desenharPedidos() {
  $('p-filtro').replaceChildren(
    ...FILTROS_PEDIDO.map(([valor, rotulo]) => {
      const b = el('button', '', rotulo)
      b.type = 'button'
      b.setAttribute('aria-pressed', valor === filtroPedido ? 'true' : 'false')
      b.addEventListener('click', () => {
        filtroPedido = valor
        desenharPedidos()
      })
      return b
    }),
  )
  const visiveis = pedidos.filter((p) => !filtroPedido || (filtroPedido === 'fazer' ? ['pago', 'em_producao'].includes(p.situacao) : p.situacao === filtroPedido))
  $('pedidos').replaceChildren(...visiveis.map(cartaoPedido))
  if (!visiveis.length) $('pedidos').append(el('li', 'admin__vazio', 'Nenhum pedido aqui.'))
}

function cartaoPedido(p) {
  const li = el('li', 'pedido')
  const topo = el('div', 'admin__barra')
  topo.append(el('b', '', `Pedido ${p.numero}`), el('span', 'admin__status', SITUACOES[p.situacao] || p.situacao))
  const e = p.endereco
  const linhasDoPedido = [
    p.itens.map((i) => `${i.quantidade} × ${i.nome}`).join(', '),
    p.personalizacao && `Na peça: ${p.personalizacao}`,
    p.embalagem && `Embalagem: ${p.embalagem}`,
    `${emReais(p.valor_total)} (frete ${p.valor_frete ? emReais(p.valor_frete) : 'grátis'}) · ${new Date(p.pago_em || p.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`,
    `${p.cliente.nome} · CPF ${p.cliente.cpf} · ${p.cliente.email}`,
    e ? `${p.frete.nome}: ${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ''}, ${e.bairro}, ${e.cidade}/${e.uf}, CEP ${e.cep}` : p.frete.nome,
  ]
  li.append(topo, ...linhasDoPedido.filter(Boolean).map((t) => el('p', '', t)))

  const acoes = el('div', 'pedido__acoes')
  const situacao = document.createElement('select')
  situacao.setAttribute('aria-label', `Situação do pedido ${p.numero}`)
  situacao.append(...Object.entries(SITUACOES).map(([v, r]) => new Option(r, v)))
  situacao.value = p.situacao
  const rastreio = document.createElement('input')
  rastreio.placeholder = 'Código de rastreio'
  rastreio.setAttribute('aria-label', `Rastreio do pedido ${p.numero}`)
  rastreio.maxLength = 60
  rastreio.value = p.rastreio || ''
  rastreio.hidden = !e
  const salvarPedido = el('button', 'botao botao--pequeno', 'Salvar')
  salvarPedido.type = 'button'
  salvarPedido.addEventListener(
    'click',
    comErro(async () => {
      const mudanca = { situacao: situacao.value, rastreio: rastreio.value.trim() || null }
      const salvo = await api(`/rest/v1/pedidos?id=eq.${encodeURIComponent(p.id)}`, { metodo: 'PATCH', corpo: JSON.stringify(mudanca), cabecalhos: json })
      if (!salvo?.length) throw new ErroApi('O banco não confirmou a mudança.')
      Object.assign(p, mudanca)
      avisar(`Pedido ${p.numero} salvo.`)
      desenharPedidos()
    }),
  )
  const zap = el('a', 'botao botao--leve botao--pequeno', 'WhatsApp')
  const recado = p.rastreio ? `o seu pedido ${p.numero} da P&C TEC 3D foi postado! Código de rastreio: ${p.rastreio}. Acompanhe: https://pectecs.com.br/3d/pedido?order_nsu=${p.id}` : `é sobre o seu pedido ${p.numero} da P&C TEC 3D.`
  zap.href = `https://wa.me/55${p.cliente.telefone}?text=${encodeURIComponent(`Olá, ${p.cliente.nome.split(' ')[0]}! ${recado[0].toUpperCase()}${recado.slice(1)}`)}`
  zap.target = '_blank'
  zap.rel = 'noopener'
  acoes.append(situacao, rastreio, salvarPedido, zap)
  li.append(acoes)
  return li
}

// ---------------- embalagens ----------------
let embalagemAtual = null
let fotoDaEmbalagem = null // caminho já salvo, { blob, ext, previa } para uma nova, ou null

function mudarFoto(f) {
  if (fotoDaEmbalagem?.previa) URL.revokeObjectURL(fotoDaEmbalagem.previa)
  fotoDaEmbalagem = f
  $('e-foto').hidden = $('e-tirar').hidden = !f
  if (f) $('e-foto').src = f.previa || urlFoto(f)
  else $('e-foto').removeAttribute('src')
  $('e-foto-rotulo').textContent = f ? 'Trocar foto' : '+ Foto'
}

async function abrirEmbalagens() {
  embalagens = (await listarEmbalagens()) || []
  desenharEmbalagens()
  editarEmbalagem(null)
  mostrar('embalagens')
}

function desenharEmbalagens() {
  $('embalagens').replaceChildren(
    ...embalagens.map((e) => {
      const li = el('li', 'pedido embalagem')
      if (e.foto) {
        const img = document.createElement('img')
        img.src = urlFoto(e.foto)
        img.alt = ''
        img.loading = 'lazy'
        li.append(img)
      }
      const topo = el('div', 'admin__barra')
      const bt = el('button', 'botao botao--leve botao--pequeno', 'Editar')
      bt.type = 'button'
      bt.addEventListener('click', () => {
        editarEmbalagem(e)
        $('form-embalagem').scrollIntoView({ block: 'start' })
      })
      topo.append(el('b', '', `${e.nome}${e.ativa ? '' : ' (fora de uso)'}`), bt)
      const n = produtos.filter((p) => (p.embalagens || []).some((l) => l.id === e.id)).length
      li.append(topo, el('p', '', `${Number(e.preco) ? emReais(Math.round(Number(e.preco) * 100)) : 'Sem custo'} · ${e.comprimento_cm} × ${e.largura_cm} × ${e.altura_cm} cm · ${e.peso_g} g vazia · em ${n} ${n === 1 ? 'peça' : 'peças'}`))
      if (e.descricao) li.append(el('p', '', e.descricao))
      return li
    }),
  )
  if (!embalagens.length) $('embalagens').append(el('li', 'admin__vazio', 'Nenhuma embalagem ainda.'))
}

function editarEmbalagem(e) {
  embalagemAtual = e
  const f = $('form-embalagem')
  $('embalagem-titulo').textContent = e ? `Editar: ${e.nome}` : 'Nova embalagem'
  for (const c of ['nome', 'descricao', 'peso_g', 'comprimento_cm', 'largura_cm', 'altura_cm']) f[c].value = e?.[c] ?? ''
  f.preco.value = e ? String(e.preco).replace('.', ',') : ''
  f.ordem.value = e ? e.ordem : Math.max(0, ...embalagens.map((x) => x.ordem)) + 10
  f.ativa.checked = e ? e.ativa : true
  mudarFoto(e?.foto || null)
}

async function salvarEmbalagem() {
  const f = $('form-embalagem')
  const d = { nome: f.nome.value.trim(), descricao: f.descricao.value.trim(), ativa: f.ativa.checked }
  if (!d.nome) throw new ErroApi('Falta o nome da embalagem.')
  d.preco = Number((f.preco.value.trim().replace(/^R\$\s*/i, '') || '0').replace(/\./g, '').replace(',', '.'))
  if (!Number.isFinite(d.preco) || d.preco < 0) throw new ErroApi('Preço inválido. Exemplo: 6,50 (ou 0 para sem custo).')
  for (const [c, nome, max] of [['comprimento_cm', 'o comprimento', 100], ['largura_cm', 'a largura', 100], ['altura_cm', 'a altura', 100], ['peso_g', 'o peso vazia', 10000], ['ordem', 'a ordem', 9999]]) {
    const n = f[c].value.trim()
    if (!/^\d{1,5}$/.test(n) || Number(n) > max || (c.endsWith('_cm') && Number(n) < 1)) throw new ErroApi(`Confira ${nome}: use um número inteiro, até ${max}.`)
    d[c] = Number(n)
  }
  if (fotoDaEmbalagem?.blob) {
    d.foto = `embalagens/${Date.now()}.${fotoDaEmbalagem.ext}`
    await enviarFoto(d.foto, fotoDaEmbalagem.blob)
  } else d.foto = fotoDaEmbalagem
  const antiga = embalagemAtual?.foto
  const salvo = embalagemAtual
    ? await api(`/rest/v1/embalagens?id=eq.${encodeURIComponent(embalagemAtual.id)}`, { metodo: 'PATCH', corpo: JSON.stringify(d), cabecalhos: json })
    : await api('/rest/v1/embalagens', { metodo: 'POST', corpo: JSON.stringify(d), cabecalhos: json })
  if (!salvo?.length) throw new ErroApi('O banco não confirmou a gravação.')
  if (antiga && antiga !== d.foto) await apagarFotos([antiga])
  avisar('Embalagem salva. O site já usa a mudança.')
  await abrirEmbalagens()
}

// ---------------- início ----------------
async function iniciar() {
  // links antigos (#access_token=...) não servem mais para entrar: limpa o endereço e ignora
  if (location.hash) history.replaceState(null, '', location.pathname)
  if (!sessao || !(await token())) return mostrar('entrar')
  await continuarEntrada()
}

// depois do 1º fator: está na lista? já passou pelo 2º fator?
async function continuarEntrada() {
  try {
    if (!(await ehAdmin())) return mostrar('sem-acesso')
    if (!temSegundoFator()) return await pedirSegundoFator()
    await abrirLista()
  } catch (e) {
    avisar(e.message, 'erro')
    if (sessao) mostrar('sem-acesso')
  }
}

const comErro = (fn) => async (ev) => {
  ev?.preventDefault?.()
  try {
    await fn(ev)
  } catch (e) {
    avisar(e instanceof ErroApi ? e.message : 'Algo deu errado. Tente de novo.', 'erro')
  }
}

const emailValido = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)

$('form-entrar').addEventListener(
  'submit',
  comErro(async (ev) => {
    const email = ev.target.email.value.trim().toLowerCase()
    const senha = ev.target.senha.value
    if (!emailValido(email) || !senha) throw new ErroApi('Preencha o e-mail e a senha.')
    const bt = ev.target.querySelector('button')
    bt.disabled = true
    try {
      await entrarComSenha(email, senha)
      ev.target.senha.value = ''
      await continuarEntrada()
    } finally {
      bt.disabled = false
    }
  }),
)
$('sair').addEventListener('click', sair)
$('ir-pedidos').addEventListener('click', comErro(abrirPedidos))
$('ir-produtos').addEventListener('click', comErro(abrirLista))
$('ir-embalagens').addEventListener('click', comErro(abrirEmbalagens))
$('embalagens-voltar').addEventListener('click', comErro(abrirLista))
$('embalagem-limpar').addEventListener('click', () => editarEmbalagem(null))
$('e-tirar').addEventListener('click', () => mudarFoto(null))
$('e-arquivo').addEventListener(
  'change',
  comErro(async (ev) => {
    const [arquivo] = ev.target.files
    ev.target.value = ''
    if (!arquivo) return
    const r = await reduzir(arquivo)
    mudarFoto({ ...r, previa: URL.createObjectURL(r.blob) })
  }),
)
$('form-embalagem').addEventListener('submit', comErro(salvarEmbalagem))
$('novo-qr').addEventListener('click', comErro(cadastrarApp))
for (const id of ['form-2fa', 'form-2fa-cadastro']) {
  $(id).addEventListener(
    'submit',
    comErro(async (ev) => {
      const bt = ev.target.querySelector('button')
      bt.disabled = true
      try {
        await confirmarCodigo(ev.target.codigo.value)
      } finally {
        bt.disabled = false
        ev.target.codigo.value = ''
      }
    }),
  )
}
$('novo').addEventListener('click', () => abrirEditor(null))
$('voltar').addEventListener('click', comErro(abrirLista))
$('form-produto').addEventListener('submit', comErro(() => salvar()))
$('esconder').addEventListener(
  'click',
  comErro(() => salvar({ status: atual?.status === 'pausado' ? 'ativo' : 'pausado' })),
)
$('remover').addEventListener('click', comErro(remover))
$('arquivo').addEventListener('change', (ev) => {
  adicionarArquivos([...ev.target.files])
  ev.target.value = ''
})
$('g-busca').addEventListener('input', (ev) => {
  filtro.busca = ev.target.value
  desenharLista()
})
$('form-produto').nome.addEventListener('input', (ev) => {
  if (!atual) $('form-produto').slug.value = slugDe(ev.target.value)
})

iniciar()
