// P&C TEC 3D — catálogo ao vivo. A página já vem com o catálogo estático (gerado do export pelo
// scripts/pec3d/gerar-catalogo.mjs); este script troca pelo que está no Supabase. Se a leitura
// falhar ou demorar, o estático fica como está: a página nunca fica em branco.
import { SUPABASE_URL, SUPABASE_CHAVE, cartaoProduto } from './sb.js'

const alvo = document.querySelector('.catalogo')
const ESPERA_MS = 6000

async function carregar() {
  if (!alvo) return
  const ctrl = new AbortController()
  const tempo = setTimeout(() => ctrl.abort(), ESPERA_MS)
  try {
    const url = `${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,ordem&status=neq.pausado&order=ordem.asc,nome.asc`
    const resp = await fetch(url, { headers: { apikey: SUPABASE_CHAVE }, signal: ctrl.signal })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const lista = await resp.json()
    if (!Array.isArray(lista)) throw new Error('resposta inesperada')
    const visiveis = lista.filter((p) => p && p.status !== 'pausado')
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
  }
}

carregar()
