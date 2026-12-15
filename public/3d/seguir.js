// P&C TEC 3D — passagem entre páginas, como se uma estivesse embaixo da outra:
// Início → Vitrine → Personalizar. No fim da página, continuar rolando (roda do mouse) ou deslizar o dedo
// para cima faz a página de baixo subir e cobrir a tela; no começo, rolar para cima ou deslizar para baixo
// faz a de cima descer. Soltando antes da metade do caminho, ela volta.
export const PAGINAS = {
  inicio: { url: '/3d/', nome: 'Início', texto: 'P&C TEC 3D', cor: '#f6efe7', tinta: '#7a5236' },
  vitrine: { url: '/3d/vitrine/', nome: 'Vitrine', texto: 'Nossa vitrine', titulo: 'Nossa <em>vitrine</em>', cor: '#1e130c', tinta: '#f5e4cd' },
  personalizar: { url: '/3d/personalizar/', nome: 'Personalizar', texto: 'Faça sua encomenda', cor: '#f6efe7', tinta: '#7a5236' },
}
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches
// Transição nativa entre páginas (View Transitions entre documentos): a página nova entra deslizando
// exatamente de onde a "cortina" parou, e a velha sai junto, como uma página só. Sem ela, fica a cortina.
export const TRANSICAO = !reduzir && 'onpageswap' in window && !!window.CSS?.supports?.('view-transition-name: none')

// vai para a página vizinha. de: 'baixo' (ela vem de baixo) ou 'cima'; falta: quanto (px) ela ainda
// precisa andar para cobrir a tela
export function irPara(destino, de, falta) {
  sessionStorage.setItem('pec3d-passagem', JSON.stringify({ ...destino, t: Date.now(), de, falta: Math.max(0, Math.round(falta)) }))
  location.href = destino.url
}
const prefetchFeito = new Set()
export function adiantar(url) {
  // baixa a próxima página antes, para a passagem não esperar a rede
  if (prefetchFeito.has(url)) return
  prefetchFeito.add(url)
  const l = document.createElement('link')
  l.rel = 'prefetch'
  l.href = url
  document.head.append(l)
}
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
  // quanto da tela a cortina cobre (0 a 0,38) para um "puxão" p de 0 a 1
  const fracao = (p) => 0.38 * (1 - Math.pow(1 - p, 2))
  function pintar(l, p, anima) {
    if (p > 0) adiantar(lados[l].destino.url)
    const el = lados[l].el()
    el.style.transition = anima ? 'transform .45s cubic-bezier(.22,1,.36,1)' : 'none'
    // até 1 = "puxando" (mostra até 38% da tela); depois disso, cobre tudo
    const parte = p >= 1 && !TRANSICAO ? 1 : fracao(Math.min(p, 1))
    el.style.transform = `translateY(${(l === 'baixo' ? -1 : 1) * parte * 100}vh)`
  }
  function ir(l) {
    const lado = lados[l]
    if (!lado || indo) return
    indo = true
    if (TRANSICAO) {
      // a cortina fica onde está; a página de verdade continua o movimento dali
      const mostrou = fracao(Math.min(lado.p, 1)) * innerHeight
      return irPara(lado.destino, l, innerHeight - mostrou)
    }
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

// Início: a Vitrine fica de verdade embaixo da página. Continuar rolando (roda ou dedo, com o embalo
// normal do navegador) mostra o começo dela; passando de ~28% da tela, ela termina de subir e vira a
// página (com a transição nativa, do ponto exato onde parou). Antes disso, a página volta sozinha.
export function continuarRolando(prox) {
  const bloco = document.createElement('a')
  bloco.href = prox.url
  bloco.className = 'proxima-pagina'
  bloco.setAttribute('aria-label', `Continuar para a ${prox.nome}`)
  bloco.style.setProperty('--cor', prox.cor)
  bloco.style.setProperty('--tinta', prox.tinta)
  bloco.innerHTML = `<span class="proxima-pagina__olho">P&amp;C TEC 3D · Coleção N°1</span><span class="proxima-pagina__titulo"></span>`
  bloco.querySelector('.proxima-pagina__titulo').innerHTML = prox.titulo || prox.texto
  document.body.append(bloco)
  const altura = () => (bloco.style.height = innerHeight + 'px')
  altura()
  addEventListener('resize', altura)

  const dica = document.createElement('a')
  dica.href = prox.url
  dica.className = 'passagem-dica'
  dica.innerHTML = `<span>Continue para a ${prox.nome}</span><b aria-hidden="true">↓</b>`
  ;(document.querySelector('footer') || bloco).before(dica)

  let foi = false
  const topo = () => bloco.getBoundingClientRect().top + scrollY
  const visivel = () => Math.min(1, Math.max(0, (scrollY + innerHeight - topo()) / innerHeight))
  function ir() {
    if (foi) return
    const f = visivel()
    if (TRANSICAO) { foi = true; return irPara(prox, 'baixo', (1 - f) * innerHeight) }
    // sem a transição nativa: termina de subir rolando e então troca (a Vitrine abre com a mesma cor)
    foi = true
    scrollTo({ top: topo(), behavior: reduzir ? 'auto' : 'smooth' })
    setTimeout(() => irPara(prox, 'baixo', 0), reduzir ? 0 : 420)
  }
  // decide quando o dedo saiu e a rolagem parou ("scrollend", ou um instante sem rolar)
  let dedo = false
  let espera
  const depois = (ms) => { clearTimeout(espera); espera = setTimeout(decidir, ms) }
  function decidir() {
    if (foi || dedo) return
    const f = visivel()
    if (f >= 0.28) ir()
    else if (f > 0.002) scrollTo({ top: topo() - innerHeight, behavior: reduzir ? 'auto' : 'smooth' })
  }
  addEventListener('scroll', () => {
    const f = visivel()
    if (f > 0) adiantar(prox.url)
    if (f >= 0.97) return ir()
    if (f > 0) depois(220)
  }, { passive: true })
  addEventListener('scrollend', () => depois(0))
  addEventListener('touchstart', () => { dedo = true; clearTimeout(espera) }, { passive: true })
  // soltou o dedo já passado do ponto: segue na hora, sem esperar o embalo
  const solta = () => { dedo = false; if (visivel() >= 0.28) ir(); else depois(220) }
  addEventListener('touchend', solta, { passive: true })
  addEventListener('touchcancel', solta, { passive: true })
  dica.addEventListener('click', (ev) => {
    ev.preventDefault()
    if (TRANSICAO) return irPara(prox, 'baixo', innerHeight)
    ir()
  })
  bloco.addEventListener('click', (ev) => { ev.preventDefault(); ir() })
  // chegou aqui subindo da Vitrine: fica no fim do conteúdo (logo acima dela)
  if (document.documentElement.dataset.chegouDe === 'cima') scrollTo(0, topo() - innerHeight)
}
