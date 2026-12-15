// P&C TEC 3D — passagem entre páginas, como se uma estivesse embaixo da outra:
// Início → Vitrine → Personalizar. No fim da página, continuar rolando (roda do mouse) ou deslizar o dedo
// para cima faz a página de baixo subir e cobrir a tela; no começo, rolar para cima ou deslizar para baixo
// faz a de cima descer. Soltando antes da metade do caminho, ela volta.
export const PAGINAS = {
  inicio: { url: '/3d/', nome: 'Início', texto: 'P&C TEC 3D', cor: '#f6efe7', tinta: '#7a5236' },
  vitrine: { url: '/3d/vitrine/', nome: 'Vitrine', texto: 'Nossa vitrine', cor: '#1e130c', tinta: '#f5e4cd' },
  personalizar: { url: '/3d/personalizar/', nome: 'Personalizar', texto: 'Faça sua encomenda', cor: '#f6efe7', tinta: '#7a5236' },
}
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches
const RODA = 600 // quanto rolar (px de roda) até a página passar
const DEDO = () => innerHeight * 0.34 // quanto arrastar o dedo
// soltando no meio do caminho: passa se já foi além disto (a roda precisa de mais, para não trocar de página sem querer)
const PASSA = { roda: 0.8, dedo: 0.6 }

// abre a cortina de quem chegou por uma passagem
const raiz = document.documentElement
if (raiz.classList.contains('chegando')) {
  requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.add('chegou')))
  setTimeout(() => raiz.classList.remove('chegando', 'chegou', 'de-cima'), 1100)
}

function criarLado(destino, lado) {
  // lado 'baixo': a próxima página sobe de baixo; 'cima': a anterior desce de cima
  const c = document.createElement('a')
  c.href = destino.url
  c.setAttribute('aria-hidden', 'true')
  c.tabIndex = -1
  const baixo = lado === 'baixo'
  Object.assign(c.style, {
    position: 'fixed', left: '0', right: '0', height: '100vh', [baixo ? 'top' : 'bottom']: '100%', zIndex: '80',
    background: destino.cor, color: destino.tinta, display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: baixo ? 'flex-start' : 'flex-end', gap: '6px', padding: baixo ? '22px 20px' : '22px 20px', textDecoration: 'none',
    font: '700 clamp(22px, 4.6vw, 40px)/1.1 Fredoka, Nunito, system-ui, sans-serif', boxShadow: baixo ? '0 -18px 40px -18px rgba(0,0,0,.45)' : '0 18px 40px -18px rgba(0,0,0,.45)',
    borderRadius: baixo ? '26px 26px 0 0' : '0 0 26px 26px', willChange: 'transform', pointerEvents: 'none',
  })
  const seta = document.createElement('span')
  seta.textContent = baixo ? '↑' : '↓'
  seta.style.cssText = 'font-size:.7em;opacity:.7'
  const nome = document.createElement('span')
  nome.textContent = destino.texto
  if (baixo) c.append(seta, nome)
  else c.append(nome, seta)
  document.body.append(c)
  return c
}

export function criarPassagem({ ant, prox }) {
  const lados = {}
  if (prox) lados.baixo = { destino: prox, el: createLater(prox, 'baixo'), p: 0 }
  if (ant) lados.cima = { destino: ant, el: createLater(ant, 'cima'), p: 0 }
  let indo = false
  let soltarDepois

  function createLater(d, l) {
    let el
    return () => (el ||= criarLado(d, l))
  }
  function pintar(l, p, anima) {
    const el = lados[l].el()
    el.style.transition = anima ? 'transform .45s cubic-bezier(.22,1,.36,1)' : 'none'
    // até 1 = "puxando" (mostra até 38% da tela); depois disso, cobre tudo
    const parte = p >= 1 ? 1 : 0.38 * (1 - Math.pow(1 - Math.min(p, 1), 2))
    el.style.transform = `translateY(${(l === 'baixo' ? -1 : 1) * parte * 100}vh)`
  }
  function ir(l) {
    const lado = lados[l]
    if (!lado || indo) return
    indo = true
    lado.p = 1
    pintar(l, 1, !reduzir)
    sessionStorage.setItem('pec3d-passagem', JSON.stringify({ ...lado.destino, t: Date.now(), de: l }))
    setTimeout(() => (location.href = lado.destino.url), reduzir ? 0 : 430)
  }
  function soltar(porDedo) {
    for (const l of Object.keys(lados)) {
      if (lados[l].p >= (porDedo ? PASSA.dedo : PASSA.roda)) return ir(l)
      if (lados[l].p > 0) {
        lados[l].p = 0
        pintar(l, 0, true)
      }
    }
  }
  // d > 0: empurrando para baixo (vem a página de baixo); d < 0: para cima
  function puxar(d, porDedo) {
    if (indo || !d) return
    const l = d > 0 ? 'baixo' : 'cima'
    const outro = l === 'baixo' ? 'cima' : 'baixo'
    if (!lados[l]) return
    if (lados[outro]?.p) {
      lados[outro].p = 0
      pintar(outro, 0, true)
    }
    lados[l].p = Math.max(0, lados[l].p + Math.abs(d) / (porDedo ? DEDO() : RODA))
    pintar(l, lados[l].p, false)
    if (lados[l].p >= 1) return ir(l)
    clearTimeout(soltarDepois)
    if (!porDedo) soltarDepois = setTimeout(soltar, 260)
  }
  function recuar(l, d, porDedo) {
    // o dedo voltou um pouco: diminui o quanto a página apareceu
    if (!lados[l]?.p || indo) return
    lados[l].p = Math.max(0, lados[l].p - Math.abs(d) / (porDedo ? DEDO() : RODA))
    pintar(l, lados[l].p, false)
  }
  return { puxar, recuar, soltar, ir, tem: (l) => !!lados[l] }
}

// Liga a roda do mouse e o dedo. podeDescer()/podeSubir() dizem se estamos no fim/no começo.
export function ligarGestos(passagem, { podeDescer, podeSubir }) {
  addEventListener('wheel', (ev) => {
    if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return
    if (ev.deltaY > 0 && podeDescer()) passagem.puxar(ev.deltaY)
    else if (ev.deltaY < 0 && podeSubir()) passagem.puxar(ev.deltaY)
  }, { passive: true })
  let y = null
  let x = null
  let modo = null
  addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1) return (y = null)
    y = ev.touches[0].clientY
    x = ev.touches[0].clientX
    modo = null
  }, { passive: true })
  addEventListener('touchmove', (ev) => {
    if (y === null) return
    const ny = ev.touches[0].clientY
    const nx = ev.touches[0].clientX
    const dy = y - ny // > 0: dedo subindo (quer ver o que tem embaixo)
    if (!modo) {
      if (Math.abs(nx - x) > Math.abs(dy) + 4) return (y = null) // gesto de lado: não é conosco
      if (dy > 2 && podeDescer()) modo = 'baixo'
      else if (dy < -2 && podeSubir()) modo = 'cima'
      else if (Math.abs(dy) > 2) return (y = null)
      else return
    }
    if ((modo === 'baixo' && dy > 0) || (modo === 'cima' && dy < 0)) passagem.puxar(dy * 1.15, true)
    else passagem.recuar(modo, dy * 1.15, true)
    y = ny
  }, { passive: true })
  const fim = () => {
    if (modo) passagem.soltar(true)
    y = null
    modo = null
  }
  addEventListener('touchend', fim, { passive: true })
  addEventListener('touchcancel', fim, { passive: true })
}

// Páginas que rolam normalmente (Início, Personalizar)
export function passagemDaPagina(viz) {
  const p = criarPassagem(viz)
  const noFim = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const noTopo = () => scrollY <= 0
  ligarGestos(p, { podeDescer: noFim, podeSubir: noTopo })
  // dica no pé da página, que também leva (para quem não sabe do gesto)
  if (viz.prox) {
    const dica = document.createElement('a')
    dica.href = viz.prox.url
    dica.className = 'passagem-dica'
    dica.innerHTML = `<span>Continue para a ${viz.prox.nome}</span><b aria-hidden="true">↓</b>`
    dica.addEventListener('click', (ev) => {
      ev.preventDefault()
      p.ir('baixo')
    })
    ;(document.querySelector('footer') || document.body).before(dica)
  }
  return p
}
