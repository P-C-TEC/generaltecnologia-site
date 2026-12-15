// Início: embaixo dele está a Vitrine (continuar rolando entra nela, como uma página só).
import { continuarRolando, PAGINAS } from './seguir.js'
continuarRolando(PAGINAS.vitrine)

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
