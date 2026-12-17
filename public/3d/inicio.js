// P&C TEC 3D — Início: peças em destaque ao vivo (a página já vem com a reserva gerada pelo
// scripts/pec3d/gerar-catalogo.mjs) e os dois cards do topo em leque.
import { cartaoProduto, ligarComprar, lerProdutos, escolherDestaques } from './sb.js'
import { revelar } from './movimento.js'

const grade = document.getElementById('destaques')

async function carregar() {
  if (!grade) return
  try {
    const lista = escolherDestaques(await lerProdutos())
    if (lista.length) grade.replaceChildren(...lista.map(cartaoProduto))
    grade.dataset.fonte = 'supabase'
  } catch {
    grade.dataset.fonte = 'estatico'
  } finally {
    revelar(grade.children)
  }
}

// cards do topo em leque: trocam de lugar a cada 6 s (parado com o mouse em cima) ou ao tocar no de trás
const leque = document.getElementById('cards-inicio')
if (leque) {
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
  let sobre = false
  const trocar = () => {
    const [a, b] = [leque.querySelector('.frente'), leque.querySelector('.atras')]
    a.classList.replace('frente', 'atras')
    b.classList.replace('atras', 'frente')
  }
  leque.addEventListener('click', (ev) => { if (ev.target.classList.contains('atras')) trocar() })
  leque.addEventListener('mouseenter', () => (sobre = true))
  leque.addEventListener('mouseleave', () => (sobre = false))
  if (!parado) setInterval(() => { if (!sobre && !document.hidden) trocar() }, 6000)
}

ligarComprar()
carregar()
