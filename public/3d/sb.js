// P&C TEC 3D — configuração pública do Supabase e funções comuns do site e do gestor.
// A chave abaixo é a PUBLICÁVEL (feita para ficar no navegador): quem protege os dados é o RLS do
// banco (ver supabase/pec3d/migrations/). A chave secreta (service_role) nunca entra no site.
export const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
export const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
export const BUCKET = 'produtos'
export const INSTAGRAM = 'https://instagram.com/pectec3d'
// "Comprar" abre direto a conversa (Direct) com o @pectec3d
export const INSTAGRAM_DIRECT = 'https://ig.me/m/pectec3d'
// No iPhone/iPad o ig.me abre o Instagram no navegador (o Safari não passa um redirecionamento para
// o aplicativo); lá o "Comprar" chama o app direto no perfil (botão Mensagem) e, se o app não abrir,
// segue para o ig.me no navegador.
export const INSTAGRAM_APP = 'instagram://user?username=pectec3d'
export const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// Ícone do Instagram em traço (mesmo SVG da página)
export const ICONE_INSTA =
  '<svg class="ico-insta" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" /></svg>'

// Foto: caminho do próprio site ("/3d/fotos/...") ou caminho dentro do bucket ("slug/arquivo.webp")
export function urlFoto(caminho) {
  if (!caminho) return ''
  if (caminho.startsWith('/')) return caminho
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${caminho.split('/').map(encodeURIComponent).join('/')}`
}
export const fotoNoBucket = (caminho) => Boolean(caminho) && !caminho.startsWith('/')
// miniatura leve (480 px) das fotos do site, gerada por scripts/pec3d/miniaturas.mjs
export const urlMiniatura = (caminho) => (caminho && caminho.startsWith('/3d/fotos/') && caminho.endsWith('.webp') ? caminho.replace(/\.webp$/, '-480.webp') : urlFoto(caminho))

// O catálogo só mostra fotos tiradas das peças: imagens do computador (prévia do fatiador,
// simulação) ficam de fora mesmo que estejam cadastradas. Foto de modelo de terceiros (tipo
// "ilustrativa") aparece, com o selo "Foto ilustrativa".
export const IMAGEM_DO_COMPUTADOR = ['previa', 'simulacao']
export const fotosDaPeca = (p) => (Array.isArray(p.fotos) ? p.fotos : []).filter((f) => f && f.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo))
export const fotoDaPeca = (p) => fotosDaPeca(p)[0] || null

const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
// Categorias na ordem em que aparecem (ranking de potencial de venda da análise de 15/12/2026;
// as que não estiverem aqui vêm depois, em ordem alfabética)
export const CATEGORIAS = [
  'Personalizados com nome',
  'Fé e Devoção',
  'Lembrancinhas',
  'Datas comemorativas',
  'Natal',
  'Luminárias',
  'Chaveiros fofos',
  'Decoração',
  'Acessórios',
  'Casa e cozinha',
  'Escritório',
]
export const ordemCategoria = (c) => (CATEGORIAS.includes(c) ? CATEGORIAS.indexOf(c) : CATEGORIAS.length)

export function textoPreco(produto) {
  if (produto.status === 'esgotado') return 'Esgotado'
  if (produto.status === 'sob_encomenda') return 'Sob encomenda'
  const n = produto.preco === null || produto.preco === undefined || produto.preco === '' ? NaN : Number(produto.preco)
  return Number.isFinite(n) && n > 0 ? real.format(n) : 'Sob consulta'
}

export const urlProduto = (slug) => `/3d/produto?p=${encodeURIComponent(slug)}`

// ---------- "Comprar": abre o Direct e deixa a foto da peça na área de transferência ----------
// O Direct do Instagram não aceita texto nem imagem vindos do link. Por isso, ao tocar em Comprar,
// a foto (ou as fotos, juntas numa imagem só, com o nome da peça embaixo) é copiada e um aviso
// curto sugere colar a foto e mandar a mensagem. Sem foto, ou se o navegador não copiar imagem,
// copia só a mensagem, como antes. Funciona em qualquer link com data-comprar="<nome do produto>"
// e, para a foto, data-fotos="<url>|<url>…".
export const mensagemCompra = (nome) => (nome ? `Olá! Quero o produto “${nome}”` : 'Olá! Quero encomendar uma peça da P&C TEC 3D')

// endereços das fotos que vão na imagem copiada (até 3)
export const fotosParaCompra = (p) => fotosDaPeca(p).slice(0, 3).map((f) => urlFoto(f.caminho)).join('|')

let avisoTimer
// Aviso no rodapé. Texto simples, ou { titulo, linhas } para o aviso grande de "como colar"
// (fica mais tempo, tem botão de fechar e fecha ao tocar).
export function avisoRapido(conteudo, ms = 4200) {
  let el = document.getElementById('aviso-compra')
  if (!el) {
    el = document.createElement('div')
    el.id = 'aviso-compra'
    el.setAttribute('role', 'status')
    el.addEventListener('click', () => {
      el.style.opacity = '0'
      el.style.pointerEvents = 'none'
    })
    document.body.append(el)
  }
  const grande = typeof conteudo === 'object'
  Object.assign(el.style, {
    position: 'fixed', left: '50%', bottom: grande ? 'calc(96px + env(safe-area-inset-bottom))' : '86px', transform: 'translateX(-50%)', zIndex: '80',
    width: grande ? 'min(440px, calc(100vw - 24px))' : 'auto', maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box',
    padding: grande ? '18px 44px 18px 20px' : '12px 18px', borderRadius: grande ? '18px' : '14px', background: '#3a2416', color: '#f5e4cd',
    font: `600 ${grande ? 16 : 14}px/1.4 Nunito, system-ui, sans-serif`, boxShadow: '0 18px 40px -12px rgba(0,0,0,.55)',
    textAlign: grande ? 'left' : 'center', opacity: '0', transition: 'opacity .25s', pointerEvents: 'auto', cursor: grande ? 'pointer' : 'default',
  })
  el.replaceChildren()
  if (grande) {
    const t = document.createElement('strong')
    t.textContent = conteudo.titulo
    Object.assign(t.style, { display: 'block', fontSize: '19px', fontWeight: '800', marginBottom: '6px', color: '#fff4e6' })
    el.append(t)
    for (const [i, linha] of conteudo.linhas.entries()) {
      const p = document.createElement('p')
      p.textContent = linha
      Object.assign(p.style, { margin: i ? '6px 0 0' : '0', fontSize: i ? '14px' : '16px', opacity: i ? '.85' : '1' })
      el.append(p)
    }
    const x = document.createElement('span')
    x.textContent = '×'
    x.setAttribute('aria-label', 'Fechar')
    Object.assign(x.style, { position: 'absolute', top: '8px', right: '14px', fontSize: '24px', lineHeight: '1', opacity: '.7' })
    el.append(x)
  } else {
    el.textContent = conteudo
  }
  requestAnimationFrame(() => (el.style.opacity = '1'))
  clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => {
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
  }, ms)
}

// como colar no Direct: no celular é "toque e segure"; no computador, Ctrl+V (⌘V no Mac)
function comoColar() {
  if (ehIOS()) return 'No Instagram, toque em Mensagem; depois toque e segure no campo de texto e escolha Colar.'
  if (matchMedia('(pointer: coarse)').matches) return 'No Direct, toque e segure em “Mensagem…” e escolha Colar.'
  return `No Direct, clique em “Mensagem…” e aperte ${/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘V' : 'Ctrl+V'}.`
}

const carregar = (url) =>
  new Promise((ok, erro) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => ok(img)
    img.onerror = erro
    img.src = url
  })

// monta um PNG com as fotos lado a lado e o nome da peça numa faixa embaixo
async function montarImagem(urls, nome) {
  const imgs = await Promise.all(urls.map(carregar))
  const GAP = 16, BORDA = 24, FAIXA = nome ? 110 : 0
  // altura comum das fotos, sem passar de 2400 px de largura no total
  const prop = imgs.reduce((s, i) => s + i.naturalWidth / i.naturalHeight, 0)
  const ALT = Math.min(900, Math.round(2400 / prop))
  const larguras = imgs.map((i) => Math.round((i.naturalWidth * ALT) / i.naturalHeight))
  const W = larguras.reduce((s, w) => s + w, 0) + GAP * (imgs.length - 1) + BORDA * 2
  const H = ALT + BORDA * 2 + FAIXA
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#f6ece0'
  g.fillRect(0, 0, W, H)
  let x = BORDA
  imgs.forEach((img, i) => {
    g.drawImage(img, x, BORDA, larguras[i], ALT)
    x += larguras[i] + GAP
  })
  if (nome) {
    g.fillStyle = '#3a2416'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let tam = 44
    const linha = `P&C TEC 3D · ${nome}`
    do {
      g.font = `700 ${tam}px Nunito, system-ui, sans-serif`
      tam -= 2
    } while (g.measureText(linha).width > W - BORDA * 2 && tam > 18)
    g.fillText(linha, W / 2, ALT + BORDA + FAIXA / 2)
  }
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('sem imagem'))), 'image/png'))
}

// a imagem fica pronta antes do toque terminar (ao passar o mouse ou encostar o dedo),
// para que a cópia aconteça antes de o Instagram abrir
const prontas = new Map()
function imagemDaCompra(a) {
  const urls = (a.dataset.fotos || '').split('|').filter(Boolean)
  if (!urls.length) return null
  const chave = `${urls.join('|')}#${a.dataset.comprar || ''}`
  if (!prontas.has(chave)) {
    const p = montarImagem(urls, a.dataset.comprar || '')
    p.catch(() => prontas.delete(chave))
    prontas.set(chave, p)
  }
  return prontas.get(chave)
}
const podeCopiarImagem = () => typeof window.ClipboardItem === 'function' && Boolean(navigator.clipboard?.write)

let comprarLigado = false
export function ligarComprar() {
  if (comprarLigado) return
  comprarLigado = true
  const preparar = (ev) => {
    const a = ev.target.closest?.('a[data-comprar]')
    if (a && podeCopiarImagem()) imagemDaCompra(a)
  }
  for (const tipo of ['pointerdown', 'pointerover', 'focusin']) document.addEventListener(tipo, preparar, { passive: true })
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[data-comprar]')
    if (!a) return
    // o link segue normalmente para o Instagram (nova aba); aqui só copia
    const texto = a.dataset.mensagem || mensagemCompra(a.dataset.comprar)
    const soTexto = () => {
      const ok = () => avisoRapido({ titulo: 'Mensagem copiada!', linhas: [comoColar(), 'Depois é só enviar.'] }, 15000)
      const falhou = () => avisoRapido(`No Direct do Instagram, escreva: ${texto}`)
      try {
        navigator.clipboard?.writeText(texto).then(ok, falhou) ?? falhou()
      } catch {
        falhou()
      }
    }
    // iPhone: o link não segue sozinho; o app é chamado depois que a cópia termina
    let copiado = Promise.resolve()
    if (ehIOS() && a.href === INSTAGRAM_DIRECT) ev.preventDefault()
    const imagem = podeCopiarImagem() ? imagemDaCompra(a) : null
    if (!imagem) soTexto()
    else {
      try {
        copiado = navigator.clipboard
          .write([new ClipboardItem({ 'image/png': imagem })])
          .then(() => avisoRapido({ titulo: 'Foto da peça copiada!', linhas: [comoColar(), `Depois, mande: ${texto}`] }, 15000), soTexto)
      } catch {
        soTexto()
      }
    }
    if (ev.defaultPrevented && ehIOS()) {
      const abrir = () => {
        location.href = INSTAGRAM_APP
        // se o app não abriu (página continua à vista), abre o Direct no navegador
        setTimeout(() => {
          if (document.visibilityState === 'visible') location.href = INSTAGRAM_DIRECT
        }, 1600)
      }
      Promise.race([copiado, new Promise((ok) => setTimeout(ok, 1200))]).then(abrir, abrir)
    }
  })
}

// botão Comprar (mesma marcação em todo lugar)
export function botaoComprar(p, classe = 'botao botao--pequeno') {
  const botao = document.createElement('a')
  botao.className = classe
  botao.href = INSTAGRAM_DIRECT
  botao.target = '_blank'
  botao.rel = 'noopener'
  botao.dataset.comprar = p.nome
  const fotos = fotosParaCompra(p)
  if (fotos) botao.dataset.fotos = fotos
  botao.innerHTML = ICONE_INSTA // SVG fixo, sem dado do banco
  botao.append(p.status === 'esgotado' ? 'Encomendar' : 'Comprar')
  return botao
}

// Cartão de produto (mesma marcação que o gerar-catalogo.mjs escreve no HTML de reserva)
export function cartaoProduto(p) {
  const art = document.createElement('article')
  art.className = 'produto'
  art.dataset.categoria = p.categoria || 'Outros'
  const link = urlProduto(p.slug)
  const fotos = fotosDaPeca(p)
  let midia
  if (fotos.length) {
    // fotos que deslizam (dedo, setas, pontinhos); tocar na foto abre a página da peça
    midia = document.createElement('div')
    midia.className = 'produto__midia'
    midia.append(galeriaFotos(p, { link }))
  } else {
    midia = document.createElement('a')
    midia.className = 'produto__midia'
    midia.href = link
    midia.setAttribute('aria-label', `Ver ${p.nome}`)
    const img = document.createElement('img')
    img.loading = 'lazy'
    img.src = '/3d/logo-sm.webp'
    img.alt = ''
    img.width = 120
    img.height = 107
    img.className = 'produto__sem-foto'
    const aviso = document.createElement('span')
    aviso.className = 'produto__aviso'
    aviso.textContent = 'Foto em breve'
    midia.append(img, aviso)
  }
  if (p.status === 'esgotado') {
    const selo = document.createElement('span')
    selo.className = 'produto__selo'
    selo.textContent = 'Esgotado'
    midia.append(selo)
  }

  const corpo = document.createElement('div')
  corpo.className = 'produto__corpo'
  const h3 = document.createElement('h3')
  const nome = document.createElement('a')
  nome.href = link
  nome.textContent = p.nome
  h3.append(nome)
  const desc = document.createElement('p')
  desc.textContent = p.descricao || ''
  corpo.append(h3, desc)
  if (p.credito) {
    const cr = document.createElement('p')
    cr.className = 'produto__credito'
    cr.textContent = p.credito
    corpo.append(cr)
  }
  const pe = document.createElement('div')
  pe.className = 'produto__pe'
  const preco = document.createElement('b')
  preco.className = 'produto__preco'
  preco.textContent = textoPreco(p)
  pe.append(preco, botaoComprar(p))
  corpo.append(pe)
  art.append(midia, corpo)
  return art
}

// Lista pública do catálogo (sem pausados e rascunhos), na ordem do gestor. Falha ou demora: erro.
export async function lerProdutos(espera = 6000) {
  const ctrl = new AbortController()
  const tempo = setTimeout(() => ctrl.abort(), espera)
  try {
    const url = `${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem,categoria&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`
    const resp = await fetch(url, { headers: { apikey: SUPABASE_CHAVE }, signal: ctrl.signal })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const lista = await resp.json()
    if (!Array.isArray(lista)) throw new Error('resposta inesperada')
    return lista.filter((p) => p && p.status !== 'pausado' && p.status !== 'rascunho')
  } finally {
    clearTimeout(tempo)
  }
}

// peças em destaque no Início: primeiro as que têm foto da nossa peça, depois as de foto ilustrativa
export const DESTAQUES_INICIO = 8
export function escolherDestaques(lista) {
  const real = (p) => fotoDaPeca(p)?.tipo !== 'ilustrativa'
  const comFoto = lista.filter((p) => fotoDaPeca(p))
  return [...comFoto.filter(real), ...comFoto.filter((p) => !real(p))].slice(0, DESTAQUES_INICIO)
}

// Galeria de fotos de uma peça: as fotos lado a lado num trilho que desliza com o dedo, setas (no
// computador) e pontinhos. Com link, tocar na foto abre a página da peça. grande: foto inteira (página
// do produto); senão, a miniatura de 480 px. Mesma marcação que o gerar-catalogo.mjs escreve.
export function galeriaFotos(p, { link = null, grande = false } = {}) {
  const fotos = fotosDaPeca(p)
  const caixa = document.createElement('div')
  caixa.className = 'galeria'
  const trilho = document.createElement(link ? 'a' : 'div')
  trilho.className = 'galeria__trilho'
  if (link) {
    trilho.href = link
    trilho.setAttribute('aria-label', `Ver ${p.nome}`)
  }
  fotos.forEach((f, k) => {
    const img = document.createElement('img')
    img.src = grande ? urlFoto(f.caminho) : urlMiniatura(f.caminho)
    img.alt = f.legenda || p.nome
    img.decoding = 'async'
    if (k > 0 || !grande) img.loading = 'lazy'
    if (k === 0 && grande) img.fetchPriority = 'high'
    if (f.largura && f.altura) {
      img.width = f.largura
      img.height = f.altura
    }
    if (f.tipo === 'ilustrativa') img.dataset.ilustrativa = ''
    trilho.append(img)
  })
  const aviso = document.createElement('span')
  aviso.className = 'produto__aviso galeria__aviso'
  aviso.textContent = 'Foto ilustrativa'
  aviso.hidden = fotos[0]?.tipo !== 'ilustrativa'
  caixa.append(trilho, aviso)
  if (fotos.length > 1) {
    const seta = (lado, rotulo, simbolo) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = `galeria__seta galeria__seta--${lado}`
      b.setAttribute('aria-label', rotulo)
      b.textContent = simbolo
      return b
    }
    const pontos = document.createElement('span')
    pontos.className = 'galeria__pontos'
    pontos.setAttribute('aria-hidden', 'true')
    fotos.forEach((_, k) => {
      const i = document.createElement('i')
      if (k === 0) i.className = 'ativo'
      pontos.append(i)
    })
    caixa.append(seta('ant', 'Foto anterior', '‹'), seta('prox', 'Próxima foto', '›'), pontos)
  }
  return caixa
}

// vai para a foto k da galeria
export function irParaFoto(caixa, k) {
  const trilho = caixa.querySelector('.galeria__trilho')
  const n = trilho.children.length
  const alvo = ((k % n) + n) % n
  trilho.scrollTo({ left: alvo * trilho.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
const fotoAtual = (trilho) => Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth))

// setas e pontinhos de todas as galerias da página (inclusive as que chegam depois)
if (typeof document !== 'undefined' && !window.__pec3dGalerias) {
  window.__pec3dGalerias = true
  document.addEventListener('click', (ev) => {
    const seta = ev.target.closest?.('.galeria__seta')
    if (!seta) return
    ev.preventDefault()
    const caixa = seta.closest('.galeria')
    const trilho = caixa.querySelector('.galeria__trilho')
    irParaFoto(caixa, fotoAtual(trilho) + (seta.classList.contains('galeria__seta--ant') ? -1 : 1))
  })
  document.addEventListener(
    'scroll',
    (ev) => {
      const trilho = ev.target
      if (!(trilho instanceof Element) || !trilho.classList.contains('galeria__trilho')) return
      const caixa = trilho.closest('.galeria')
      const k = fotoAtual(trilho)
      if (caixa.dataset.atual === String(k)) return
      caixa.dataset.atual = String(k)
      caixa.querySelectorAll('.galeria__pontos i').forEach((i, n) => i.classList.toggle('ativo', n === k))
      const aviso = caixa.querySelector('.galeria__aviso')
      if (aviso) aviso.hidden = !trilho.children[k]?.hasAttribute('data-ilustrativa')
      caixa.dispatchEvent(new CustomEvent('galeria:troca', { detail: k, bubbles: true }))
    },
    true,
  )
}
