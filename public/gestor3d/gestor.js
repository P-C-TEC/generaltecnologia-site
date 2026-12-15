// P&C TEC 3D — gestor de produtos (/gestor3d). Sem biblioteca: fala direto com a API do Supabase.
// Entrada: e-mail e senha (1º fator) + código do app autenticador (2º fator, TOTP). O gestor nunca
// cria conta: os usuários são criados no painel do Supabase. Quem pode escrever é decidido no banco
// (RLS + tabela admins + aal2); esta página só mostra o que o banco deixa.
import { SUPABASE_URL, SUPABASE_CHAVE, BUCKET, urlFoto, fotoNoBucket, textoPreco } from '/3d/sb.js'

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

// O link do e-mail volta para cá com os tokens depois do "#"
function lerRetornoDoLink() {
  if (!location.hash || location.hash.length < 2) return null
  const h = new URLSearchParams(location.hash.slice(1))
  history.replaceState(null, '', location.pathname)
  if (h.get('error') || h.get('error_description')) {
    return { erro: h.get('error_code') === 'otp_expired' ? 'O link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' : 'Esse link não funcionou. Peça um novo em "Esqueci minha senha".' }
  }
  const access = h.get('access_token')
  const refresh = h.get('refresh_token')
  if (!access || !refresh) return null
  guardarSessao({ access_token: access, refresh_token: refresh, expira_em: Date.now() + Number(h.get('expires_in') || 3600) * 1000 })
  return { ok: true, recuperacao: h.get('type') === 'recovery' }
}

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

// "Esqueci minha senha": o Supabase manda um link que volta para cá (type=recovery)
async function pedirNovaSenha(email) {
  const volta = encodeURIComponent(`${location.origin}/gestor3d`)
  const r = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${volta}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  return r.status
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

async function pedirSegundoFator() {
  const usuario = await api('/auth/v1/user')
  const totp = (usuario?.factors || []).filter((f) => f.factor_type === 'totp')
  const confirmado = totp.find((f) => f.status === 'verified')
  if (confirmado) {
    fatorAtual = confirmado.id
    mostrar('2fa')
    return
  }
  // primeira vez: limpa cadastros pela metade e cadastra o app autenticador
  for (const f of totp) await api(`/auth/v1/factors/${f.id}`, { metodo: 'DELETE' }).catch(() => {})
  const novo = await api('/auth/v1/factors', {
    metodo: 'POST',
    corpo: JSON.stringify({ factor_type: 'totp', issuer: 'P&C TEC 3D', friendly_name: `Gestor ${new Date().toISOString().slice(0, 16)}` }),
    cabecalhos: jsonSimples,
  })
  fatorAtual = novo.id
  $('qr').src = novo.totp.qr_code
  $('chave-totp').textContent = novo.totp.secret
  mostrar('2fa-cadastro')
}

async function confirmarCodigo(codigo) {
  codigo = codigo.replace(/\s/g, '')
  if (!/^\d{6}$/.test(codigo)) throw new ErroApi('Digite os 6 números que aparecem no app.')
  const desafio = await api(`/auth/v1/factors/${fatorAtual}/challenge`, { metodo: 'POST', corpo: '{}', cabecalhos: jsonSimples })
  // código errado não pode derrubar a sessão: por isso este pedido não passa pelo api()
  const r = await fetch(`${SUPABASE_URL}/auth/v1/factors/${fatorAtual}/verify`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, Authorization: `Bearer ${await token()}`, ...jsonSimples },
    body: JSON.stringify({ challenge_id: desafio.id, code: codigo }),
  })
  if (r.status === 429) throw new ErroApi('Muitas tentativas. Espere um pouco e tente de novo.')
  if (!r.ok) throw new ErroApi('Código incorreto ou vencido. Confira o app e tente de novo.')
  const d = await r.json()
  guardarSessao({ access_token: d.access_token, refresh_token: d.refresh_token, expira_em: Date.now() + (d.expires_in || 3600) * 1000 })
  if (!temSegundoFator()) throw new ErroApi('O segundo fator não foi confirmado. Tente de novo.')
  avisar('Acesso confirmado.')
  await depoisDoSegundoFator()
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
const TELAS = ['carregando', 'entrar', 'esqueci', 'nova-senha', 'sem-acesso', '2fa-cadastro', '2fa', 'lista', 'editor']
const TELAS_SEM_SESSAO = ['entrar', 'esqueci']
function mostrar(tela) {
  for (const t of TELAS) $(`tela-${t}`).hidden = t !== tela
  const logado = Boolean(sessao) && !TELAS_SEM_SESSAO.includes(tela)
  $('sair').hidden = !logado
  $('quem').hidden = !logado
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
const NOMES_STATUS = { ativo: 'Ativo', rascunho: 'Rascunho', esgotado: 'Esgotado', pausado: 'Pausado' }

async function abrirLista() {
  if (!temSegundoFator()) return pedirSegundoFator()
  produtos = (await listarProdutos()) || []
  const ul = $('lista')
  ul.replaceChildren(
    ...produtos.map((p) => {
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
      info.textContent = `${textoPreco({ ...p, status: p.status === 'esgotado' ? 'ativo' : p.status })} · ordem ${p.ordem}`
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
  mostrar('lista')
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
  f.descricao.value = p?.descricao || ''
  f.cores.value = (p?.cores || []).join('\n')
  f.personalizacao.value = (p?.personalizacao || []).join('\n')
  f.credito.value = p?.credito || ''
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
    descricao: f.descricao.value.trim(),
    cores: linhas(f.cores.value),
    personalizacao: linhas(f.personalizacao.value),
    credito: f.credito.value.trim() || null,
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

// Veio do link de "esqueci a senha": depois do código, cria a senha nova
let trocandoSenha = sessionStorage.getItem('pec3d-trocar-senha') === '1'
async function depoisDoSegundoFator() {
  if (trocandoSenha) return mostrar('nova-senha')
  await abrirLista()
}
async function salvarNovaSenha(senha, repetir) {
  if (senha.length < 10) throw new ErroApi('A senha precisa ter pelo menos 10 caracteres.')
  if (senha !== repetir) throw new ErroApi('As duas senhas não são iguais.')
  await api('/auth/v1/user', { metodo: 'PUT', corpo: JSON.stringify({ password: senha }), cabecalhos: jsonSimples })
  trocandoSenha = false
  sessionStorage.removeItem('pec3d-trocar-senha')
  avisar('Senha nova salva.')
  await abrirLista()
}

// ---------------- início ----------------
async function iniciar() {
  const retorno = lerRetornoDoLink()
  if (retorno?.erro) avisar(retorno.erro, 'erro')
  if (retorno?.recuperacao) {
    trocandoSenha = true
    sessionStorage.setItem('pec3d-trocar-senha', '1')
  }
  if (!sessao || !(await token())) return mostrar('entrar')
  await continuarEntrada()
}

// depois do 1º fator: está na lista? já passou pelo 2º fator?
async function continuarEntrada() {
  try {
    if (!(await ehAdmin())) return mostrar('sem-acesso')
    if (!temSegundoFator()) return await pedirSegundoFator()
    await depoisDoSegundoFator()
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
$('esqueci').addEventListener('click', () => mostrar('esqueci'))
$('voltar-entrar').addEventListener('click', () => mostrar('entrar'))
$('form-esqueci').addEventListener(
  'submit',
  comErro(async (ev) => {
    const email = ev.target.email.value.trim().toLowerCase()
    if (!emailValido(email)) throw new ErroApi('Digite um e-mail válido.')
    const bt = ev.target.querySelector('button')
    bt.disabled = true
    try {
      const st = await pedirNovaSenha(email)
      if (st === 429) throw new ErroApi('Muitas tentativas seguidas. Espere alguns minutos e tente de novo.')
      // a resposta é a mesma para qualquer e-mail: a página não revela quem tem conta
      avisar('Se este e-mail tiver acesso, o link chega em instantes. Abra-o neste mesmo aparelho.')
    } finally {
      bt.disabled = false
    }
  }),
)
$('form-nova-senha').addEventListener(
  'submit',
  comErro(async (ev) => {
    await salvarNovaSenha(ev.target.senha.value, ev.target.repetir.value)
    ev.target.reset()
  }),
)
$('sair').addEventListener('click', sair)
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
$('form-produto').nome.addEventListener('input', (ev) => {
  if (!atual) $('form-produto').slug.value = slugDe(ev.target.value)
})

iniciar()
