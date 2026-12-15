// P&C TEC 3D — configuração pública do Supabase e funções comuns do catálogo e do painel.
// A chave abaixo é a PUBLICÁVEL (feita para ficar no navegador): quem protege os dados é o RLS do
// banco (ver supabase/pec3d/migrations/). A chave secreta (service_role) nunca entra no site.
export const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
export const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
export const BUCKET = 'produtos'
export const INSTAGRAM = 'https://instagram.com/pectec3d'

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

// O catálogo só mostra fotos tiradas das peças: imagens do computador (prévia do fatiador,
// simulação) ficam de fora mesmo que estejam cadastradas. Foto de modelo de terceiros (tipo
// "ilustrativa") aparece, com o selo "Foto ilustrativa".
export const IMAGEM_DO_COMPUTADOR = ['previa', 'simulacao']
export const fotoDaPeca = (p) => (Array.isArray(p.fotos) ? p.fotos : []).find((f) => f && f.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo)) || null

const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
// Categorias na ordem em que aparecem (as que não estiverem aqui vêm depois, em ordem alfabética)
export const CATEGORIAS = ['Fé e Devoção', 'Personalizados com nome', 'Lembrancinhas', 'Natal', 'Decoração']
export const ordemCategoria = (c) => (CATEGORIAS.includes(c) ? CATEGORIAS.indexOf(c) : CATEGORIAS.length)

export function textoPreco(produto) {
  if (produto.status === 'esgotado') return 'Esgotado'
  if (produto.status === 'sob_encomenda') return 'Sob encomenda'
  const n = produto.preco === null || produto.preco === undefined || produto.preco === '' ? NaN : Number(produto.preco)
  return Number.isFinite(n) && n > 0 ? real.format(n) : 'Sob consulta'
}

// Cartão de produto do catálogo (mesma marcação que o gerar-catalogo.mjs escreve no HTML estático)
export function cartaoProduto(p) {
  const art = document.createElement('article')
  art.className = 'produto'
  art.dataset.categoria = p.categoria || 'Outros'
  const midia = document.createElement('div')
  midia.className = 'produto__midia'
  const foto = fotoDaPeca(p)
  const img = document.createElement('img')
  img.loading = 'lazy'
  const aviso = document.createElement('span')
  aviso.className = 'produto__aviso'
  if (foto && foto.caminho) {
    img.src = urlFoto(foto.caminho)
    img.alt = foto.legenda || p.nome
    if (foto.largura && foto.altura) {
      img.width = foto.largura
      img.height = foto.altura
    }
    midia.append(img)
    // imagem de modelo (ex.: capa da biblioteca de STL), não da nossa peça: avisa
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
  h3.textContent = p.nome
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
  const botao = document.createElement('a')
  botao.className = 'botao botao--pequeno'
  botao.href = INSTAGRAM
  botao.target = '_blank'
  botao.rel = 'noopener'
  botao.innerHTML = ICONE_INSTA // SVG fixo, sem dado do banco
  botao.append(p.status === 'esgotado' ? 'Encomendar' : 'Comprar')
  pe.append(preco, botao)
  corpo.append(pe)
  art.append(midia, corpo)
  return art
}
