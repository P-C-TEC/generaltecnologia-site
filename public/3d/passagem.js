// P&C TEC 3D — chegada de uma passagem entre páginas (script clássico, no <head>, antes de pintar).
// Com a transição nativa (View Transitions entre documentos), a página entra deslizando do ponto onde a
// anterior parou (--vt-falta). Sem ela, a tela começa coberta pela mesma cor e a cortina se abre.
try {
  const d = JSON.parse(sessionStorage.getItem('pec3d-passagem') || 'null')
  sessionStorage.removeItem('pec3d-passagem')
  if (d && Date.now() - d.t < 8000 && location.pathname.replace(/\/$/, '') === d.url.replace(/\/$/, '')) {
    const h = document.documentElement
    h.dataset.chegouDe = d.de
    h.classList.add('chegando')
    if (d.de === 'cima') h.classList.add('de-cima')
    h.style.setProperty('--passagem-cor', d.cor)
    h.style.setProperty('--passagem-tinta', d.tinta)
    h.style.setProperty('--vt-falta', (d.falta == null ? innerHeight : d.falta) + 'px')
    h.dataset.passagem = d.texto
    if (d.de === 'cima') {
      // vindo de baixo para cima, a página chega mostrando o fim: espera o HTML inteiro antes de pintar
      const l = document.createElement('link')
      l.rel = 'expect'
      l.href = '#pec3d-fim-do-html'
      l.setAttribute('blocking', 'render')
      document.head.append(l)
    }
    addEventListener('pagereveal', (e) => {
      if (!e.viewTransition) return
      e.viewTransition.types.add(d.de === 'cima' ? 'desce' : 'sobe')
      h.classList.remove('chegando', 'de-cima')
      if (d.de === 'cima') scrollTo(0, h.scrollHeight)
    })
  }
} catch {}
