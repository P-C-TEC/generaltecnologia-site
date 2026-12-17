// P&C TEC 3D — catálogo ao vivo. A página já vem com o catálogo de reserva (gerado do Supabase pelo
// scripts/pec3d/gerar-catalogo.mjs); este script troca pelo que está no Supabase. Se a leitura
// falhar ou demorar, o estático fica como está: a página nunca fica em branco.
// Filtro por categoria (aceita ?cat=<categoria>) e busca por nome/descrição, sem ligar para acento.
import { cartaoProduto, ordemCategoria, ligarComprar, lerProdutos } from './sb.js'
import { revelar, reentrar } from './movimento.js'

const alvo = document.querySelector('.catalogo')
const busca = document.getElementById('busca')
const nada = document.getElementById('nada')
const sem = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
let cartoes = []
let categoria = ''

async function carregar() {
  if (!alvo) return
  try {
    const visiveis = await lerProdutos()
    if (visiveis.length === 0) {
      const vazio = document.createElement('p')
      vazio.className = 'catalogo__vazio'
      vazio.textContent = 'Novas peças em breve. Acompanhe pelo Instagram!'
      alvo.replaceChildren(vazio)
    } else {
      alvo.replaceChildren(...visiveis.map(cartaoProduto))
    }
    alvo.dataset.fonte = 'supabase'
  } catch {
    alvo.dataset.fonte = 'estatico'
  } finally {
    cartoes = [...alvo.querySelectorAll('.produto')]
    revelar(cartoes)
    montarFiltro()
    aplicar(false)
  }
}

function aplicar(animar = true) {
  const termos = sem(busca?.value).split(/\s+/).filter(Boolean)
  const aparecem = []
  for (const c of cartoes) {
    const texto = sem(c.textContent)
    const ok = (categoria === '' || (c.dataset.categoria || 'Outros') === categoria) && termos.every((t) => texto.includes(t))
    if (ok && c.hidden) aparecem.push(c)
    c.hidden = !ok
  }
  if (nada) nada.hidden = cartoes.length === 0 || cartoes.some((c) => !c.hidden)
  if (animar) {
    const visiveis = cartoes.filter((c) => !c.hidden)
    for (const c of visiveis) c.classList.add('visivel')
    reentrar(visiveis)
  }
  return aparecem
}

function montarFiltro() {
  const filtro = document.getElementById('filtro')
  if (!filtro || !alvo) return
  const cats = [...new Set(cartoes.map((c) => c.dataset.categoria || 'Outros'))].sort((a, b) => ordemCategoria(a) - ordemCategoria(b) || a.localeCompare(b, 'pt-BR'))
  if (cats.length < 2) return (filtro.hidden = true)
  const botao = (rotulo, cat) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = rotulo
    b.dataset.cat = cat
    b.setAttribute('aria-pressed', cat === '' ? 'true' : 'false')
    b.addEventListener('click', () => {
      for (const x of filtro.children) x.setAttribute('aria-pressed', x === b ? 'true' : 'false')
      categoria = cat
      const url = new URL(location.href)
      if (cat) url.searchParams.set('cat', cat)
      else url.searchParams.delete('cat')
      history.replaceState(null, '', url)
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
      aplicar()
    })
    return b
  }
  filtro.replaceChildren(botao('Todas', ''), ...cats.map((c) => botao(c, c)))
  filtro.hidden = false
  // /3d/catalogo?cat=Natal já abre filtrado
  const pedida = new URLSearchParams(location.search).get('cat')
  const escolhido = pedida && [...filtro.children].find((b) => b.dataset.cat === pedida)
  if (escolhido) {
    for (const x of filtro.children) x.setAttribute('aria-pressed', x === escolhido ? 'true' : 'false')
    categoria = pedida
  }
}

let espera
busca?.addEventListener('input', () => {
  clearTimeout(espera)
  espera = setTimeout(aplicar, 120)
})

ligarComprar()
carregar()
