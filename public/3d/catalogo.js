// P&C TEC 3D — catálogo ao vivo. A página já vem com o catálogo de reserva (gerado do Supabase pelo
// scripts/pec3d/gerar-catalogo.mjs); este script troca pelo que está no Supabase. Se a leitura
// falhar ou demorar, o estático fica como está: a página nunca fica em branco.
import { SUPABASE_URL, SUPABASE_CHAVE, cartaoProduto, ordemCategoria, ligarComprar } from './sb.js'

const alvo = document.querySelector('.catalogo')
const ESPERA_MS = 6000

async function carregar() {
  if (!alvo) return
  const ctrl = new AbortController()
  const tempo = setTimeout(() => ctrl.abort(), ESPERA_MS)
  try {
    const url = `${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem,categoria&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`
    const resp = await fetch(url, { headers: { apikey: SUPABASE_CHAVE }, signal: ctrl.signal })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const lista = await resp.json()
    if (!Array.isArray(lista)) throw new Error('resposta inesperada')
    const visiveis = lista.filter((p) => p && p.status !== 'pausado' && p.status !== 'rascunho')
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
    clearTimeout(tempo)
    montarFiltro()
  }
}

// Filtro por categoria (vale também para o catálogo de reserva, que traz data-categoria)
function montarFiltro() {
  const filtro = document.getElementById('filtro')
  if (!filtro || !alvo) return
  const cartoes = [...alvo.querySelectorAll('.produto')]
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
      for (const c of cartoes) c.hidden = cat !== '' && (c.dataset.categoria || 'Outros') !== cat
    })
    return b
  }
  filtro.replaceChildren(botao('Todas', ''), ...cats.map((c) => botao(c, c)))
  filtro.hidden = false
  // /3d/catalogo?cat=Natal já abre filtrado
  const pedida = new URLSearchParams(location.search).get('cat')
  const alvoBotao = pedida && [...filtro.children].find((b) => b.dataset.cat === pedida)
  if (alvoBotao) alvoBotao.click()
}

ligarComprar()
carregar()
