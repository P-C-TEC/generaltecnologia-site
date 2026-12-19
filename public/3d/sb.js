// P&C TEC 3D — configuração pública do Supabase e funções comuns do site e do gestor.
// A chave abaixo é a PUBLICÁVEL (feita para ficar no navegador): quem protege os dados é o RLS do
// banco (ver supabase/pec3d/migrations/). A chave secreta (service_role) nunca entra no site.
export const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
export const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
export const BUCKET = 'produtos'
export const INSTAGRAM = 'https://instagram.com/pectec3d'
// "Comprar" abre o WhatsApp da P&C TEC com a mensagem pronta, e o atendimento automático responde.
// A mensagem precisa ter "P&C TEC 3D": é por esse nome que o atendimento reconhece a loja.
export const WHATSAPP = '5573981063937'
export const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
export const mensagemCompra = (p) => `Olá! Quero a peça “${p.nome}” da P&C TEC 3D: https://pectecs.com.br/3d/produto?p=${encodeURIComponent(p.slug)}`

// Peça com preço e com a compra online ligada no gestor é comprada aqui no site; as outras, pelo
// WhatsApp. O servidor confere de novo (api/_loja.ts).
export const compraOnline = (p) => p.vende_online === true && p.status === 'ativo' && Number(p.preco) >= 1

// Ícone do WhatsApp em traço (mesmo SVG da página; a classe é a dos ícones de rede)
export const ICONE_ZAP =
  '<svg class="ico-insta" viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" /><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" /></svg>'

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

// botão Comprar (mesma marcação em todo lugar)
export function botaoComprar(p, classe = 'botao botao--pequeno') {
  const botao = document.createElement('a')
  botao.className = classe
  if (compraOnline(p)) {
    botao.href = `/3d/comprar?p=${encodeURIComponent(p.slug)}`
    botao.dataset.comprar = p.nome
    botao.textContent = 'Comprar'
    return botao
  }
  botao.href = linkWhatsApp(mensagemCompra(p))
  botao.target = '_blank'
  botao.rel = 'noopener'
  botao.dataset.comprar = p.nome
  botao.innerHTML = ICONE_ZAP // SVG fixo, sem dado do banco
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
    const url = `${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem,categoria,vende_online&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`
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
