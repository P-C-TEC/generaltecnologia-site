// P&C TEC 3D — configuração pública do Supabase e funções comuns do site, da vitrine e do gestor.
// A chave abaixo é a PUBLICÁVEL (feita para ficar no navegador): quem protege os dados é o RLS do
// banco (ver supabase/pec3d/migrations/). A chave secreta (service_role) nunca entra no site.
export const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
export const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
export const BUCKET = 'produtos'
export const INSTAGRAM = 'https://instagram.com/pectec3d'
// "Comprar" abre direto a conversa (Direct) com o @pectec3d
export const INSTAGRAM_DIRECT = 'https://ig.me/m/pectec3d'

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

// ---------- "Comprar": abre o Direct e deixa a mensagem pronta na área de transferência ----------
// O Direct do Instagram não aceita texto vindo do link; por isso a mensagem é copiada e um aviso
// curto pede para colar. Funciona em qualquer link com data-comprar="<nome do produto>".
export const mensagemCompra = (nome) => (nome ? `Olá! Quero o produto “${nome}”` : 'Olá! Quero encomendar uma peça da P&C TEC 3D')

let avisoTimer
export function avisoRapido(texto) {
  let el = document.getElementById('aviso-compra')
  if (!el) {
    el = document.createElement('div')
    el.id = 'aviso-compra'
    el.setAttribute('role', 'status')
    Object.assign(el.style, {
      position: 'fixed', left: '50%', bottom: '86px', transform: 'translateX(-50%)', zIndex: '80', maxWidth: 'calc(100vw - 32px)',
      padding: '12px 18px', borderRadius: '14px', background: '#3a2416', color: '#f5e4cd', font: '600 14px/1.35 Nunito, system-ui, sans-serif',
      boxShadow: '0 14px 30px -10px rgba(0,0,0,.5)', textAlign: 'center', opacity: '0', transition: 'opacity .25s',
    })
    document.body.append(el)
  }
  el.textContent = texto
  requestAnimationFrame(() => (el.style.opacity = '1'))
  clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => (el.style.opacity = '0'), 4200)
}

let comprarLigado = false
export function ligarComprar() {
  if (comprarLigado) return
  comprarLigado = true
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[data-comprar]')
    if (!a) return
    // o link segue normalmente para o Instagram (nova aba); aqui só copia a mensagem
    const texto = a.dataset.mensagem || mensagemCompra(a.dataset.comprar)
    const ok = () => avisoRapido(`Mensagem copiada! Cole no Direct do Instagram: ${texto}`)
    const falhou = () => avisoRapido(`No Direct do Instagram, escreva: ${texto}`)
    try {
      navigator.clipboard?.writeText(texto).then(ok, falhou) ?? falhou()
    } catch {
      falhou()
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
  const midia = document.createElement('a')
  midia.className = 'produto__midia'
  midia.href = link
  midia.setAttribute('aria-label', `Ver ${p.nome}`)
  const foto = fotoDaPeca(p)
  const img = document.createElement('img')
  img.loading = 'lazy'
  img.decoding = 'async'
  const aviso = document.createElement('span')
  aviso.className = 'produto__aviso'
  if (foto && foto.caminho) {
    img.src = urlMiniatura(foto.caminho)
    img.alt = foto.legenda || p.nome
    if (foto.largura && foto.altura) {
      img.width = foto.largura
      img.height = foto.altura
    }
    midia.append(img)
    // imagem de modelo (ex.: capa da biblioteca), não da nossa peça: avisa
    if (foto.tipo === 'ilustrativa') {
      aviso.textContent = 'Foto ilustrativa'
      midia.append(aviso)
    }
  } else {
    img.src = '/3d/logo-sm.webp'
    img.alt = ''
    img.width = 120
    img.height = 107
    img.className = 'produto__sem-foto'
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
